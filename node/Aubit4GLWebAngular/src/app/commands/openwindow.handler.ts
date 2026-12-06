import { inheritedLineOptions } from '../shared/utils/line-options';
import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * OPENWINDOW Command Handler
 * 
 * Creates a window and registers it via ApplicationService.
 * No DOM manipulation — rendering handled by WindowComponent.
 */
export class OpenwindowHandler implements CommandHandler {
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[OpenwindowHandler] ApplicationService not available');
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;

    const windowName = cmd.window || cmd.name || `window_${Date.now()}`;
    const x = parseInt(cmd.x || '0');
    const y = parseInt(cmd.y || '0');
    const rows = parseInt(cmd.rows || '24');
    const columns = parseInt(cmd.columns || '80');
    const border = cmd.border === '1' || cmd.border === 1;

    log.debug('[OpenwindowHandler] Opening window:', { windowName, x, y, rows, columns, border });

    if (!app.windows) app.windows = new Map();

    const windowState = {
      name: windowName,
      x: x,
      y: y,
      width: columns,
      height: rows,
      visible: true,
      border: border,
      formLine: app.options?.formLine || 3,
      lineOptions: inheritedLineOptions(app),
      menuLine: app.options?.menuLine || 1,
    };

    app.currentWindow = windowName;

    if (this.applicationService) {
      this.applicationService.setWindow(app, windowName, windowState);
    } else {
      app.windows.set(windowName, windowState);
      if (!app.windowStack.includes(windowName)) {
        app.windowStack.push(windowName);
      }
    }
  }
}
