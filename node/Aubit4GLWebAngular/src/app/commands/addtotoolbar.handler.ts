import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * ADDTOTOOLBAR Command Handler
 * 
 * Dynamically add a button to the toolbar.
 * Allows programs to add custom toolbar buttons at runtime.
 * 
 * Source: node/Aubit4GLWeb/app/Commands/AddToToolbar.js (~30 lines)
 * 
 * Command structure from server:
 * <ADDTOTOOLBAR TAG="action_name" BUTTON="button_text" IMAGE="icon.png" 
 *               TOOLTIP="Help text" KEYVAL="F5" ALWAYSSHOW="1" />
 * 
 * Responsibilities:
 * - Create button element with appropriate styling
 * - Add to toolbar
 * - Set up click handler to send action
 * - Handle keyboard shortcut if provided
 * - Show icon if provided
 */
export class AddToToolbarHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[AddToToolbarHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[AddToToolbarHandler] Handling ADDTOTOOLBAR command:', command);

    const tag = command.attributes?.['TAG'] || 
                command.attributes?.['tag'] ||
                command['tag'];

    const button = command.attributes?.['BUTTON'] || 
                   command.attributes?.['button'] ||
                   command['button'];

    const image = command.attributes?.['IMAGE'] || 
                  command.attributes?.['image'] ||
                  command['image'];

    const tooltip = command.attributes?.['TOOLTIP'] || 
                    command.attributes?.['tooltip'] ||
                    command['tooltip'];

    const keyval = command.attributes?.['KEYVAL'] || 
                   command.attributes?.['keyval'] ||
                   command['keyval'];

    const alwaysshow = command.attributes?.['ALWAYSSHOW'] || 
                       command.attributes?.['alwaysshow'] ||
                       command['alwaysshow'];

    log.debug('[AddToToolbarHandler] Adding toolbar button:', {
      tag, button, image, tooltip, keyval, alwaysshow
    });

    // Find or create toolbar
    let toolbar = document.querySelector('.toolbar, .tool-bar, .app-toolbar');
    if (!toolbar) {
      // Create toolbar if it doesn't exist
      toolbar = document.createElement('div');
      toolbar.classList.add('toolbar');
      const appContainer = document.querySelector('.app-container, body');
      if (appContainer) {
        appContainer.insertBefore(toolbar, appContainer.firstChild);
      }
    }

    // Create button element
    const buttonEl = document.createElement('button');
    buttonEl.id = tag || `toolbar-btn-${Date.now()}`;
    buttonEl.setAttribute('data-action', tag || '');
    buttonEl.classList.add('toolbar-button');
    buttonEl.textContent = button || tag || '';

    // Add tooltip if provided
    if (tooltip) {
      buttonEl.setAttribute('title', tooltip);
    }

    // Add image if provided
    if (image) {
      const img = document.createElement('img');
      img.src = image;
      img.alt = button || tag || '';
      img.classList.add('toolbar-icon');
      buttonEl.insertBefore(img, buttonEl.firstChild);
    }

    // Set button visibility
    if (alwaysshow === '1' || alwaysshow === true) {
      buttonEl.classList.add('always-show');
    }

    // Add click handler
    buttonEl.addEventListener('click', () => {
      log.debug('[AddToToolbarHandler] Toolbar button clicked:', tag);
      
      if (this.socketService) {
        try {
          const packet = {
            ENVELOPEID: '0',
            ID: 'RETURN',
            INFIELD: '',
            LASTKEY: 'RETURN',
            SVS: [{
              FN: tag || 'TOOLBARACTION',
              FT: '0',
              T: '0',
              Value: tag || ''
            }]
          };
          
          this.socketService.sendTriggered(packet);
        } catch (e) {
          console.error('[AddToToolbarHandler] Failed to send toolbar action:', e);
        }
      }
    });

    // Add keyboard shortcut if provided
    if (keyval) {
      document.addEventListener('keydown', (e) => {
        if (this.matchesKeyval(e, keyval)) {
          log.debug('[AddToToolbarHandler] Keyboard shortcut triggered:', keyval);
          buttonEl.click();
        }
      });
    }

    // Add button to toolbar
    toolbar.appendChild(buttonEl);
    log.debug('[AddToToolbarHandler] Toolbar button added:', tag);
  }

  /**
   * Check if keyboard event matches the key value string (e.g., 'F5', 'Ctrl+S')
   */
  private matchesKeyval(event: KeyboardEvent, keyval: string): boolean {
    const parts = keyval.split('+').map(p => p.trim().toUpperCase());
    
    // Check modifiers
    const ctrlRequired = parts.includes('CTRL') || parts.includes('CONTROL');
    const shiftRequired = parts.includes('SHIFT');
    const altRequired = parts.includes('ALT');

    if (event.ctrlKey !== ctrlRequired) {
      return false;
    }
    if (event.shiftKey !== shiftRequired) {
      return false;
    }
    if (event.altKey !== altRequired) {
      return false;
    }

    // Check key
    const key = parts[parts.length - 1];
    const eventKey = event.key.toUpperCase();
    const eventCode = event.code.toUpperCase();

    return eventKey === key || eventCode === key;
  }
}
