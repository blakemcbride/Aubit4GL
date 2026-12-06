import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command, MenuItem } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * DISPLAYARRAY Command Handler
 *
 * `DISPLAY ARRAY p_items TO s_items.*` shows rows in a form's SCREEN ARRAY
 * (the Table layout item, e.g. orderform's s_items[4]) — NOT a floating table.
 *
 * Real payload (verified live, fgldemo Orders > Find-order):
 *   { type:"DISPLAYARRAY", CONTEXT:2, ARRCOUNT:4, ARRVARIABLES:7,
 *     Fields:[{Name:"s_items.*"}],
 *     Rows:[{SUBSCRIPT:"1", Data:["1","1","HRO","baseball gloves",...]}, ...,null],
 *     Events:[...] }
 * Each row's Data is POSITIONAL, matching the screen array's columns in order.
 *
 * Lifecycle: populate cells immediately, register a context; WAITFOREVENT
 * activates it (shows an OK toolbar + enables row clicks). ESC/OK -> ACCEPT,
 * row click -> ACCEPT with ARRLINE/SCRLINE.
 */
export class DisplayarrayHandler implements CommandHandler {
  private socketService?: SocketService;
  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[DisplayarrayHandler] SocketService not available:', e);
    }
    try {
      this.appService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[DisplayarrayHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const contextId = String(cmd.CONTEXT ?? cmd.context ?? '');
    const envelopeId = String(cmd._envelopeID ?? '0');
    const windowName = app.currentWindow || '_screen';

    const rowsData: any[] = Array.isArray(cmd.Rows) ? cmd.Rows.filter((r: any) => r != null) : [];
    const fieldName: string = cmd.Fields?.[0]?.Name ?? cmd.Fields?.[0]?.name ?? '';

    log.debug('[DisplayarrayHandler] DISPLAY ARRAY into', fieldName,
      '-', rowsData.length, 'rows, context', contextId);

    // Resolve the target screen array (FormTable) on the current window's form.
    const win = app.windows.get(windowName);
    const tables = win?.formDefinition?.tables || [];
    // Match by tabName against the Fields name ("s_items.*" -> "s_items"); else
    // fall back to the only table.
    const wantTab = fieldName.replace(/\.\*$/, '');
    const table = tables.find(t => t.tabName === wantTab) || tables[0];

    if (table && this.appService) {
      const cols = table.columns;
      for (const row of rowsData) {
        const sub = parseInt(String(row.SUBSCRIPT ?? row.subscript ?? '0'), 10);
        const data: any[] = Array.isArray(row.Data) ? row.Data : (row.data || []);
        if (!sub) continue;
        for (let c = 0; c < cols.length && c < data.length; c++) {
          const colName = (cols[c] as any).colName || cols[c].name;
          this.appService.setFormFieldValue(app, windowName, `${colName}[${sub}]`, String(data[c] ?? ''));
        }
      }
      // Clear any rows beyond the data (display arrays repaint the page)
      const prevCount = table._rowCount || table.pageSize;
      for (let sub = rowsData.length + 1; sub <= Math.max(prevCount, table.pageSize); sub++) {
        for (const col of cols) {
          const colName = col.colName || col.name;
          this.appService.setFormFieldValue(app, windowName, `${colName}[${sub}]`, '');
        }
      }
      // Row count drives how many rows the grid renders (ARRCOUNT can exceed
      // pageSize → the grid scrolls).
      table._rowCount = Math.max(rowsData.length, table.pageSize);
      table._windowed = true;   // DISPLAY ARRAY only: render a window of rows when huge
    } else {
      console.warn('[DisplayarrayHandler] No screen array table found for', fieldName);
    }

    const socketService = this.socketService;
    const appService = this.appService;

    const context = {
      type: 'DISPLAYARRAY',
      contextId,
      envelopeId,
      active: false,
      windowName,

      ContextActivate(_d?: any): void {
        context.active = true;
        if (appService) {
          appService.setWindowActiveContext(app, windowName, context);
          // OK exits the view (= ESC/ACCEPT in the TUI)
          appService.setWindowToolbar(app, windowName, [
            { label: 'OK', code: 'ACCEPT', isTitle: false } as MenuItem,
          ]);
          appService.notifyWindowsChanged();
        }
      },

      ContextDeactivate(): void {
        context.active = false;
        if (appService) {
          appService.setWindowActiveContext(app, windowName, null);
          appService.setWindowToolbar(app, windowName, null);
          appService.notifyWindowsChanged();
        }
      },

      ContextFree(): void {
        if (context.active) context.ContextDeactivate();
        if (app.contexts) app.contexts.delete('C' + contextId);
      },

      /** Toolbar OK (or a row click) -> accept and leave the array view */
      action(actionId: string): void {
        if (!context.active || !socketService) return;
        context.ContextDeactivate();
        socketService.sendTriggered({ ENVELOPEID: envelopeId, ID: actionId || 'ACCEPT' });
      },

      /** Optional: select a specific row (returns ARRLINE/SCRLINE) */
      selectRow(sub: number): void {
        if (!context.active || !socketService) return;
        context.ContextDeactivate();
        socketService.sendTriggered({
          ENVELOPEID: envelopeId, ID: 'ACCEPT', ARRLINE: sub, SCRLINE: sub,
        });
      },
    };

    if (!app.contexts) app.contexts = new Map();
    app.contexts.set('C' + contextId, context as any);
    log.debug('[DisplayarrayHandler] Context registered: C' + contextId);
  }
}
