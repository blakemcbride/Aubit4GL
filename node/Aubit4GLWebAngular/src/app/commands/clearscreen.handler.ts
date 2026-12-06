import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';

/**
 * CLEARSCREEN Command Handler
 * 
 * Clears all content from the current screen/main window.
 * Removes all text, fields, and form elements but keeps the window open.
 * 
 * Command Format:
 * {
 *   type: 'CLEARSCREEN'
 * }
 * 
 * ExtJS Reference: Commands/ClearScreen.js (~20 lines)
 */
export class ClearscreenHandler implements CommandHandler {

  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.appService = injector.get(ApplicationService as any) as ApplicationService;
    } catch (e) {
      console.warn('[ClearscreenHandler] ApplicationService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    // Angular windows are component state, not DOM ids: blank the window content.
    // (The Output panel's captured stdout is a log and is deliberately kept.)
    this.appService?.clearWindowContent(app, app.currentWindow || '_screen');
  }
}
