import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * REPORTPAUSE Command Handler
 *
 * Real payload (verified live, fgldemo Add-order invoice report):
 *   {"type":"REPORTPAUSE","Data":"Type RETURN to continue"}
 * Emitted by `PAUSE "..."` in a REPORT going to the screen
 * (json.c UILIB_A4GL_report_pause).
 *
 * NOTE: unlike a TUI PAUSE, the driver does NOT block on this — it is
 * fire-and-forget, so there is nothing to reply to and the program carries on
 * by itself. We only surface the text (it was being dropped silently).
 */
export class ReportpauseHandler implements CommandHandler {
  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.appService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[ReportpauseHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const text = String(cmd.Data ?? cmd.data ?? '');
    log.debug('[ReportpauseHandler] report pause:', text);
    const windowName = app.currentWindow;
    if (windowName && this.appService) {
      this.appService.setWindowMessage(app, windowName, text);
    }
  }
}
