import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * CURRENTWINDOW Command Handler
 * 
 * Sets which window is currently active.
 * Mirrors ExtJS: currentApplication.windows[cwin].ensureCurrent()
 * No DOM manipulation — just state update.
 */
export class CurrentwindowHandler implements CommandHandler {
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[CurrentwindowHandler] ApplicationService not available');
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const windowName = cmd.window || cmd.attributes?.['window'] || cmd.attributes?.['WINDOW'];

    if (!windowName) {
      console.warn('[CurrentwindowHandler] No window name specified');
      return;
    }

    log.debug('[CurrentwindowHandler] Setting current window:', windowName);

    if (!app.windows || !app.windows.has(windowName)) {
      console.warn('[CurrentwindowHandler] Window not found:', windowName);
      return;
    }

    if (this.applicationService) {
      this.applicationService.bringWindowToFront(app, windowName);
    } else {
      app.currentWindow = windowName;
    }
  }
}
