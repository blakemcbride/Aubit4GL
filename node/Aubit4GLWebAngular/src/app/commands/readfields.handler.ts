import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command, ScreenValue } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * READFIELDS Command Handler
 * 
 * Reads current values from all form fields.
 * Builds a Screen Value Set (SVS) with all field values.
 * Sends values back in a TRIGGERED packet to the server.
 * 
 * Command Format:
 * {
 *   type: 'READFIELDS',
 *   fieldlist: ['field1', 'field2']  // Optional: specific fields to read
 * }
 * 
 * TRIGGERED response packet format:
 * {
 *   ENVELOPEID: <from original ENVELOPE.ID>,
 *   INFIELD: 'current_field_name',
 *   LASTKEY: '2016',  // Key code that triggered
 *   FIELDINDEX: 0,     // For array inputs
 *   SVS: [
 *     { NAME: 'field1', VALUE: 'value1' },
 *     { NAME: 'field2', VALUE: 'value2' }
 *   ]
 * }
 * 
 * Screen Value Set (SVS):
 * - Contains all field name/value pairs from the current form
 * - Values are always strings (server handles type conversion)
 * - Empty strings for unset fields
 * - Order matches field definition order
 * 
 * Behavior:
 * - Reads values from input elements in DOM
 * - Falls back to field object values if DOM not available
 * - Builds complete value set for transmission
 * - Handles array fields with proper indexing
 * - Extracts which field had focus (INFIELD)
 * 
 * ExtJS Reference: Commands/ReadFields.js
 */
export class ReadfieldsHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ReadfieldsHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const fieldList = command.attributes?.['fieldlist'] || command.attributes?.['FIELDLIST'];

    log.debug('[ReadfieldsHandler] Reading field values');

    // Get current form
    if (!app.currentWindow || !app.forms) {
      console.warn('[ReadfieldsHandler] No current window or forms');
      return;
    }

    const windowState = app.windows?.get(app.currentWindow);
    if (!windowState?.formName) {
      console.warn('[ReadfieldsHandler] No form associated with current window');
      return;
    }

    const formDef = app.forms.get(windowState.formName);
    if (!formDef || !formDef.fields) {
      console.warn('[ReadfieldsHandler] Form definition not found');
      return;
    }

    // Build Screen Value Set
    const svs = this.buildScreenValueSet(formDef.fields, fieldList);

    // Get the field that currently has focus
    const inField = this.getCurrentFocusedField(app);

    log.debug('[ReadfieldsHandler] Screen Value Set:', {
      fieldCount: svs.length,
      focusedField: inField
    });

    // Build TRIGGERED packet and send to server
    this.sendTriggeredPacket(app, svs, inField, command);
  }

  /**
   * Build Screen Value Set from form fields
   * Extracts all field names and values from the form
   */
  private buildScreenValueSet(fields: any[], fieldList?: string[]): ScreenValue[] {
    const svs: ScreenValue[] = [];

    // If specific fieldlist provided, only read those fields
    const fieldsToRead = fieldList && fieldList.length > 0 
      ? fields.filter(f => fieldList.includes(f.name) || fieldList.includes(f.colName))
      : fields;

    for (const field of fieldsToRead) {
      const value = this.readFieldValue(field);
      svs.push({
        FN: field.name || field.colName,
        FT: '0',
        T: '0',
        Value: value
      });
    }

    return svs;
  }

  /**
   * Read the current value of a single field
   * Checks DOM first, then field object
   */
  private readFieldValue(field: any): string {
    // Try to read from DOM input element
    const inputEl = document.querySelector(
      `[name="${field.name}"], [data-field-name="${field.name}"]`
    ) as HTMLInputElement;

    if (inputEl) {
      return inputEl.value || '';
    }

    // Try to read from textarea
    const textareaEl = document.querySelector(
      `textarea[name="${field.name}"], textarea[data-field-name="${field.name}"]`
    ) as HTMLTextAreaElement;

    if (textareaEl) {
      return textareaEl.value || '';
    }

    // Try to read from select
    const selectEl = document.querySelector(
      `select[name="${field.name}"], select[data-field-name="${field.name}"]`
    ) as HTMLSelectElement;

    if (selectEl) {
      return selectEl.value || '';
    }

    // Fall back to field object value
    if (field.value !== undefined) {
      return String(field.value);
    }

    return '';
  }

  /**
   * Get the field that currently has focus
   */
  private getCurrentFocusedField(app: Application): string {
    // Check if there's a focused element in the current window
    const activeElement = document.activeElement as HTMLElement;
    
    if (activeElement) {
      // Check for name attribute
      const name = (activeElement as HTMLInputElement).name || 
                   activeElement.getAttribute('data-field-name');
      if (name) {
        return name;
      }
    }

    // Fall back to last known focused field
    return app.lastFocusField || '';
  }

  /**
   * Send TRIGGERED packet to server with current field values
   * This is the main response mechanism for INPUT/MENU/etc commands
   */
  private sendTriggeredPacket(
    app: Application,
    svs: ScreenValue[],
    inField: string,
    command: Command
  ): void {
    if (!this.socketService) {
      console.warn('[ReadfieldsHandler] SocketService not available');
      return;
    }

    // Get envelope ID (should be stored in app context)
    const envelopeId = String((app as any).lastEnvelopeId ?? '0');

    // Get field index if this is an array operation
    const fieldIndex = command.attributes?.['FIELDINDEX'] || 
                       command.attributes?.['fieldindex'] || 0;

    // Get the last key that triggered this
    const lastKey = (app as any).lastKey || '2016'; // 2016 = ACCEPT key

    const triggeredPacket = {
      ENVELOPEID: envelopeId,
      ID: lastKey,
      INFIELD: inField,
      LASTKEY: lastKey,
      FIELDINDEX: fieldIndex,
      SVS: svs
    };

    log.debug('[ReadfieldsHandler] Sending TRIGGERED packet:', triggeredPacket);

    // Send via socket
    try {
      if ('emit' in this.socketService) {
        (this.socketService as any).emit('TRIGGERED', triggeredPacket);
      } else if ('send' in this.socketService) {
        (this.socketService as any).send('TRIGGERED', triggeredPacket);
      } else {
        console.warn('[ReadfieldsHandler] SocketService method not available');
      }
    } catch (e) {
      console.error('[ReadfieldsHandler] Error sending TRIGGERED packet:', e);
    }
  }
}
