import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * HIDEWINDOW Command Handler
 * 
 * Hides a window from the user without destroying it.
 * Window state is preserved and can be shown again with SHOWWINDOW.
 * 
 * Command Format:
 * {
 *   type: 'HIDEWINDOW',
 *   window: 'windowname'
 * }
 * 
 * ExtJS Reference: Commands/HideWindow.js (~15 lines)
 */
export class HidewindowHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[HidewindowHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const windowName = command.attributes?.['window'] || command.attributes?.['WINDOW'];

    log.debug('[HidewindowHandler] Hiding window:', windowName);

    if (!windowName) {
      console.warn('[HidewindowHandler] No window name specified');
      return;
    }

    // Get the window element
    const windowElement = document.getElementById(`window-${windowName}`) as HTMLElement;
    if (!windowElement) {
      console.warn('[HidewindowHandler] Window element not found:', windowName);
      return;
    }

    // Hide the window
    windowElement.style.display = 'none';
    windowElement.style.visibility = 'hidden';
    windowElement.classList.add('hidden');

    // Update window state
    const windowState = app.windows.get(windowName);
    if (windowState) {
      windowState.visible = false;
    }

    // If this was the current window, switch to another visible window
    if (app.currentWindow === windowName) {
      const visibleWindow = Array.from(app.windows.values()).find(w => w.visible && w.name !== windowName);
      if (visibleWindow) {
        app.currentWindow = visibleWindow.name;
      } else {
        app.currentWindow = 'screen';
      }
    }

    log.debug('[HidewindowHandler] Window hidden:', windowName);
  }
}
