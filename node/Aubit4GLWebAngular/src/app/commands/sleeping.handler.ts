import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';

/**
 * SLEEPING Command Handler
 * Direct port from ExtJS: node/Aubit4GLWeb/app/Commands/Sleeping.js
 * 
 * Indicates that the application is now sleeping/paused.
 * Exact match: currentApplication.windows["screen"].setLoading("Application is sleeping..")
 */
export class SleepingHandler implements CommandHandler {
  init(injector: Injector): void {
    // No dependencies needed
  }

  async handle(app: Application, command: Command): Promise<void> {
    try {
      app.windows.get('screen');
      // In ExtJS: currentApplication.windows["screen"].setLoading("Application is sleeping..")
      // Equivalent in Angular: Set loading state on the screen window
      const screenWindow = app.windows.get('screen');
      if (screenWindow) {
        (screenWindow as any).loading = 'Application is sleeping..';
      }
    } catch (err) {
      // they might have closed the screen window..
    }
  }
}
