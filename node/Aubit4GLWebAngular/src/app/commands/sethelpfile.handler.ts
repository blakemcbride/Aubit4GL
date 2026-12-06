import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * SETHELPFILE Command Handler
 * 
 * Set help file reference for SHOWHELP command.
 * Stores help file prefix for later use by SHOWHELP.
 * 
 * Command Format:
 * {
 *   type: 'SETHELPFILE',
 *   filename: string        // Help file path/prefix
 * }
 * 
 * ExtJS Reference: Commands/SetHelpFile.js (~20 lines)
 */
export class SetHelpFileHandler implements CommandHandler {

  private socketService?: SocketService;

  // Static storage for help file prefix - shared across instances
  private static helpFilePrefix = 'help';

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[SetHelpFileHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const filename = command.attributes?.['filename'] || command.attributes?.['FILENAME'];

    log.debug('[SetHelpFileHandler] SETHELPFILE command received:', {
      filename
    });

    if (filename) {
      // Remove file extension if present
      const prefix = filename.replace(/\.[^/.]+$/, '');
      SetHelpFileHandler.helpFilePrefix = prefix;
      log.debug('[SetHelpFileHandler] Help file prefix set to:', prefix);
    }
  }

  static getHelpFilePrefix(): string {
    return SetHelpFileHandler.helpFilePrefix;
  }
}
