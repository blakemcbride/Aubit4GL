import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { parseInclude, resolveDefault } from '../shared/utils/field-attrs.utils';
import { Application, Envelope, WindowState, FormDefinition, FormField, InputContext, MenuItem, DisplayAtItem } from '../shared/models';
import { log } from '../shared/utils/log';

/**
 * ApplicationService
 * 
 * Manages multiple concurrent 4GL application instances.
 * Each 4GL program running on the server has a corresponding Application object.
 * 
 * Responsibilities:
 * - Create/destroy application instances
 * - Track windows, forms, and input contexts per application
 * - Manage current/focused application
 * - Coordinate between applications (window stacking, etc.)
 */
@Injectable({
  providedIn: 'root'
})
export class ApplicationService {
  /** DBDATE format from PROGRAMSTARTUP (e.g. "MDY4/"); the form reads it for
   *  DATE display/picker. Default to US format until startup arrives. */
  dbDate = 'MDY4/';

  // Map of execGuid → Application
  private applications = new Map<string, Application>();

  // Current active application
  private currentAppSubject = new BehaviorSubject<Application | null>(null);

  // All applications list (for multi-app views)
  private appsListSubject = new BehaviorSubject<Application[]>([]);

  // Emits whenever any window state changes (form added, menu changed, etc.)
  private windowsChangedSubject = new Subject<void>();

  constructor() {
    log.debug('[ApplicationService] Service initialized');
  }

  /** Observable: emits when any window state changes */
  getWindowsChanged$(): Observable<void> {
    return this.windowsChangedSubject.asObservable();
  }

  /** Notify subscribers that window state has changed */
  notifyWindowsChanged(): void {
    this.windowsChangedSubject.next();
  }

  /**
   * Create a new application instance from an initial ENVELOPE
   * Called when server starts a new 4GL program
   */
  createApplication(envelope: Envelope, programName?: string): Application {
    log.debug('[ApplicationService] Creating application:', {
      execGuid: envelope.EXECUID,
      pid: envelope.PID,
      programName
    });

    const app: Application = {
      pid: envelope.PID,
      connGuid: envelope.CONNUID,
      execGuid: envelope.EXECUID,
      programName: programName,
      windows: new Map<string, WindowState>(),
      windowStack: [],
      currentWindow: null,
      forms: new Map<string, FormDefinition>(),
      contexts: new Map<string, InputContext>(),
      options: {
        formLine: 3,
        menuLine: 1,
        messageLine: 0,
        xMultiplier: 10,  // 10px per character column
        yMultiplier: 36,  // 36px per character row (matches ExtJS)
        debug: false
      },
      lastFocusField: null,
      startTime: new Date()
    };

    this.applications.set(envelope.EXECUID, app);
    this.setCurrentApplication(app);
    this.updateAppsList();

    return app;
  }

  /**
   * Get application by execution GUID
   */
  getApplication(execGuid: string): Application | undefined {
    return this.applications.get(execGuid);
  }

  /**
   * Get all applications
   */
  getAllApplications(): Application[] {
    return Array.from(this.applications.values());
  }

  /**
   * Set current/focused application
   */
  setCurrentApplication(app: Application | null): void {
    log.debug('[ApplicationService] Setting current application:', app?.execGuid);
    this.currentAppSubject.next(app);
  }

  /**
   * Observable of current application
   */
  getCurrentApplication$(): Observable<Application | null> {
    return this.currentAppSubject.asObservable();
  }

  /**
   * Get current application value (sync)
   */
  getCurrentApplication(): Application | null {
    return this.currentAppSubject.value;
  }

  /**
   * Observable of all applications list
   */
  getApplicationsList$(): Observable<Application[]> {
    return this.appsListSubject.asObservable();
  }

