import { inheritedLineOptions } from '../shared/utils/line-options';
import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { FormParserService } from '../features/forms/form-parser.service';
import { log } from '../shared/utils/log';

/**
 * OPENWINDOWWITHFORM Command Handler
 *
 * Combines OPENWINDOW + OPENFORM + DISPLAYFORM in one command.
 * Routes through ApplicationService (no direct DOM manipulation).
 *
 * Real payload:
 *   { type:"OPENWINDOWWITHFORM", WINDOW:"w1", X:2, Y:2, ATTRIBUTE:0,
 *     SOURCE:"jsontest1", BORDER:1, ...,
 *     FORM:{ Name:"w1", File:"jsontest1",
 *            Data:["<base64chunk>","<base64chunk>",...,null] } }
 *
 * Data chunks (non-null) are joined → atob() → JSON.parse() → form definition
 * (same shape as OPENFORM's xmlform.Data processing in openform.handler.ts).
 */
export class OpenwindowwithformHandler implements CommandHandler {
  private applicationService?: ApplicationService;
  private formParser?: FormParserService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[OpenwindowwithformHandler] ApplicationService not available:', e);
    }
    try {
      this.formParser = injector.get(FormParserService);
    } catch (e) {
      console.warn('[OpenwindowwithformHandler] FormParserService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;

    // --- Window parameters ---
    const windowName: string = cmd.WINDOW ?? cmd.window ?? `window_${Date.now()}`;
    const x = parseInt(cmd.X ?? cmd.x ?? '0', 10);
    const y = parseInt(cmd.Y ?? cmd.y ?? '0', 10);
    const rows = parseInt(cmd.ROWS ?? cmd.rows ?? cmd.H ?? cmd.h ?? '24', 10);
    const columns = parseInt(cmd.COLUMNS ?? cmd.columns ?? cmd.W ?? cmd.w ?? '80', 10);
    const border = cmd.BORDER === 1 || cmd.BORDER === '1' || cmd.border === 1 || cmd.border === '1';

    log.debug('[OpenwindowwithformHandler] Window:', windowName, { x, y, rows, columns, border });

    // --- Decode form from FORM.Data ---
    // FORM is an object: { Name, File, Data:[base64chunk,...,null] }
    let formDef: any = null;
    const formObj = cmd.FORM ?? cmd.form ?? cmd.xmlform;
    if (formObj && typeof formObj === 'object') {
      const base64Str = this.decodeFormData(formObj);
      if (base64Str && this.formParser) {
        try {
          const decoded = atob(base64Str);
          if (decoded.trim().startsWith('{')) {
            const formJson = JSON.parse(decoded);
            formDef = this.formParser.parseFormDefinition(formJson);
            if (!app.forms) app.forms = new Map();
            app.forms.set(formDef.name, formDef);
            log.debug('[OpenwindowwithformHandler] Loaded form:', formDef.name, 'fields:', formDef.fields?.length);
          }
        } catch (e) {
          console.error('[OpenwindowwithformHandler] Failed to decode/parse form:', e);
        }
      }
    }

    const formName = formDef?.name ?? ('form_' + windowName);

    // --- Create window state and attach form ---
    if (!app.windows) app.windows = new Map();

    const windowState = {
      name: windowName,
      x,
      y,
      width: columns,
      height: rows,
      visible: true,
      border,
      formLine: app.options?.formLine ?? 3,
      lineOptions: inheritedLineOptions(app),
      menuLine: app.options?.menuLine ?? 1,
      formName: formDef ? formName : undefined,
      formDefinition: formDef ?? undefined
    };

    app.currentWindow = windowName;

    if (this.applicationService) {
      this.applicationService.setWindow(app, windowName, windowState);
      // setWindow calls notifyWindowsChanged — WindowComponent will re-render
    } else {
      app.windows.set(windowName, windowState);
      if (!app.windowStack.includes(windowName)) {
        app.windowStack.push(windowName);
      }
    }
  }

  /**
   * Extract base64 string from a FORM / xmlform object.
   * Handles: Data:[chunk,...,null]  and  data:[...]  (lowercase variant).
   */
  private decodeFormData(formObj: any): string {
    let chunks: any[] | undefined;
    if (Array.isArray(formObj.Data)) {
      chunks = formObj.Data;
    } else if (typeof formObj.Data === 'string') {
      return formObj.Data;
    } else if (Array.isArray(formObj.data)) {
      chunks = formObj.data;
    } else if (typeof formObj.data === 'string') {
      return formObj.data;
    }
    if (chunks) {
      return chunks.filter((c: any) => c != null).join('');
    }
    return '';
  }
}
