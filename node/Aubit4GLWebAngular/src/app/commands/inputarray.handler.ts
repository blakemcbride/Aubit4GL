import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command, MenuItem, ScreenValue } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * INPUTARRAY Command Handler — `INPUT ARRAY p_items FROM s_items.*`
 *
 * Real payload (verified live, iarrtest / uilib.c uilib_input_array_start):
 *   { type:"INPUTARRAY", CONTEXT:0, ARRCOUNT:2, MAXARRSIZE:10,
 *     WITHOUT_DEFAULTS:1, ARRVARIABLES:3, ALLOWINSERT:1, ALLOWDELETE:1,
 *     Fields:[{Name:"s_items.*"}],
 *     Events:[{event:"BEFORE_ROW",ID:1},{event:"AFTER_ROW",ID:2},
 *             {event:"BEFORE_FIELD",FIELD:"x",ID:n}, {event:"ONKEY",KEY:"..",ID:n}, null] }
 * The following WAITFOREVENT (same envelope) carries the current row data:
 *   { type:"WAITFOREVENT", CONTEXT:0, Rows:[{SUBSCRIPT:1,Values:["A1","First item","1",null]},…,null] }
 * Rows[].Values are POSITIONAL, matching the screen array's columns in order,
 * and re-appear on any later WAITFOREVENT whose program-side values changed.
 *
 * Replies (parsed by jsonlib.c getTriggeredAttribute / setData / SYNCROWS):
 *   { ENVELOPEID, ID:"ACCEPT"|"INTERRUPT"|"<event ID>", INFIELD,
 *     SCRLINE:n, ARRLINE:n, ARRCOUNT:n,
 *     SYNCROWS:[{ROW:n, SVS:[{FN,FT,T,Value} × ARRVARIABLES]},…] }
 * Each SYNCROWS row MUST carry exactly ARRVARIABLES values (driver check).
 * arr_curr()/scr_line()/arr_count() in the 4GL come from ARRLINE/SCRLINE/ARRCOUNT.
 *
 * Event protocol: one trigger per WAITFOREVENT. Numeric event IDs fire the 4GL
 * trigger blocks (BEFORE/AFTER ROW/FIELD, ONKEY). We queue event triggers and
 * drain one per WAITFOREVENT; TUI ordering: AFTER FIELD, AFTER ROW,
 * BEFORE ROW, BEFORE FIELD.
 */

interface ArrTriggerEntry {
  id: string;            // 'ACCEPT' | 'INTERRUPT' | numeric event ID as string
  arrline: number;       // arr_curr() the 4GL should see for this event
  infield: string;       // bare column name
  terminal?: boolean;    // ACCEPT/INTERRUPT — deactivate UI when sent
}