  /**
   * Remove/destroy an application
   * Called when 4GL program exits
   */
  removeApplication(execGuid: string): void {
    log.debug('[ApplicationService] Removing application:', execGuid);

    const app = this.applications.get(execGuid);
    if (!app) {
      console.warn('[ApplicationService] Application not found:', execGuid);
      return;
    }

    // Cleanup application resources
    app.windows.clear();
    app.forms.clear();
    app.contexts.clear();

    this.applications.delete(execGuid);

    // If this was current app, switch to another or null
    if (this.currentAppSubject.value?.execGuid === execGuid) {
      const remaining = this.getAllApplications();
      this.setCurrentApplication(remaining.length > 0 ? remaining[0] : null);
    }

    this.updateAppsList();
  }

  /**
   * Update applications list subject
   */
  private updateAppsList(): void {
    this.appsListSubject.next(this.getAllApplications());
  }

  // ==================== Window Management ====================

  /**
   * Add/update window in application
   */
  setWindow(app: Application, windowName: string, windowState: WindowState): void {
    log.debug('[ApplicationService] Setting window:', windowName, windowState);

    app.windows.set(windowName, windowState);

    // Add to window stack if not already present
    if (!app.windowStack.includes(windowName)) {
      app.windowStack.push(windowName);
    }

    // Update z-indices based on stack order
    this.updateWindowZIndices(app);
    this.notifyWindowsChanged();
  }

  /**
   * Get window from application
   */
  getWindow(app: Application, windowName: string): WindowState | undefined {
    return app.windows.get(windowName);
  }

  /**
   * Get a window, creating a default full-screen one if it doesn't exist.
   * 4GL programs have an implicit SCREEN window — forms/menus can arrive
   * (OPENFORM/DISPLAYFORM/MENU) without any OPENWINDOW first (e.g. fgldemo).
   */
  getOrCreateWindow(app: Application, windowName: string): WindowState {
    let win = app.windows.get(windowName);
    if (!win) {
      win = {
        name: windowName,
        x: 0,
        y: 0,
        width: 80,
        height: 24,
        border: false,
        visible: true,
        isMainScreen: true
      };
      this.setWindow(app, windowName, win);
      if (!app.currentWindow) {
        app.currentWindow = windowName;
      }
    }
    return win;
  }

  /**
   * Remove window from application
   */
  removeWindow(app: Application, windowName: string): void {
    log.debug('[ApplicationService] Removing window:', windowName);

    app.windows.delete(windowName);
    app.windowStack = app.windowStack.filter(name => name !== windowName);

    // If this was current window, set to top of stack
    if (app.currentWindow === windowName) {
      app.currentWindow = app.windowStack.length > 0
        ? app.windowStack[app.windowStack.length - 1]
        : null;
    }

    this.updateWindowZIndices(app);
    this.notifyWindowsChanged();
  }

  /**
   * Bring window to front
   */
  bringWindowToFront(app: Application, windowName: string): void {
    const index = app.windowStack.indexOf(windowName);
    if (index > -1) {
      app.windowStack.splice(index, 1);
      app.windowStack.push(windowName);
      app.currentWindow = windowName;
      this.updateWindowZIndices(app);
      this.notifyWindowsChanged();
    }
  }

  // ==================== Window Content Methods ====================

  /** Highlight (and focus) a menu option by label — driven by NEXTOPTION.
   *  Only applies to the window that currently owns a menu. */
  setMenuHighlight(app: Application, optionLabel: string): void {
    for (const win of app.windows.values()) {
      if (win.menuItems && win.menuItems.length > 0) {
        win.menuHighlight = optionLabel;
      }
    }
    this.notifyWindowsChanged();
  }

  /** Set the form displayed in a window (mirrors ExtJS setActiveForm) */
  setWindowForm(app: Application, windowName: string, form: FormDefinition | null): void {
    const win = this.getOrCreateWindow(app, windowName);
    win.formDefinition = form;
    win.formName = form?.name;
    log.debug('[ApplicationService] Set form on window:', windowName, form?.name);
    this.notifyWindowsChanged();
  }

