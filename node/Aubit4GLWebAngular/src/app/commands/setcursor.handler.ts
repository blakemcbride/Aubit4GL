import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { log } from '../shared/utils/log';

/**
 * SETCURSOR Command Handler
 *
 * Sets the cursor position in the current form/window.
 * Used for field-level cursor positioning (row, column).
 *
 * Source: node/Aubit4GLWeb/app/Commands/SetCursor.js (stub - 11 lines)
 * Simplified Angular version: ~40 lines
 */

export class SetcursorHandler implements CommandHandler {
  init(injector: Injector): void {
    // No services needed for stub
  }

  async handle(app: Application, command: Command): Promise<void> {
    const row = parseInt(this.getAttr(command, 'ROW') || '0');
    const column = parseInt(this.getAttr(command, 'COLUMN') || '0');

    log.debug('[SetcursorHandler] Setting cursor position:', { row, column });

    // Set cursor position in current window
    // This is a terminal/form position, typically row/column in a form
    (app as any).cursorRow = row;
    (app as any).cursorColumn = column;
  }

  private getAttr(command: Command, name: string): string {
    return command.attributes?.[name] || command.attributes?.[name.toLowerCase()] || '';
  }
}