export class InputArrayHandler implements CommandHandler {
  private socketService?: SocketService;
  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[InputArrayHandler] SocketService not available:', e);
    }
    try {
      this.appService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[InputArrayHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const contextId = String(cmd.CONTEXT ?? cmd.context ?? '');
    let envelopeId = String(cmd._envelopeID ?? '0');
    const windowName = app.currentWindow || '_screen';

    const arrcount = Number(cmd.ARRCOUNT ?? 0);
    const maxarrsize = Number(cmd.MAXARRSIZE ?? 1000);
    const arrvariables = Number(cmd.ARRVARIABLES ?? 0);
    const allowinsert = Number(cmd.ALLOWINSERT ?? 0) === 1;
    const allowdelete = Number(cmd.ALLOWDELETE ?? 0) === 1;
    const withoutDefaults = Number(cmd.WITHOUT_DEFAULTS ?? 0) === 1;

    const fieldName: string = cmd.Fields?.[0]?.Name ?? cmd.Fields?.[0]?.name ?? '';
    const wantTab = fieldName.replace(/\.\*$/, '');

    const events: any[] = Array.isArray(cmd.Events) ? cmd.Events.filter((e: any) => e != null) : [];
    const findEventId = (name: string, field?: string): string | null => {
      const e = events.find(ev => ev.event === name &&
        (field === undefined || String(ev.FIELD || '') === field));
      return e ? String(e.ID) : null;
    };
    /** First matching event of several alternative names. The driver collapses
     *  `AFTER INSERT, DELETE` into ONE event named AFTER_INSERT_DELETE
     *  (fgldemo Add-order, ID 7) — looking only for AFTER_INSERT/AFTER_DELETE
     *  silently fired nothing. Same for the BEFORE variants. */
    const findAnyEventId = (...names: string[]): string | null => {
      for (const n of names) {
        const id = findEventId(n);
        if (id) return id;
      }
      return null;
    };
    /** ON KEY events. The driver sends the 4GL keycode as KEY (CONTROL-A=1 …
     *  CONTROL-Z=26), e.g. {event:"ONKEY",KEY:"2",ID:4} for CONTROL-B. */
    const keyEvents: { key: string; id: string; label: string }[] = events
      .filter(ev => ev.event === 'ONKEY' && ev.KEY !== undefined)
      .map(ev => {
        const code = parseInt(String(ev.KEY), 10);
        const label = (code >= 1 && code <= 26)
          ? `Ctrl-${String.fromCharCode(64 + code)}`
          : `Key ${ev.KEY}`;
        return { key: String(ev.KEY), id: String(ev.ID), label };
      });

    /** ON ACTION name blocks: {event:"ON_ACTION",ACTION:"refresh",ID:5} - a toolbar button each, like ON KEY. */
    const actionEvents: { id: string; label: string }[] = events
      .filter(ev => (ev.event === 'ON_ACTION' || ev.event === 'ONACTION') && ev.ACTION !== undefined)
      .map(ev => {
        const text = String(ev.ACTION).replace(/_/g, ' ').trim();
        return { id: String(ev.ID), label: text.charAt(0).toUpperCase() + text.slice(1) };
      });

    // Resolve the target screen array (FormTable) on the current window's form
    const win = app.windows.get(windowName);
    const tables = win?.formDefinition?.tables || [];
    const table: any = tables.find(t => t.tabName === wantTab) || tables[0];
    if (!table) {
      console.error('[InputArrayHandler] No screen array table found for', fieldName);
      return;
    }
    const columns: any[] = table.columns || [];
    const colBare = (c: any): string => c.colName || String(c.name || '').split('.').pop() || '';
    if (arrvariables && columns.length !== arrvariables) {
      console.warn('[InputArrayHandler] column count', columns.length,
        '!= ARRVARIABLES', arrvariables, '— SYNCROWS may be rejected by the driver');
    }

    log.debug('[InputArrayHandler] context', contextId, 'array', wantTab,
      'count', arrcount, 'max', maxarrsize, 'ins/del', allowinsert, allowdelete,
      'events', events.map(e => e.event + (e.FIELD ? ':' + e.FIELD : '')).join(','));

    const socketService = this.socketService;
    const appService = this.appService;

    const readCell = (colIdx: number, row: number): string => {
      const def: any = win?.formDefinition;
      if (!def) return '';
      const c = columns[colIdx];
      const av = def._arrayValues || {};
      const qual = `${c.name}[${row}]`;
      const short = `${colBare(c)}[${row}]`;
      const v = av[qual] ?? av[short] ?? '';
      return String(v);
    };

    const writeCell = (colIdx: number, row: number, value: string): void => {
      if (!appService) return;
      appService.setFormFieldValue(app, windowName, `${colBare(columns[colIdx])}[${row}]`, value);
    };

    const readRow = (row: number): string[] =>
      columns.map((_c, i) => readCell(i, row));

    const rowIsEmpty = (vals: string[]): boolean => vals.every(v => v.trim() === '');

    const context: any = {
      type: 'INPUTARRAY',
      contextId,
      windowName,
      active: false,
      firstActivate: true,
      awaitingReply: false,
      currentRow: 1,
      currentField: colBare(columns[0]) || '',
      count: Math.max(arrcount, 0),
      shadow: new Map<number, string[]>(),   // last values synced with the driver
      queue: [] as ArrTriggerEntry[],
      knownRows: new Set<number>(),          // rows the program already knows exist
      _lastFocusField: '',

      /** ARRCOUNT the driver should see: explicit count, extended by data the
       *  user typed into rows beyond it. */
      computeCount(): number {
        let n = context.count;
        const visible = Math.max(table.pageSize || 1, table._rowCount || 0);
        for (let r = n + 1; r <= Math.min(visible, maxarrsize); r++) {
          if (!rowIsEmpty(readRow(r))) n = r;
        }
        context.count = n;
        return n;
      },

      /** scr_line() ≈ arrline clamped to the visible page (no scroll offset
       *  tracking yet — exact when the array isn't scrolled). */
      scrOf(arrline: number): number {
        return Math.min(Math.max(arrline, 1), table.pageSize || arrline);
      },

      /** Rows pushed by the driver (initial page or program-side changes) */
      applyRows(rows: any[]): void {
        for (const row of rows.filter((r: any) => r != null)) {
          const sub = parseInt(String(row.SUBSCRIPT ?? row.subscript ?? '0'), 10);
          const vals: any[] = (Array.isArray(row.Values) ? row.Values : [])
            .filter((v: any) => v != null);
          if (!sub) continue;
          const clean = vals.map(v => String(v).replace(/\s+$/, ''));
          for (let c = 0; c < columns.length && c < clean.length; c++) {
            writeCell(c, sub, clean[c]);
          }
          context.shadow.set(sub, clean.slice(0, columns.length));
          // The program itself supplied this row, so it already exists —
          // never fire an INSERT trigger for it.
          context.knownRows.add(sub);
          if (sub > context.count) context.count = sub;
        }
        context.refreshGrid();
      },

      refreshGrid(): void {
        const n = context.count;
        // keep one appendable empty row visible below the data
        table._rowCount = Math.max(table.pageSize || 1, Math.min(n + 1, maxarrsize));
        if (appService) appService.notifyWindowsChanged();
      },

      /** Rows whose current values differ from the last driver sync */
      takeSyncRows(): any[] {
        const out: any[] = [];
        const shadowKeys = Array.from((context.shadow as Map<number, string[]>).keys());
        const upto = Math.max(context.computeCount(), shadowKeys.length ? Math.max(...shadowKeys) : 0);
        for (let r = 1; r <= upto; r++) {
          const cur = readRow(r);
          const shadow = context.shadow.get(r);
          const changed = !shadow || cur.some((v, i) => v !== (shadow[i] ?? ''));
          if (!changed) continue;
          const svs: ScreenValue[] = columns.map((c, i) => ({
            FN: colBare(c),
            FT: '0',
            T: (!shadow || cur[i] !== (shadow[i] ?? '')) ? '1' : '0',
            Value: cur[i],
          }));
          out.push({ ROW: r, SVS: svs });
          context.shadow.set(r, cur);
        }
        return out;
      },

      /** Typing into a row past arr_count() is an implicit row INSERT in 4GL
       *  (INPUT ARRAY append mode) — the program must get its INSERT trigger.
       *  fgldemo Add-order relies on it: `AFTER INSERT, DELETE` calls
       *  renum_items(), which sets items.item_num; without the trigger that
       *  column stays NULL and the INSERT dies with -703 (null key value). */
      syncNewRows(): void {
        const prev = context.count;
        const now = context.computeCount();
        if (now <= prev) return;
        const before = findAnyEventId('BEFORE_INSERT', 'BEFORE_INSERT_DELETE');
        const after = findAnyEventId('AFTER_INSERT', 'AFTER_INSERT_DELETE');
        for (let r = prev + 1; r <= now; r++) {
          if (context.knownRows.has(r)) continue;
          context.knownRows.add(r);
          log.debug('[InputArrayHandler] row', r, 'appended -> INSERT triggers');
          if (before) context.queue.push({ id: before, arrline: r, infield: context.currentField });
          if (after) context.queue.push({ id: after, arrline: r, infield: context.currentField });
        }
      },

      enqueue(entry: ArrTriggerEntry): void {
        context.queue.push(entry);
        context.flush();
      },

      flush(): void {
        if (context.awaitingReply || context.queue.length === 0) return;
        context.sendEntry(context.queue.shift());
      },

      sendEntry(entry: ArrTriggerEntry): void {
        if (!socketService) return;
        if (entry.terminal) context.ContextDeactivate();
        // On ACCEPT a TUI flushes the row being edited back into the program
        // array, so always re-send the current row rather than relying on the
        // dirty check. (fgldemo Add-order otherwise committed items rows with a
        // NULL total_price even though the cell showed the computed value.)
        if (entry.terminal && entry.id !== 'INTERRUPT') {
          context.shadow.delete(entry.arrline);
        }
        const payload: any = {
          ENVELOPEID: envelopeId,
          ID: entry.id,
          INFIELD: entry.infield,
          SCRLINE: context.scrOf(entry.arrline),
          ARRLINE: entry.arrline,
          ARRCOUNT: context.computeCount(),
        };
        if (entry.id !== 'INTERRUPT') {
          const sync = context.takeSyncRows();
          if (sync.length) payload.SYNCROWS = sync;
        }
        context.awaitingReply = true;
        log.debug('[InputArrayHandler] send', entry.id, 'row', entry.arrline,
          'count', payload.ARRCOUNT, 'syncrows', payload.SYNCROWS?.length || 0);
        socketService.sendTriggered(payload);
      },

      /** Queue the 4GL trigger blocks for a focus move (TUI event order). */
      moveTo(newRow: number, newField: string): void {
        const oldRow = context.currentRow;
        const oldField = context.currentField;
        if (newRow === oldRow && newField === oldField) return;
        // Anything the user just typed into a fresh row counts as an insert
        // and must reach the program before the field/row triggers.
        context.syncNewRows();
        const q: ArrTriggerEntry[] = [];
        const afterField = findEventId('AFTER_FIELD', oldField);
        if (afterField && oldField) {
          q.push({ id: afterField, arrline: oldRow, infield: oldField });
        }
        if (newRow !== oldRow) {
          const afterRow = findEventId('AFTER_ROW');
          if (afterRow) q.push({ id: afterRow, arrline: oldRow, infield: oldField });
          const beforeRow = findEventId('BEFORE_ROW');
          if (beforeRow) q.push({ id: beforeRow, arrline: newRow, infield: newField });
        }
        const beforeField = findEventId('BEFORE_FIELD', newField);
        if (beforeField) {
          q.push({ id: beforeField, arrline: newRow, infield: newField });
        }
        context.currentRow = newRow;
        context.currentField = newField;
        for (const e of q) context.queue.push(e);
        context.flush();
      },

      /** Insert a blank row at the cursor (F1 in the TUI). */
      insertRow(): void {
        if (!allowinsert) return;
        const at = context.currentRow;
        const n = context.computeCount();
        if (n >= maxarrsize) return;
        const before = findAnyEventId('BEFORE_INSERT', 'BEFORE_INSERT_DELETE');
        if (before) context.queue.push({ id: before, arrline: at, infield: context.currentField });
        for (let r = Math.min(n, maxarrsize - 1); r >= at; r--) {
          const vals = readRow(r);
          vals.forEach((v, c) => writeCell(c, r + 1, v));
        }
        columns.forEach((_c, c) => writeCell(c, at, ''));
        context.count = n + 1;
        for (let r = 1; r <= context.count; r++) context.knownRows.add(r);
        context.refreshGrid();
        const evt = findAnyEventId('AFTER_INSERT', 'AFTER_INSERT_DELETE');
        if (evt) context.enqueue({ id: evt, arrline: at, infield: context.currentField });
      },

      /** Delete the row at the cursor (F2 in the TUI). */
      deleteRow(): void {
        if (!allowdelete) return;
        const at = context.currentRow;
        const n = context.computeCount();
        if (n < 1) return;
        const before = findAnyEventId('BEFORE_DELETE', 'BEFORE_INSERT_DELETE');
        if (before) context.queue.push({ id: before, arrline: at, infield: context.currentField });
        for (let r = at; r < n; r++) {
          const vals = readRow(r + 1);
          vals.forEach((v, c) => writeCell(c, r, v));
        }
        columns.forEach((_c, c) => writeCell(c, n, ''));
        context.shadow.delete(n);
        context.knownRows.delete(n);
        context.count = Math.max(n - 1, 0);
        if (context.currentRow > Math.max(context.count, 1)) {
          context.currentRow = Math.max(context.count, 1);
        }
        context.refreshGrid();
        const evt = findAnyEventId('AFTER_DELETE', 'AFTER_INSERT_DELETE');
        if (evt) context.enqueue({ id: evt, arrline: context.currentRow, infield: context.currentField });
      },

      getSyncValues(): ScreenValue[] { return []; },   // uniform context API

      /** Fire an `ON KEY (CONTROL-x)` block. `keycode` is the 4GL keycode the
       *  driver advertised in the event (CONTROL-B = "2"). The 4GL block sees
       *  the current cell via INFIELD/ARRLINE, so the pending edits go with it. */
      onKey(keycode: string): boolean {
        const evt = keyEvents.find(k => k.key === String(keycode));
        if (!evt) return false;
        log.debug('[InputArrayHandler] ON KEY', evt.label, '-> event', evt.id);
        context.enqueue({ id: evt.id, arrline: context.currentRow,
          infield: context.currentField });
        return true;
      },

      /** Fire an `ON ACTION name` block: same queue as ON KEY (the 4GL block sees the current cell). */
      onAction(id: string): boolean {
        const evt = actionEvents.find(a => a.id === String(id));
        if (!evt) return false;
        context.enqueue({ id: evt.id, arrline: context.currentRow, infield: context.currentField });
        return true;
      },

      action(actionId: string): void {
        if (!context.active) return;
        if (actionId === 'INTERRUPT') {
          context.queue.length = 0;
          context.enqueue({ id: 'INTERRUPT', arrline: context.currentRow,
            infield: context.currentField, terminal: true });
          return;
        }
        if (actionId === 'INSERTROW') { context.insertRow(); return; }
        if (actionId === 'DELETEROW') { context.deleteRow(); return; }
        // ON KEY toolbar buttons are coded 'ONKEY:<keycode>'
        if (actionId.startsWith('ONKEY:')) {
          context.onKey(actionId.slice('ONKEY:'.length));
          return;
        }
        if (actionId.startsWith('ONACTION:')) {
          context.onAction(actionId.slice('ONACTION:'.length));
          return;
        }
        // ACCEPT: append triggers first, then leave the current row
        // (AFTER FIELD/AFTER ROW), then accept
        context.syncNewRows();
        const afterField = findEventId('AFTER_FIELD', context.currentField);
        if (afterField) {
          context.queue.push({ id: afterField, arrline: context.currentRow,
            infield: context.currentField });
        }
        const afterRow = findEventId('AFTER_ROW');
        if (afterRow) {
          context.queue.push({ id: afterRow, arrline: context.currentRow,
            infield: context.currentField });
        }
        context.queue.push({ id: actionId || 'ACCEPT', arrline: context.currentRow,
          infield: context.currentField, terminal: true });
        context.flush();
      },

      ContextActivate(d?: any): void {
        if (d && d._envelopeID !== undefined) envelopeId = String(d._envelopeID);
        if (d && Array.isArray(d.Rows)) context.applyRows(d.Rows);
        context.awaitingReply = false;
        context.active = true;

        if (context.firstActivate) {
          context.firstActivate = false;
          context.enableUi();
          // Entering row 1 fires BEFORE ROW / BEFORE FIELD (TUI semantics)
          const beforeRow = findEventId('BEFORE_ROW');
          if (beforeRow) {
            context.queue.push({ id: beforeRow, arrline: context.currentRow,
              infield: context.currentField });
          }
          const beforeField = findEventId('BEFORE_FIELD', context.currentField);
          if (beforeField) {
            context.queue.push({ id: beforeField, arrline: context.currentRow,
              infield: context.currentField });
          }
        }
        context.flush();
      },

      enableUi(): void {
        if (!appService) return;
        const enabled: string[] = [];
        const lastRow = Math.min(context.count + 1, maxarrsize);
        for (let r = 1; r <= Math.max(lastRow, table.pageSize || 1) && r <= maxarrsize; r++) {
          for (const c of columns) {
            enabled.push(`${colBare(c)}[${r}]`);
            enabled.push(`${c.name}[${r}]`);
          }
        }
        appService.setWindowEnabledFields(app, windowName, enabled);
        appService.setWindowActiveContext(app, windowName, context);
        const toolbar: MenuItem[] = [
          { label: 'OK', code: 'ACCEPT', isTitle: false } as MenuItem,
          { label: 'Cancel', code: 'INTERRUPT', isTitle: false } as MenuItem,
        ];
        if (allowinsert) toolbar.push({ label: 'Insert row', code: 'INSERTROW', isTitle: false } as MenuItem);
        if (allowdelete) toolbar.push({ label: 'Delete row', code: 'DELETEROW', isTitle: false } as MenuItem);
        // ON KEY blocks get a button each — in the TUI these are keystrokes the
        // program tells you about (fgldemo: "press CTRL-B to scan stock list");
        // Ctrl+letter still works via onKey(), this just makes them discoverable.
        for (const k of keyEvents) {
          toolbar.push({ label: k.label, code: `ONKEY:${k.key}`, isTitle: false } as MenuItem);
        }
        for (const a of actionEvents) {
          toolbar.push({ label: a.label, code: `ONACTION:${a.id}`, isTitle: false } as MenuItem);
        }
        appService.setWindowToolbar(app, windowName, toolbar);
        context.refreshGrid();
      },

      ContextDeactivate(): void {
        context.active = false;
        if (appService) {
          appService.setWindowEnabledFields(app, windowName, null);
          appService.setWindowToolbar(app, windowName, null);
          appService.setWindowActiveContext(app, windowName, null);
          appService.notifyWindowsChanged();
        }
      },

      ContextFree(): void {
        if (context.active) context.ContextDeactivate();
        if (app.contexts) app.contexts.delete('C' + contextId);
      },
    };

    // The window sets activeContext.lastFocusField on every cell focus — turn
    // that into row/field navigation events.
    Object.defineProperty(context, 'lastFocusField', {
      get() { return context._lastFocusField; },
      set(fieldName: string) {
        context._lastFocusField = fieldName;
        const m = String(fieldName || '').match(/^(.*?)\[(\d+)\]$/);
        if (!m) return;
        const bare = m[1].split('.').pop() || m[1];
        const row = parseInt(m[2], 10);
        if (columns.some(c => colBare(c) === bare)) {
          context.moveTo(row, bare);
        }
      },
    });

    // WITHOUT_DEFAULTS=0 → the program wants a cleared array at input start
    if (!withoutDefaults) {
      const visible = Math.max(table.pageSize || 1, table._rowCount || 0);
      for (let r = 1; r <= visible; r++) {
        columns.forEach((_c, c) => writeCell(c, r, ''));
      }
      context.count = 0;
      context.shadow.clear();
    } else {
      // snapshot pre-displayed values so they don't read as user edits
      for (let r = 1; r <= Math.max(context.count, table.pageSize || 1); r++) {
        context.shadow.set(r, readRow(r));
      }
      // rows 1..ARRCOUNT already exist in the program's array
      for (let r = 1; r <= context.count; r++) context.knownRows.add(r);
    }

    if (!app.contexts) app.contexts = new Map();
    app.contexts.set('C' + contextId, context);
    log.debug('[InputArrayHandler] Context registered: C' + contextId);
  }
}
