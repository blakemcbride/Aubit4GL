import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * SCREENMODE Command Handler
 * 
 * Sets the screen display mode (fullscreen, windowed, etc.).
 * Controls overall UI layout and window management modes.
 * 
 * Command Format:
 * {
 *   type: 'SCREENMODE',
 *   mode: 'FULLSCREEN' | 'WINDOWED' | 'MDI' | 'NORMAL'
 * }
 * 
 * ExtJS Reference: Commands/ScreenMode.js (~25 lines)
 */
export class ScreenmodeHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ScreenmodeHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const mode = (command.attributes?.['mode'] || command.attributes?.['MODE'] || 'NORMAL').toUpperCase();

    log.debug('[ScreenmodeHandler] Setting screen mode:', mode);

    // Get the main application container
    const appContainer = document.getElementById('app-container') || document.body;

    // Remove existing mode classes
    appContainer.classList.remove('screen-mode-fullscreen', 'screen-mode-windowed', 'screen-mode-mdi', 'screen-mode-normal');

    // Apply new mode
    switch (mode) {
      case 'FULLSCREEN':
        this.setFullscreenMode(app, appContainer);
        break;

      case 'WINDOWED':
        this.setWindowedMode(app, appContainer);
        break;

      case 'MDI':
        this.setMDIMode(app, appContainer);
        break;

      case 'NORMAL':
      default:
        this.setNormalMode(app, appContainer);
        break;
    }

    // Store current mode in app state
    (app as any).currentScreenMode = mode;

    log.debug('[ScreenmodeHandler] Screen mode set to:', mode);
  }

  private setFullscreenMode(app: Application, container: Element): void {
    container.classList.add('screen-mode-fullscreen');
    
    // Hide window borders and toolbars
    const windows = document.querySelectorAll('[data-window-type]');
    Array.from(windows).forEach(win => {
      const header = win.querySelector('.window-header');
      if (header) {
        header.classList.add('hidden');
      }
    });

    // Maximize main window
    const screenWindow = document.getElementById('window-screen');
    if (screenWindow) {
      screenWindow.style.width = '100%';
      screenWindow.style.height = '100%';
      screenWindow.style.top = '0';
      screenWindow.style.left = '0';
    }
  }

  private setWindowedMode(app: Application, container: Element): void {
    container.classList.add('screen-mode-windowed');
    
    // Show all window decorations
    const windows = document.querySelectorAll('[data-window-type]');
    Array.from(windows).forEach(win => {
      const header = win.querySelector('.window-header');
      if (header) {
        header.classList.remove('hidden');
      }
      // Restore default positioning
      (win as HTMLElement).style.position = 'absolute';
    });
  }

  private setMDIMode(app: Application, container: Element): void {
    container.classList.add('screen-mode-mdi');
    
    // Create MDI container if it doesn't exist
    let mdiContainer = document.getElementById('mdi-container');
    if (!mdiContainer) {
      mdiContainer = document.createElement('div');
      mdiContainer.id = 'mdi-container';
      mdiContainer.className = 'mdi-container';
      container.appendChild(mdiContainer);
    }

    // Move all windows into MDI container
    const windows = document.querySelectorAll('[data-window-type]');
    Array.from(windows).forEach(win => {
      if (win !== mdiContainer) {
        mdiContainer!.appendChild(win);
      }
    });

    // Show window decorations for MDI
    Array.from(windows).forEach(win => {
      const header = win.querySelector('.window-header');
      if (header) {
        header.classList.remove('hidden');
      }
    });
  }

  private setNormalMode(app: Application, container: Element): void {
    container.classList.add('screen-mode-normal');
    
    // Show standard window layout
    const windows = document.querySelectorAll('[data-window-type]');
    Array.from(windows).forEach(win => {
      const header = win.querySelector('.window-header');
      if (header) {
        header.classList.remove('hidden');
      }
    });
  }
}