  /** Set menu items on a window (mirrors ExtJS setMenu) */
  setWindowMenu(app: Application, windowName: string, menuItems: MenuItem[] | null, title?: string): void {
    const win = this.getOrCreateWindow(app, windowName);
    win.menuItems = menuItems;
    win.menuTitle = title;
    // Apply any pending NEXTOPTION highlight (it usually arrives in the same
    // envelope, just BEFORE the WAITFOREVENT that re-shows this menu).
    const pending = app._pendingMenuHighlight;
    win.menuHighlight = (pending && menuItems && menuItems.some(i => i.label === pending))
      ? pending : undefined;
    app._pendingMenuHighlight = undefined;
    log.debug('[ApplicationService] Set menu on window:', windowName, title, menuItems?.length, 'items',
      win.menuHighlight ? `(highlight: ${win.menuHighlight})` : '');
    this.notifyWindowsChanged();
  }

  /** Set message text on a window */
  setWindowMessage(app: Application, windowName: string, text: string, style?: { [css: string]: string }): void {
    const win = app.windows.get(windowName);
    if (win) {
      win.messageText = text;
      win.messageStyle = style;
      this.notifyWindowsChanged();
    }
  }

  /**
   * DISPLAY text AT row,col: write text onto the window's character grid,
   * overwriting whatever was under it (items on the same row are trimmed/split);
   * with clrLine everything from col to the end of the row is erased.
   */
  displayAtText(app: Application, windowName: string, row: number, col: number,
                text: string, style: { [css: string]: string }, clrLine = false): void {
    const win = app.windows.get(windowName);
    if (!win) return;
    // clrLine (TUI clr_end_of_line): the rest of the row to the right is erased too
    const end = clrLine ? Number.MAX_SAFE_INTEGER : col + text.length;   // exclusive
    const kept: DisplayAtItem[] = [];
    for (const it of win.displayAt || []) {
      const itEnd = it.col + it.text.length;
      if (it.row !== row || itEnd <= col || it.col >= end) { kept.push(it); continue; }
      if (it.col < col) {                   // left remnant
        kept.push({ ...it, text: it.text.substring(0, col - it.col) });
      }
      if (!clrLine && itEnd > end) {        // right remnant
        kept.push({ ...it, col: end, text: it.text.substring(end - it.col) });
      }
    }
    if (text.trim().length > 0) kept.push({ row, col, text, style });
    win.displayAt = kept;
    this.notifyWindowsChanged();
  }

  /** Apply an OPTIONS ... LINE value to a window (the current one at the time of the OPTIONS call) */
  applyLineOption(app: Application, windowName: string | null | undefined, option: string, value: number): void {
    const win = windowName ? app.windows.get(windowName) : undefined;
    if (!win) return;
    switch (option) {
      case 'formLine': win.formLine = value; break;
      case 'menuLine': win.menuLine = value; break;
      case 'promptLine': win.promptLine = value; break;
      case 'commentLine': win.lineOptions = { ...win.lineOptions, comment: value }; break;
      case 'messageLine': win.lineOptions = { ...win.lineOptions, message: value }; break;
      case 'errorLine': win.lineOptions = { ...win.lineOptions, error: value }; break;
    }
    this.notifyWindowsChanged();
  }

  /**
   * Resolve a window name from the wire. CLEAR SCREEN arrives as CLEARWINDOW
   * "screen", while the main window is keyed "_screen".
   */
  resolveWindowName(app: Application, name?: string | null): string | null {
    if (!name) return app.currentWindow || null;
    if (app.windows.has(name)) return name;
    if (name.toLowerCase() === 'screen') {
      if (app.windows.has('_screen')) return '_screen';
      for (const [n, w] of app.windows) if (w.isMainScreen) return n;
    }
    return null;
  }

  /**
   * CLEAR SCREEN / CLEAR WINDOW: blank the window's content - DISPLAY ... AT text and
   * the displayed form. The menu / toolbar / message lines are separate and stay.
   */
  clearWindowContent(app: Application, windowName: string | null | undefined): void {
    const name = this.resolveWindowName(app, windowName);
    const win = name ? app.windows.get(name) : null;
    if (!win) return;
    win.displayAt = [];
    win.formDefinition = null;
    win.formName = undefined;
    this.notifyWindowsChanged();
  }

