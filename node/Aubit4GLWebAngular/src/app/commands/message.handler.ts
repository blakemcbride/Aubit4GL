import { Command, Application } from '../shared/models';
import { CommandHandler } from '../core/command-dispatcher.service';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { attrToStyle } from '../shared/utils/attr.utils';
import { CommandUtils } from '../shared/utils/command.utils';
import { log } from '../shared/utils/log';

/**
 * MESSAGE Command Handler
 *
 * Real payload (verified live, iarrtest BEFORE ROW):
 *   {"type":"MESSAGE", "ATTRIBUTE":"-1    ", "WAIT":0, "Data":"on row 1"}
 *
 * TUI semantics: the text shows on the window's message line and stays until
 * replaced; MESSAGE "" clears it.
 */
export class MessageHandler implements CommandHandler {
  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.appService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[MessageHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const data = String(cmd.Data ?? cmd.data ?? command.attributes?.['data'] ?? '');
    const windowName = app.currentWindow;
    if (!windowName) {
      log.debug('[MessageHandler] (no window):', data);
      return;
    }
    this.appService?.setWindowMessage(app, windowName, data, attrToStyle(CommandUtils.getAttr(command, 'ATTRIBUTE')));
  }
}
