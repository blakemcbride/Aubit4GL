import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';

/**
 * SLEEP Command Handler
 * Direct port from ExtJS: node/Aubit4GLWeb/app/Commands/Sleep.js
 * 
 * Pauses program execution for specified milliseconds.
 * Exact match: setTimeout(() => {}, d.pause * 1000)
 */
export class SleepHandler implements CommandHandler {
  init(injector: Injector): void {
    // No dependencies needed
  }

  async handle(app: Application, command: Command): Promise<void> {
    const pauseMs = (parseInt(command.attributes?.['pause'] || '0') * 1000);
    console.log('SLEEP command received:', { pause: pauseMs / 1000 });
    
    return new Promise((resolve) => {
      setTimeout(() => {
        console.log('Sleep completed');
        resolve();
      }, pauseMs);
    });
  }
}
