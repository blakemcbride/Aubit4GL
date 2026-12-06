import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { log } from '../shared/utils/log';

/**
 * CLOSEWINDOW Command Handler
 * 
 * Closes a specific window or current window.
 */
export class ClosewindowHandler implements CommandHandler {
    init(injector: Injector): void {
        // No dependencies
    }

    async handle(app: Application, command: Command): Promise<void> {
        const windowName = command.attributes?.['WINDOW'] || command.attributes?.['window'] || app.currentWindow;

        if (!windowName) {
            console.warn('[ClosewindowHandler] No window specified and no current window');
            return;
        }

        log.debug(`[ClosewindowHandler] Closing window: ${windowName}`);

        // Remove from app state
        if (app.windows.has(windowName)) {
            app.windows.delete(windowName);

            // Update stack
            const stackIdx = app.windowStack.indexOf(windowName);
            if (stackIdx > -1) {
                app.windowStack.splice(stackIdx, 1);
            }

            // Update current window if we closed the active one
            if (app.currentWindow === windowName) {
                app.currentWindow = app.windowStack.length > 0
                    ? app.windowStack[app.windowStack.length - 1]
                    : null;
            }

            // Remove from DOM (Temporary until view binding is complete)
            const winEl = document.getElementById(`window-${windowName}`);
            if (winEl) {
                winEl.remove();
            }
        } else {
            console.warn(`[ClosewindowHandler] Window not found: ${windowName}`);
        }
    }
}