  /** CLOSE FORM: remove the form from every window currently displaying it */
  removeFormFromWindows(app: Application, formName: string): void {
    let changed = false;
    for (const win of app.windows.values()) {
      if (win.formDefinition?.name === formName || win.formName === formName) {
        win.formDefinition = null;
        win.formName = undefined;
        changed = true;
      }
    }
    if (changed) this.notifyWindowsChanged();
  }

  /** Set the field-comment line text (COMMENTS attribute) */
  setWindowComment(app: Application, windowName: string, text: string): void {
    const win = app.windows.get(windowName);
    if (win && win.commentText !== text) {
      win.commentText = text;
      this.notifyWindowsChanged();
    }
  }

  /** Set error text on a window */
  setWindowError(app: Application, windowName: string, text: string, style?: { [css: string]: string }): void {
    const win = app.windows.get(windowName);
    if (win) {
      win.errorText = text;
      win.errorStyle = style;
      this.notifyWindowsChanged();
    }
  }

  /** Set toolbar items on a window (OK/Cancel during INPUT/CONSTRUCT) */
  setWindowToolbar(app: Application, windowName: string, items: MenuItem[] | null): void {
    const win = this.getOrCreateWindow(app, windowName);
    win.toolbarItems = items;
    log.debug('[ApplicationService] Set toolbar on window:', windowName, items?.length, 'items');
    this.notifyWindowsChanged();
  }

  /** Set which fields are enabled/editable on a window */
  setWindowEnabledFields(app: Application, windowName: string, fields: string[] | null): void {
    const win = this.getOrCreateWindow(app, windowName);
    win.enabledFields = fields;
    log.debug('[ApplicationService] Set enabled fields on window:', windowName, fields?.length);
    this.notifyWindowsChanged();
  }

  /** Set the active context on a window (for toolbar action routing) */
  setWindowActiveContext(app: Application, windowName: string, context: any): void {
    const win = this.getOrCreateWindow(app, windowName);
    win.activeContext = context;
  }

  /**
   * Expand a scalar record wildcard like "orders.*" to its member form-field
   * names in record order. Used by DISPLAYTO/CLEAR. Returns [] if not a record
   * (e.g. it's a screen array — handled separately).
   */
  expandRecordWildcard(app: Application, windowName: string, wildcard: string): string[] {
    const win = app.windows.get(windowName);
    const def = win?.formDefinition;
    if (!def || !wildcard.endsWith('.*')) return [];
    const rec = wildcard.slice(0, -2); // "orders"
    // a screen array (Table) is NOT a scalar record
    if ((def.tables || []).some(t => t.tabName === rec)) return [];
    // prefer the Records ordering; fall back to layout-order fields
    const records: any[] = (def as any).records || [];
    const r = records.find(x => x.tabName === rec || x.TabName === rec);
    if (r && Array.isArray(r.items)) {
      return r.items.map((it: any) => `${rec}.${it.colName || it.ColName}`);
    }
    return def.fields.filter(f => f.name.startsWith(rec + '.')).map(f => f.name);
  }

  /** Clear a record, a screen-array row, or a single field. Handles:
   *   "orders.*"      -> all orders fields
   *   "s_items.*"     -> screen array row 1
   *   "s_items[2].*"  -> screen array row 2
   *   "customer.fname"-> single field
   */
  clearFieldSpec(app: Application, windowName: string, spec: string): void {
    const win = app.windows.get(windowName);
    const def = win?.formDefinition;
    if (!def) return;

    // array row: "tab[N].*" or "tab.*" where tab is a screen array
    const arrM = spec.match(/^(.+?)(?:\[(\d+)\])?\.\*$/);
    if (arrM) {
      const tab = arrM[1];
      const table = (def.tables || []).find(t => t.tabName === tab);
      if (table) {
        const row = arrM[2] ? parseInt(arrM[2], 10) : 1;
        for (const col of table.columns) {
          const cn = col.colName || col.name;
          this.setFormFieldValue(app, windowName, `${cn}[${row}]`, '');
        }
        return;
      }
      // scalar record wildcard
      for (const fn of this.expandRecordWildcard(app, windowName, spec)) {
        this.setFormFieldValue(app, windowName, fn, '');
      }
      return;
    }

    // single field
    this.setFormFieldValue(app, windowName, spec, '');
  }

