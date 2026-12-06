import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command, TriggeredPacket } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * MENUACTION Command Handler
 * 
 * Triggers a menu action by name and sends TRIGGERED response.
 * Used when the server wants to programmatically activate a menu item.
 * 
 * Source: node/Aubit4GLWeb/app/Commands/MenuAction.js (~35 lines)
 * 
 * Command structure from server:
 * <MENUACTION ID="menuitem_name" />
 * 
 * Responsibilities:
 * - Find menu item/action by name/ID
 * - Trigger the action
 * - Send TRIGGERED response with the menu action name
 */
export class MenuActionHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[MenuActionHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[MenuActionHandler] Handling MENUACTION command:', command);

    const actionId = command.attributes?.['ID'] || 
                     command.attributes?.['id'] ||
                     command['id'] ||
                     '';
    
    const actionName = command.attributes?.['ACTION'] || 
                       command.attributes?.['action'] ||
                       command['action'] ||
                       '';

    const context = command.attributes?.['CONTEXT'] || 
                    command.attributes?.['context'] ||
                    command['context'];

    const envelopeId = (command as any)._envelopeID || 0;

    log.debug('[MenuActionHandler] Action ID:', actionId, 'Action Name:', actionName, 'Context:', context);

    // Try to find and click the menu item by ID
    const menuItem = this.findMenuItemByIdOrName(actionId || actionName);
    
    if (menuItem) {
      log.debug('[MenuActionHandler] Found menu item, triggering click');
      menuItem.click();
    } else {
      console.warn('[MenuActionHandler] Menu item not found:', actionId || actionName);
    }

    // Send TRIGGERED response with the menu option ID
    if (this.socketService) {
      try {
        const packet: TriggeredPacket = {
          ENVELOPEID: envelopeId,
          ID: actionId || actionName || '', // Menu option ID
          SVS: [] // No field data for menu responses
        };
        
        this.socketService.sendTriggered(packet);
      } catch (e) {
        console.error('[MenuActionHandler] Failed to send TRIGGERED packet:', e);
      }
    }
  }

  /**
   * Find menu item by ID or name
   */
  private findMenuItemByIdOrName(identifier: string): HTMLElement | null {
    if (!identifier) {
      return null;
    }

    // Try to find by ID first
    let element = document.getElementById(identifier);
    if (element) {
      return element;
    }

    // Try to find by data-action attribute
    element = document.querySelector(`[data-action="${identifier}"]`);
    if (element) {
      return element as HTMLElement;
    }

    // Try to find by text content in menu
    const allMenuItems = document.querySelectorAll('.menu-item, .menu-option, .menu-action');
    for (let i = 0; i < allMenuItems.length; i++) {
      const item = allMenuItems[i];
      if (item.textContent?.trim() === identifier) {
        return item as HTMLElement;
      }
    }

    return null;
  }
}
