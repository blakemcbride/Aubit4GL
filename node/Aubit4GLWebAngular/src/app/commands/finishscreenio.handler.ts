import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * FINISHSCREENIO Command Handler
 * 
 * Finalizes screen I/O operations and indicates that all output for 
 * the current screen interaction has been completed.
 * 
 * Command Format:
 * {
 *   type: 'FINISHSCREENIO',
 *   siotype: 'INPUT'
 * }
 * 
 * ExtJS Reference: Commands/FinishScreenIO.js (~25 lines)
 */
export class FinishscreenioHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[FinishscreenioHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const siotype = command.attributes?.['siotype'] || command.attributes?.['SIOTYPE'] || '';

    log.debug('[FinishscreenioHandler] Finishing screen I/O:', { siotype });

    // Disable any loading indicators
    this.clearLoadingState(app);

    // Re-enable form interaction
    const currentWindow = app.currentWindow || '_screen';
    const windowElement = document.getElementById(`window-${currentWindow}`);
    if (windowElement) {
      // Remove disabled state
      const disabledElements = windowElement.querySelectorAll('[disabled]');
      Array.from(disabledElements).forEach(elem => {
        if (siotype !== 'OUTPUT') {
          elem.removeAttribute('disabled');
        }
      });
    }

    log.debug('[FinishscreenioHandler] Screen I/O finished');
  }

  private clearLoadingState(app: Application): void {
    const loadingElements = document.querySelectorAll('.loading-indicator, .io-in-progress');
    Array.from(loadingElements).forEach(elem => elem.remove());
  }
}
