import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';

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

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ClearscreenHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    console.log('[ClearscreenHandler] Clearing screen');

    // Get the main screen window
    const screenWindowName = app.currentWindow || '_screen';
    const screenElement = document.getElementById(`window-${screenWindowName}`);

    if (!screenElement) {
      console.warn('[ClearscreenHandler] Screen window element not found:', screenWindowName);
      return;
    }

    // Clear all content from the screen
    screenElement.innerHTML = '';

    // Reset stdout buffer
    if (!app.stdoutBuffer) {
      app.stdoutBuffer = [];
    } else {
      app.stdoutBuffer.length = 0;
    }

    console.log('[ClearscreenHandler] Screen cleared successfully');
  }
}
