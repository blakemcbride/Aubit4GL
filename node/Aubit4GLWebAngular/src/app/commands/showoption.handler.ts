import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * SHOWOPTION Command Handler
 * 
 * Show specific menu option (make visible).
 * Programmatically display a menu option that may have been hidden.
 * 
 * Source: node/Aubit4GLWeb/app/Commands/ShowOption.js (~30 lines)
 * 
 * Command structure from server:
 * <SHOWOPTION CONTEXT="1" OPTION="option_name" />
 * 
 * Responsibilities:
 * - Find menu option by name
 * - Make option visible
 * - Update menu/toolbar UI
 * - Maintain option state
 */
export class ShowOptionHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ShowOptionHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[ShowOptionHandler] Handling SHOWOPTION command:', command);

    const contextId = command.attributes?.['CONTEXT'] || 
                      command.attributes?.['context'] ||
                      command['context'];

    const option = command.attributes?.['OPTION'] || 
                   command.attributes?.['option'] ||
                   command['option'];

    log.debug('[ShowOptionHandler] Showing option:', option, 'Context:', contextId);

    if (!option) {
      console.warn('[ShowOptionHandler] No OPTION specified');
      return;
    }

    // Find the menu option element
    const optionElement = this.findOptionElement(option);
    
    if (!optionElement) {
      console.warn('[ShowOptionHandler] Option element not found:', option);
      return;
    }

    // Show the option
    this.showOption(optionElement);

    log.debug('[ShowOptionHandler] Option shown:', option);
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
   * Show the option element
   */
  private showOption(element: HTMLElement): void {
    log.debug('[ShowOptionHandler] Showing element:', element);

    // Remove hidden class if present
    element.classList.remove('hidden', 'hide', 'invisible');

    // Set display to visible
    element.style.display = '';
    element.style.visibility = 'visible';

    // Remove hidden attribute
    element.removeAttribute('hidden');

    // Enable the element
    element.removeAttribute('disabled');
    element.classList.remove('disabled');

    // Add visible/shown class
    element.classList.add('visible', 'shown');

    // Update parent menu/toolbar if collapsed
    const parent = element.closest('.menu-section, .menu-group, .option-group');
    if (parent instanceof HTMLElement) {
      parent.classList.remove('collapsed');
      parent.style.display = '';
    }

    // Trigger animation if needed
    element.classList.add('show-animation');
    setTimeout(() => {
      element.classList.remove('show-animation');
    }, 300);
  }
}
