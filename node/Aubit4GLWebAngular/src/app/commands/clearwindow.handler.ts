import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';

/**
 * CLEARWINDOW Command Handler
 * 
 * Clears all content from a specific named window.
 * Similar to CLEARSCREEN but for non-main windows.
 * 
 * Command Format:
 * {
 *   type: 'CLEARWINDOW',
 *   window: 'windowname'
 * }
 * 
 * ExtJS Reference: Commands/ClearWindow.js (~20 lines)
 */
export class ClearwindowHandler implements CommandHandler {

  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.appService = injector.get(ApplicationService as any) as ApplicationService;
    } catch (e) {
      console.warn('[ClearwindowHandler] ApplicationService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const windowName = command.attributes?.['window'] || command.attributes?.['WINDOW']
      || command.attributes?.['Window'] || app.currentWindow;
    this.appService?.clearWindowContent(app, windowName);
  }
}
