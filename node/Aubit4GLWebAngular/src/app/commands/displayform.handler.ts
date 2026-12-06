import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * DISPLAYFORM Command Handler
 * 
 * Displays a form in the current window.
 * Mirrors ExtJS: currentWindow.setActiveForm(frm)
 */
export class DisplayformHandler implements CommandHandler {
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[DisplayformHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const formName = command.attributes?.['formname'] ||
      command.attributes?.['FORMNAME'] ||
      (command as any)['formname'] ||
      (command as any)['FORMNAME'];

    if (!formName) {
      console.warn('[DisplayformHandler] No form name specified.');
      return;
    }

    log.debug('[DisplayformHandler] Displaying form:', formName);

    const form = app.forms?.get(formName);
    if (!form) {
      console.warn('[DisplayformHandler] Form not found:', formName, 'Available:', Array.from(app.forms?.keys() || []));
      return;
    }

    // Set the form on the current window (mirrors ExtJS currentWindow.setActiveForm)
    const windowName = app.currentWindow || 'screen';
    log.debug('[DisplayformHandler] Setting form on window:', windowName);

    if (this.applicationService) {
      this.applicationService.setWindowForm(app, windowName, form);
    }
  }
}
