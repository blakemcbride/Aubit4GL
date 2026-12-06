import { Command, Application } from '../shared/models';
import { CommandHandler } from '../core/command-dispatcher.service';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';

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
      console.log('[MessageHandler] (no window):', data);
      return;
    }
    this.appService?.setWindowMessage(app, windowName, data);
  }
}
