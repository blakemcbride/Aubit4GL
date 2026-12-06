import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * SHOWWINDOW Command Handler
 * 
 * Shows a previously hidden window.
 * Window must have been created with OPENWINDOW and hidden with HIDEWINDOW.
 * 
 * Command Format:
 * {
 *   type: 'SHOWWINDOW',
 *   window: 'windowname'
 * }
 * 
 * ExtJS Reference: Commands/ShowWindow.js (~15 lines)
 */
export class ShowwindowHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ShowwindowHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const windowName = command.attributes?.['window'] || command.attributes?.['WINDOW'];

    log.debug('[ShowwindowHandler] Showing window:', windowName);

    if (!windowName) {
      console.warn('[ShowwindowHandler] No window name specified');
      return;
    }

    // Get the window element
    const windowElement = document.getElementById(`window-${windowName}`) as HTMLElement;
    if (!windowElement) {
      console.warn('[ShowwindowHandler] Window element not found:', windowName);
      return;
    }

    // Show the window
    windowElement.style.display = 'block';
    windowElement.style.visibility = 'visible';
    windowElement.classList.remove('hidden');

    // Bring window to front by adjusting z-index
    this.bringWindowToFront(windowElement);

    // Update window state
    const windowState = app.windows.get(windowName);
    if (windowState) {
      windowState.visible = true;
    }

    // Make this the current window
    app.currentWindow = windowName;

    log.debug('[ShowwindowHandler] Window shown:', windowName);
  }

  private bringWindowToFront(windowElement: HTMLElement): void {
    // Get all windows
    const allWindows = document.querySelectorAll('[data-window-type]');
    let maxZIndex = 0;

    // Find current max z-index
    Array.from(allWindows).forEach(win => {
      const zIndex = parseInt(window.getComputedStyle(win as HTMLElement).zIndex) || 0;
      maxZIndex = Math.max(maxZIndex, zIndex);
    });

    // Set this window's z-index higher
    windowElement.style.zIndex = String(maxZIndex + 1);
  }
}
