import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { log } from '../shared/utils/log';

/**
 * FREE Command Handler
 * Direct port from ExtJS: node/Aubit4GLWeb/app/Commands/Free.js
 * 
 * Logic:
 * var c = currentApplication.Contexts["C"+context]
 * if (!c) { return; }
 * if (c.ContextFree) { c.ContextFree(d); }
 * currentApplication.Contexts["C"+context] = null
 * 
 * Exact match of ExtJS logic (18 lines)
 */
export class FreeHandler implements CommandHandler {
  init(injector: Injector): void {}

  async handle(app: Application, command: Command): Promise<void> {
    // Real payload: {"type":"FREE","UITYPE":"MENU","CONTEXT":2}
    const cmd = command as any;
    const context = cmd.CONTEXT ?? cmd.context ??
      command.attributes?.['CONTEXT'] ?? command.attributes?.['context'];
    const c = app.contexts.get('C' + context);
    if (!c) {
      log.debug('FREE No context ' + context);
      return;
    }
    if ('ContextFree' in c) {
      (c as any).ContextFree(command);
    }
    app.contexts.delete('C' + context);
  }
}