  /** Get field values from a window's form.
   *  Keys include both the qualified form name ('formonly.fname') and the
   *  short column name ('fname') — 4GL INPUT field lists use the latter. */
  getFormFieldValues(app: Application, windowName: string): Record<string, string> {
    const win = app.windows.get(windowName);
    if (!win?.formDefinition) return {};
    // Field values are stored on the formDefinition fields
    const values: Record<string, string> = {};
    for (const field of win.formDefinition.fields) {
      const v = field._currentValue || field.value || '';
      values[field.name] = v;
      const short = field.colName || field.name.split('.').pop();
      if (short && !(short in values)) {
        values[short] = v;
      }
    }
    return values;
  }

  /**
   * Record the attribute (colour, reverse, ...) a DISPLAY ... TO / SETFIELDS used for a field.
   * Kept as state so it survives re-rendering; no attribute resets it to the default.
   */
  setFieldAttr(app: Application, windowName: string, fieldName: string, style: { [css: string]: string }): void {
    const f = this.findFormField(app, windowName, fieldName);
    if (f) f.attrStyle = Object.keys(style).length ? style : undefined;
  }

  /** Find a form field by qualified or short name */
  findFormField(app: Application, windowName: string, fieldName: string): FormField | undefined {
    const win = app.windows.get(windowName);
    return win?.formDefinition?.fields.find(f =>
      f.name === fieldName ||
      f.colName === fieldName ||
      f.name.endsWith('.' + fieldName));
  }

  /**
   * INPUT start without WITHOUT DEFAULTS: every field takes its DEFAULT attribute
   * (TODAY, a literal) or is blanked.
   */
  applyFieldDefaults(app: Application, windowName: string, fieldNames: string[]): void {
    for (const name of fieldNames) {
      const f = this.findFormField(app, windowName, name);
      this.setFormFieldValue(app, windowName, name, resolveDefault(f?.defaultValue, this.dbDate));
    }
  }

  /**
   * Check REQUIRED and INCLUDE for the fields being accepted. Returns the first
   * problem, or null. NOENTRY fields are skipped.
   */
  validateInputFields(app: Application, windowName: string, fieldNames: string[]): { field: string; message: string } | null {
    for (const name of fieldNames) {
      const f = this.findFormField(app, windowName, name);
      if (!f || f.attributes?.isInput === false) continue;
      const value = String(f._currentValue ?? f.value ?? '').trim();
      const label = f.colName || f.name.split('.').pop();
      if (f.required && value === '') {
        return { field: f.name, message: `Field "${label}" must be entered` };
      }
      const allowed = parseInclude(f.include);
      if (allowed.length && value !== '' && !allowed.includes(value)) {
        return { field: f.name, message: `Field "${label}": value must be one of ${allowed.join(', ')}` };
      }
    }
    return null;
  }

  /** Set a field value on a window's form (accepts qualified or short name,
   *  plus subscripted screen-array cells like 'col[2]') */
  setFormFieldValue(app: Application, windowName: string, fieldName: string, value: string): void {
    const win = app.windows.get(windowName);
    if (!win?.formDefinition) return;
    const field = win.formDefinition.fields.find(f =>
      f.name === fieldName ||
      f.colName === fieldName ||
      f.name.endsWith('.' + fieldName));
    if (field) {
      field._currentValue = value;
      field.value = value;
    } else if (/\[\d+\]$/.test(fieldName)) {
      const def = win.formDefinition as any;
      def._arrayValues = def._arrayValues || {};
      def._arrayValues[fieldName] = value;
      // resolve short column names to the qualified cell key too
      const m = fieldName.match(/^(.*)\[(\d+)\]$/);
      if (m) {
        const tbl = (win.formDefinition.tables || [])
          .flatMap(t => t.columns)
          .find(c => c.colName === m[1] || c.name.endsWith('.' + m[1]));
        if (tbl && tbl.name !== m[1]) {
          def._arrayValues[`${tbl.name}[${m[2]}]`] = value;
        }
      }
    }
    this.notifyWindowsChanged();
  }

