import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';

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

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ClearwindowHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const windowName = command.attributes?.['window'] || command.attributes?.['WINDOW'];
    
    console.log('[ClearwindowHandler] Clearing window:', windowName);

    if (!windowName) {
      console.warn('[ClearwindowHandler] No window name specified');
      return;
    }

    // Get the window element
    const windowElement = document.getElementById(`window-${windowName}`);

    if (!windowElement) {
      console.warn('[ClearwindowHandler] Window element not found:', windowName);
      return;
    }

    // Clear all content from the window
    windowElement.innerHTML = '';

    // Update window state if it exists
    const windowState = app.windows.get(windowName);
    if (windowState) {
      // Window cleared
    }

    console.log('[ClearwindowHandler] Window cleared successfully:', windowName);
  }
}
