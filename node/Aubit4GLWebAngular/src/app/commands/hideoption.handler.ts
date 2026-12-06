import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * HIDEOPTION Command Handler
 * 
 * Hide specific menu option (make invisible).
 * Programmatically hide a menu option from user selection.
 * 
 * Source: node/Aubit4GLWeb/app/Commands/HideOption.js (~30 lines)
 * 
 * Command structure from server:
 * <HIDEOPTION CONTEXT="1" OPTION="option_name" />
 * 
 * Responsibilities:
 * - Find menu option by name
 * - Make option invisible/hidden
 * - Update menu/toolbar UI
 * - Maintain option state
 */
export class HideOptionHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[HideOptionHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[HideOptionHandler] Handling HIDEOPTION command:', command);

    const contextId = command.attributes?.['CONTEXT'] || 
                      command.attributes?.['context'] ||
                      command['context'];

    const option = command.attributes?.['OPTION'] || 
                   command.attributes?.['option'] ||
                   command['option'];

    log.debug('[HideOptionHandler] Hiding option:', option, 'Context:', contextId);

    if (!option) {
      console.warn('[HideOptionHandler] No OPTION specified');
      return;
    }

    // Find the menu option element
    const optionElement = this.findOptionElement(option);
    
    if (!optionElement) {
      console.warn('[HideOptionHandler] Option element not found:', option);
      return;
    }

    // Hide the option
    this.hideOption(optionElement);

    log.debug('[HideOptionHandler] Option hidden:', option);
  }

  /**
   * Find menu option element by name
   */
  private findOptionElement(optionName: string): HTMLElement | null {
    if (!optionName) {
      return null;
    }

    // Try to find by ID
    let element = document.getElementById(optionName);
    if (element) {
      return element;
    }

    // Try to find by data-option attribute
    element = document.querySelector(`[data-option="${optionName}"]`) as HTMLElement;
    if (element) {
      return element;
    }

    // Try to find by data-action attribute
    element = document.querySelector(`[data-action="${optionName}"]`) as HTMLElement;
    if (element) {
      return element;
    }

    // Try to find in menu items
    const menuItems = document.querySelectorAll('.menu-item, .menu-option, .option-item');
    for (let i = 0; i < menuItems.length; i++) {
      const item = menuItems[i];
      if ((item.textContent?.trim() === optionName) ||
          (item.getAttribute('data-option') === optionName) ||
          (item.getAttribute('data-action') === optionName)) {
        return item as HTMLElement;
      }
    }

    return null;
  }

  /**
   * Hide the option element
   */
  private hideOption(element: HTMLElement): void {
    log.debug('[HideOptionHandler] Hiding element:', element);

    // Add hidden classes
    element.classList.add('hidden', 'invisible');

    // Set display to hidden
    element.style.display = 'none';
    element.style.visibility = 'hidden';

    // Add hidden attribute
    element.setAttribute('hidden', 'hidden');

    // Disable the element
    element.setAttribute('disabled', 'disabled');
    element.classList.add('disabled');

    // Remove visible/shown classes
    element.classList.remove('visible', 'shown');

    // Trigger animation if needed
    element.classList.add('hide-animation');
    setTimeout(() => {
      element.classList.remove('hide-animation');
    }, 300);
  }
}