  /**
   * Update z-indices based on window stack order
   */
  private updateWindowZIndices(app: Application): void {
    app.windowStack.forEach((windowName, index) => {
      const window = app.windows.get(windowName);
      if (window) {
        window.zIndex = 100 + index;
      }
    });
  }

  // ==================== Form Management ====================

  /**
   * Add/update form definition
   */
  setForm(app: Application, formName: string, formDef: FormDefinition): void {
    log.debug('[ApplicationService] Setting form:', formName);
    app.forms.set(formName, formDef);
  }

  /**
   * Get form definition
   */
  getForm(app: Application, formName: string): FormDefinition | undefined {
    return app.forms.get(formName);
  }

  /**
   * Remove form
   */
  removeForm(app: Application, formName: string): void {
    log.debug('[ApplicationService] Removing form:', formName);
    app.forms.delete(formName);
  }

  // ==================== Input Context Management ====================

  /**
   * Create input context (INPUT, INPUT ARRAY, CONSTRUCT)
   */
  createInputContext(
    app: Application,
    contextId: string,
    type: 'INPUT' | 'INPUT_ARRAY' | 'CONSTRUCT',
    fields: string[]
  ): InputContext {
    const context: InputContext = {
      type,
      fields,
      currentFieldIndex: 0,
      isActive: true
    };

    app.contexts.set(contextId, context);
    log.debug('[ApplicationService] Created input context:', contextId, context);

    return context;
  }

  /**
   * Get input context
   */
  getInputContext(app: Application, contextId: string): InputContext | undefined {
    return app.contexts.get(contextId);
  }

  /**
   * Remove input context
   */
  removeInputContext(app: Application, contextId: string): void {
    log.debug('[ApplicationService] Removing input context:', contextId);
    app.contexts.delete(contextId);
  }

  /**
   * Get active input context (if any)
   */
  getActiveInputContext(app: Application): InputContext | undefined {
    for (const context of app.contexts.values()) {
      if (context.isActive) {
        return context;
      }
    }
    return undefined;
  }

  // ==================== Options Management ====================

  /**
   * Update application options
   */
  updateOptions(app: Application, options: Partial<Application['options']>): void {
    app.options = { ...app.options, ...options };
    log.debug('[ApplicationService] Updated options:', app.options);
  }

  /**
   * Get coordinate multipliers (for converting 4GL char coords to pixels)
   */
  getMultipliers(app: Application): { x: number; y: number } {
    return {
      x: app.options.xMultiplier || 10,
      y: app.options.yMultiplier || 36
    };
  }

  // ==================== Utility Methods ====================

  /**
   * Get application statistics (for debugging)
   */
  getApplicationStats(app: Application): any {
    return {
      execGuid: app.execGuid,
      pid: app.pid,
      programName: app.programName,
      windowCount: app.windows.size,
      formCount: app.forms.size,
      contextCount: app.contexts.size,
      currentWindow: app.currentWindow,
      uptime: app.startTime ? Date.now() - app.startTime.getTime() : 0
    };
  }

  /**
   * Cleanup all applications (on logout/disconnect)
   */
  cleanup(): void {
    log.debug('[ApplicationService] Cleaning up all applications');

    for (const app of this.applications.values()) {
      app.windows.clear();
      app.forms.clear();
      app.contexts.clear();
    }

    this.applications.clear();
    this.currentAppSubject.next(null);
    this.updateAppsList();
  }
}
