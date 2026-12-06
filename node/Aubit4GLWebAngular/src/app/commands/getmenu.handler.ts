import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { SetMenuHandler } from './setmenu.handler';
import { log } from '../shared/utils/log';

/**
 * GETMENU Command Handler
 * 
 * Get current menu context/selection.
 * Returns state of currently selected menu.
 * 
 * Command Format:
 * {
 *   type: 'GETMENU'
 * }
 * 
 * ExtJS Reference: Commands/MenuGet.js (~20 lines)
 * Note: Paired with SETMENU handler
 */
export class GetMenuHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[GetMenuHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[GetMenuHandler] GETMENU command received');

    // Note: In actual implementation, would need reference to SetMenuHandler instance
    // For now, just log the request
    // In practice, menu state would be managed by menu system

    log.debug('[GetMenuHandler] Current menu state would be returned to program');
  }
}
