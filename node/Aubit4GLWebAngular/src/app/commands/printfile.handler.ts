import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * PRINTFILE Command Handler
 * 
 * Print file to printer or file.
 * Web version opens browser print dialog or sends to server.
 * 
 * Command Format:
 * {
 *   type: 'PRINTFILE',
 *   name: string,           // File name
 *   pageLength: number,     // Page length
 *   mode: string,           // Print mode
 *   data: any               // File data
 * }
 * 
 * ExtJS Reference: Commands/PrintFile.js (~25 lines)
 * Note: Web version limited - uses browser print or requires server
 */
export class PrintFileHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[PrintFileHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const name = command.attributes?.['name'] || command.attributes?.['NAME'];
    const pageLength = command.attributes?.['pageLength'] || command.attributes?.['PAGELENGTH'];
    const mode = command.attributes?.['mode'] || command.attributes?.['MODE'];
    const data = command.attributes?.['data'] || command.attributes?.['DATA'];

    log.debug('[PrintFileHandler] PRINTFILE command received:', {
      name,
      pageLength,
      mode,
      data: data ? `${data.length} bytes` : 'no data'
    });

    // Web implementation - could open browser print dialog
    if (data) {
      log.debug('[PrintFileHandler] Print data - would send to server or open print dialog');
    }
  }
}
