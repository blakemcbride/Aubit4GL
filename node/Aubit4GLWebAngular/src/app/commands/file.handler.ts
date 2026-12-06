import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { log } from '../shared/utils/log';

/**
 * FILE Command Handler
 * Direct port from ExtJS: node/Aubit4GLWeb/app/Commands/File.js
 * 
 * Logs FILE command (exact match of ExtJS behavior)
 */
export class FileHandler implements CommandHandler {
  init(injector: Injector): void {}

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('FILE command received:', {
      name: command.attributes?.['name'],
      clientname: command.attributes?.['clientname'],
      data: command.attributes?.['data'] ? `${command.attributes['data'].length} bytes` : 'no data'
    });
  }
}
