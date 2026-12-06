import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';

/**
 * EXECUTE Command Handler
 * Direct port from ExtJS: node/Aubit4GLWeb/app/Commands/Execute.js
 * 
 * Logs EXECUTE command (exact match of ExtJS behavior)
 */
export class ExecuteHandler implements CommandHandler {
  init(injector: Injector): void {}

  async handle(app: Application, command: Command): Promise<void> {
    console.log('EXECUTE command received:', { data: command.attributes?.['data'] });
  }
}
