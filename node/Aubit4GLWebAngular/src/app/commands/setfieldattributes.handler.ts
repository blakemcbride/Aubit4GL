import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * SETFIELD_ATTRIBUTES Command Handler
 * 
 * Set attributes on form field (hidden, required, readonly, etc).
 * Applies presentation and behavior attributes to fields.
 * 
 * Command Format:
 * {
 *   type: 'SETFIELD_ATTRIBUTES',
 *   field: string,          // Field name
 *   attributes: object      // Attributes to set (hidden, readonly, required, etc)
 * }
 * 
 * ExtJS Reference: Commands/SetFieldAttributes.js (~30 lines)
 */
export class SetFieldAttributesHandler implements CommandHandler {

  private socketService?: SocketService;
  private fieldAttributes: any = {};

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[SetFieldAttributesHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const field = command.attributes?.['field'] || command.attributes?.['FIELD'];
    const attrs = command.attributes?.['attributes'] || command.attributes?.['ATTRIBUTES'] || {};

    log.debug('[SetFieldAttributesHandler] SETFIELD_ATTRIBUTES command received:', {
      field,
      attributes: attrs
    });

    if (field) {
      // Store field attributes
      if (!this.fieldAttributes[field]) {
        this.fieldAttributes[field] = {};
      }
      Object.assign(this.fieldAttributes[field], attrs);

      // Apply attributes to field DOM element
      this.applyFieldAttributes(field, attrs, app);

      log.debug('[SetFieldAttributesHandler] Field attributes set for:', field);
    }
  }

  private applyFieldAttributes(fieldName: string, attributes: any, app: Application): void {
    // Find field element in current window
    const fieldElements = document.querySelectorAll(`[data-field-name="${fieldName}"], [name="${fieldName}"]`);

    fieldElements.forEach((fieldEl: Element) => {
      // Apply each attribute
      if (attributes.hidden) {
        (fieldEl as HTMLElement).style.display = 'none';
      } else {
        (fieldEl as HTMLElement).style.display = '';
      }

      if (attributes.readonly) {
        (fieldEl as HTMLInputElement).readOnly = true;
      } else {
        (fieldEl as HTMLInputElement).readOnly = false;
      }

      if (attributes.required) {
        (fieldEl as HTMLInputElement).required = true;
      } else {
        (fieldEl as HTMLInputElement).required = false;
      }

      if (attributes.disabled) {
        (fieldEl as HTMLInputElement).disabled = true;
      } else {
        (fieldEl as HTMLInputElement).disabled = false;
      }

      // Apply class if specified
      if (attributes.class) {
        fieldEl.className = attributes.class;
      }

      // Apply styles if specified
      if (attributes.style) {
        Object.assign((fieldEl as HTMLElement).style, attributes.style);
      }

      // Apply placeholder if specified
      if (attributes.placeholder) {
        (fieldEl as HTMLInputElement).placeholder = attributes.placeholder;
      }

      // Apply value if specified
      if (attributes.value !== undefined) {
        if (fieldEl instanceof HTMLInputElement) {
          fieldEl.value = attributes.value;
        } else if (fieldEl instanceof HTMLSelectElement) {
          fieldEl.value = attributes.value;
        } else if (fieldEl instanceof HTMLTextAreaElement) {
          fieldEl.value = attributes.value;
        }
      }

      log.debug('[SetFieldAttributesHandler] Attributes applied to field element:', fieldName);
    });

    if (fieldElements.length === 0) {
      console.warn('[SetFieldAttributesHandler] Field not found:', fieldName);
    }
  }

  getFieldAttributes(fieldName: string): any {
    return this.fieldAttributes[fieldName] || {};
  }

  getAllFieldAttributes(): any {
    return this.fieldAttributes;
  }
}
