import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';

/**
 * DISPLAY Command Handler
 * Direct port from ExtJS: node/Aubit4GLWeb/app/Commands/Display.js
 * 
 * Displays text output to stdout.
 * Exact match: if (currentApplication.stdOut) { currentApplication.stdOut.append(d.data); }
 */
export class DisplayHandler implements CommandHandler {
  init(injector: Injector): void {
    // No dependencies needed
  }

  async handle(app: Application, command: Command): Promise<void> {
    // JSON driver emits "Data" (dispatcher shim exposes original + UPPERCASE keys)
    const data = command.attributes?.['Data'] ?? command.attributes?.['DATA'] ?? command.attributes?.['data'] ?? '';
    if (app.stdoutBuffer) {
      app.stdoutBuffer.push({
        type: 'stdout',
        content: data,
        timestamp: new Date()
      });
    }
  }
}
