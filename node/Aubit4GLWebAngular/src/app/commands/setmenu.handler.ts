import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * SETMENU Command Handler
 * 
 * Set current menu context/selection.
 * Part of menu system management.
 * 
 * Command Format:
 * {
 *   type: 'SETMENU',
 *   context: string,        // Menu context
 *   id: string,             // Menu ID
 *   text: string,           // Menu text
 *   description: string     // Menu description
 * }
 * 
 * ExtJS Reference: Commands/MenuSet.js (~25 lines)
 */
export class SetMenuHandler implements CommandHandler {

  private socketService?: SocketService;
  private currentMenu: any = {};

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[SetMenuHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const context = command.attributes?.['context'] || command.attributes?.['CONTEXT'];
    const id = command.attributes?.['id'] || command.attributes?.['ID'];
    const text = command.attributes?.['text'] || command.attributes?.['TEXT'];
    const description = command.attributes?.['description'] || command.attributes?.['DESCRIPTION'];

    log.debug('[SetMenuHandler] SETMENU command received:', {
      context,
      id,
      text,
      description
    });

    // Store current menu state
    this.currentMenu = {
      context,
      id,
      text,
      description
    };

    log.debug('[SetMenuHandler] Current menu set');
  }

  getCurrentMenu(): any {
    return this.currentMenu;
  }
}
