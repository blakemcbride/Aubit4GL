import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * SETWINDOWTITLE Command Handler
 * 
 * Updates the title of the current or specified window.
 * Changes the window title bar text.
 * 
 * Command Format:
 * {
 *   type: 'SETWINDOWTITLE',
 *   text: 'New Window Title'
 * }
 * 
 * ExtJS Reference: Commands/SetWindowTitle.js (~15 lines)
 */
export class SetwindowtitleHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[SetwindowtitleHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const newTitle = command.attributes?.['text'] || command.attributes?.['TEXT'] || '';
    const windowName = command.attributes?.['window'] || command.attributes?.['WINDOW'] || app.currentWindow || 'screen';

    log.debug('[SetwindowtitleHandler] Setting window title:', {
      window: windowName,
      title: newTitle
    });

    if (!newTitle) {
      console.warn('[SetwindowtitleHandler] No title text provided');
      return;
    }

    // Update window state
    const windowState = app.windows.get(windowName);
    if (windowState) {
      windowState.title = newTitle;
    }

    // Update window element title
    const windowElement = document.getElementById(`window-${windowName}`);
    if (windowElement) {
      // Look for title element in window header
      const titleElement = windowElement.querySelector('.window-title');
      if (titleElement) {
        titleElement.textContent = newTitle;
      } else {
        // If no title element exists, create one
        const header = windowElement.querySelector('.window-header');
        if (header) {
          const titleSpan = document.createElement('span');
          titleSpan.className = 'window-title';
          titleSpan.textContent = newTitle;
          header.appendChild(titleSpan);
        }
      }
    }

    log.debug('[SetwindowtitleHandler] Window title updated:', newTitle);
  }
}
