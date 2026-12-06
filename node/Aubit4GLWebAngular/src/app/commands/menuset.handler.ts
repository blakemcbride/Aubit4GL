import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * MENUSET Command Handler
 * 
 * Enable or disable menu items dynamically.
 * Controls whether menu options can be selected by the user.
 * 
 * Source: node/Aubit4GLWeb/app/Commands/MenuSet.js (~40 lines)
 * 
 * Command structure from server:
 * <MENUSET ID="menuitem_name" STATUS="enabled|disabled" />
 * or
 * <MENUSET OPTION="name" TEXT="new_text" DESCRIPTION="description" />
 * 
 * Responsibilities:
 * - Find menu item by ID/name
 * - Set enabled/disabled state
 * - Update text/description if provided
 * - Update DOM and UI state
 */
export class MenuSetHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[MenuSetHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[MenuSetHandler] Handling MENUSET command:', command);

    const id = command.attributes?.['ID'] || 
               command.attributes?.['id'] ||
               command['id'];

    const status = command.attributes?.['STATUS'] || 
                   command.attributes?.['status'] ||
                   command['status'];

    const text = command.attributes?.['TEXT'] || 
                 command.attributes?.['text'] ||
                 command['text'];

    const description = command.attributes?.['DESCRIPTION'] || 
                        command.attributes?.['description'] ||
                        command['description'];

    const option = command.attributes?.['OPTION'] || 
                   command.attributes?.['option'] ||
                   command['option'];

    log.debug('[MenuSetHandler] Menu ID:', id, 'Status:', status, 'Text:', text, 'Option:', option);

    // Find the menu item
    const menuItem = this.findMenuItemByIdOrName(id || option);
    
    if (!menuItem) {
      console.warn('[MenuSetHandler] Menu item not found:', id || option);
      return;
    }

    // Update enabled/disabled status
    if (status) {
      const isEnabled = status.toLowerCase() === 'enabled' || status === '1' || status === true;
      
      if (isEnabled) {
        menuItem.removeAttribute('disabled');
        menuItem.classList.remove('disabled');
      } else {
        menuItem.setAttribute('disabled', 'disabled');
        menuItem.classList.add('disabled');
      }
    }

    // Update text if provided
    if (text) {
      menuItem.textContent = text;
    }

    // Update description/title if provided
    if (description) {
      menuItem.setAttribute('title', description);
    }

    log.debug('[MenuSetHandler] Menu item updated:', menuItem);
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

    // Try to find by data-option attribute
    element = document.querySelector(`[data-option="${identifier}"]`);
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
