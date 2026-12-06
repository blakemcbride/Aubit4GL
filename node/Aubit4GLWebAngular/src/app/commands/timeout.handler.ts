import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * TIMEOUT Command Handler
 * 
 * Set input timeout - program waits for user input up to timeout limit.
 * Returns interrupt/timeout event if no input within time.
 * 
 * Command Format:
 * {
 *   type: 'TIMEOUT',
 *   seconds: number         // Timeout in seconds
 * }
 * 
 * ExtJS Reference: Commands/Timeout.js (~20 lines)
 */
export class TimeoutHandler implements CommandHandler {

  private socketService?: SocketService;
  private timeoutHandle?: number;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[TimeoutHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const seconds = parseInt(command.attributes?.['seconds'] || command.attributes?.['SECONDS'] || '0');

    log.debug('[TimeoutHandler] TIMEOUT command received:', {
      seconds
    });

    if (seconds > 0) {
      // Clear any existing timeout
      if (this.timeoutHandle) {
        clearTimeout(this.timeoutHandle);
      }

      // Set new timeout
      this.timeoutHandle = window.setTimeout(() => {
        log.debug('[TimeoutHandler] Timeout expired - sending timeout event');
        
        // Send timeout event back to application
        this.sendResponse(app, {
          ID: 'TIMEOUT',
          type: 'TIMEOUT'
        });

        this.timeoutHandle = undefined;
      }, seconds * 1000);

      log.debug('[TimeoutHandler] Timeout set for', seconds, 'seconds');
    }
  }

  /**
   * Clear any active timeout
   */
  clearActiveTimeout(): void {
    if (this.timeoutHandle) {
      clearTimeout(this.timeoutHandle);
      this.timeoutHandle = undefined;
      log.debug('[TimeoutHandler] Timeout cleared');
    }
  }

  private sendResponse(app: Application, response: any): void {
    if (this.socketService) {
      const packet = {
        ENVELOPEID: '0',
        INFIELD: '',
        LASTKEY: '',
        SVS: [],
        ...response
      };
      this.socketService.emit('trigger', packet);
    }
  }
}
