import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * CLEAR Command Handler
 *
 * Real payload (verified live, fgldemo get_order):
 *   { type:"CLEAR", TODEFAULT:0, Fields:[{Name:"orders.*"}] }
 *   { type:"CLEAR", TODEFAULT:0, Fields:[{Name:"s_items.*"}] }     (array row 1)
 *   { type:"CLEAR", TODEFAULT:0, Fields:[{Name:"s_items[2].*"}] }  (array row 2)
 *
 * Clears the named fields / record / screen-array row. Without this, the
 * order form kept stale data between orders.
 */
export class ClearHandler implements CommandHandler {
  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.appService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[ClearHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const windowName = app.currentWindow || '_screen';

    // Fields:[{Name:"..."}] (real payload), or legacy comma-string FIELDLIST
    const specs: string[] = [];
    const fieldsArr = cmd.Fields ?? cmd.fields;
    if (Array.isArray(fieldsArr)) {
      for (const f of fieldsArr) {
        if (f && (f.Name || f.name)) specs.push(String(f.Name ?? f.name));
      }
    } else {
      const fl = cmd.FIELDLIST ?? cmd.fieldlist ?? command.attributes?.['fieldlist'];
      if (fl) specs.push(...String(fl).split(',').map(s => s.trim()).filter(Boolean));
    }

    if (!this.appService || specs.length === 0) return;
    log.debug('[ClearHandler] clearing:', specs.join(', '));
    for (const spec of specs) {
      this.appService.clearFieldSpec(app, windowName, spec);
    }
  }
}
