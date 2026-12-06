import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command, TriggeredPacket } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * NEXTFIELD Command Handler
 * 
 * Move focus to next field in the current form.
 * Used to navigate between form fields programmatically.
 * 
 * Source: node/Aubit4GLWeb/app/Commands/NextField.js (~35 lines)
 * 
 * Command structure from server:
 * <NEXTFIELD CONTEXT="1" FIELD="fieldname|CURRENT" />
 * 
 * Responsibilities:
 * - Find the specified field or current field
 * - Move focus to that field
 * - Handle CURRENT keyword (restore last focused field)
 * - Send field navigation events if needed
 */
export class NextFieldHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[NextFieldHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[NextFieldHandler] Handling NEXTFIELD command:', command);

    const contextId = command.attributes?.['CONTEXT'] || 
                      command.attributes?.['context'] ||
                      command['context'];

    const fieldName = command.attributes?.['FIELD'] || 
                      command.attributes?.['field'] ||
                      command['field'] ||
                      'CURRENT';

    log.debug('[NextFieldHandler] Moving to field:', fieldName, 'Context:', contextId);

    // Get context
    const context = app.contexts.get(`C${contextId}`);
    if (!context) {
      console.warn('[NextFieldHandler] Context not found:', contextId);
      return;
    }

    let targetField = fieldName;

    // Handle CURRENT keyword - move to last focused field
    if (fieldName === 'CURRENT' || fieldName === 'current') {
      targetField = app.lastFocusField || context.fields[0];
      log.debug('[NextFieldHandler] Using CURRENT field:', targetField);
    }

    // Find the field element by name
    const fieldElement = this.findFieldByName(targetField);

    if (!fieldElement) {
      console.warn('[NextFieldHandler] Field not found:', targetField);
      return;
    }

    // Move focus to the field
    log.debug('[NextFieldHandler] Moving focus to field:', targetField);
    this.focusField(fieldElement);

    // Update app state
    app.lastFocusField = targetField;

    // Update context's current field index
    const fieldIndex = context.fields.indexOf(targetField);
    if (fieldIndex >= 0) {
      context.currentFieldIndex = fieldIndex;
    }

    // Send triggered event if socket available
    if (this.socketService) {
      try {
        const packet: TriggeredPacket = {
          ENVELOPEID: '0',
          ID: 'RETURN',
          INFIELD: targetField,
          LASTKEY: '',
          SVS: [{
            FN: 'NEXTFIELD',
            FT: '0',
            T: '0',
            Value: targetField
          }]
        };

        this.socketService.sendTriggered(packet);
      } catch (e) {
        console.error('[NextFieldHandler] Failed to send TRIGGERED packet:', e);
      }
    }
  }

  /**
   * Find form field by name
   */
  private findFieldByName(fieldName: string): HTMLElement | null {
    if (!fieldName) {
      return null;
    }

    // Try to find by name attribute
    let element = document.querySelector(`[name="${fieldName}"]`) as HTMLElement;
    if (element) {
      return element;
    }

    // Try to find by id
    const idElement = document.getElementById(fieldName);
    if (idElement) {
      return idElement;
    }

    // Try to find by data-field attribute
    element = document.querySelector(`[data-field="${fieldName}"]`) as HTMLElement;
    if (element) {
      return element;
    }

    // Try to find by data-name attribute
    element = document.querySelector(`[data-name="${fieldName}"]`) as HTMLElement;
    if (element) {
      return element;
    }

    // Try to find in form fields by looking for label then input
    const labels = document.querySelectorAll('label');
    for (let i = 0; i < labels.length; i++) {
      const label = labels[i];
      if (label.textContent?.trim() === fieldName || 
          label.textContent?.includes(fieldName)) {
        // Try to find associated input
        const inputId = label.getAttribute('for');
        if (inputId) {
          const labelElement = document.getElementById(inputId);
          if (labelElement) {
            return labelElement;
          }
        }

        // Try next sibling
        let next = label.nextElementSibling;
        while (next) {
          if (next instanceof HTMLInputElement || 
              next instanceof HTMLTextAreaElement ||
              next instanceof HTMLSelectElement) {
            return next as HTMLElement;
          }
          next = next.nextElementSibling;
        }
      }
    }

    return null;
  }

  /**
   * Focus a field element and handle various input types
   */
  private focusField(element: HTMLElement): void {
    // Ensure element is visible
    element.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Set focus
    if (element instanceof HTMLInputElement) {
      element.focus();
      // Select text for text inputs
      if (element.type === 'text' || element.type === 'password') {
        element.select();
      }
    } else if (element instanceof HTMLTextAreaElement) {
      element.focus();
      element.select();
    } else if (element instanceof HTMLSelectElement) {
      element.focus();
    } else {
      // Try to find an input within the element
      const input = element.querySelector('input, textarea, select') as HTMLElement;
      if (input) {
        this.focusField(input);
      } else {
        element.focus();
      }
    }

    // Add visual indication
    element.classList.add('focused');
    
    // Highlight the field
    const originalClass = element.className;
    element.classList.add('field-focused');
  }
}
