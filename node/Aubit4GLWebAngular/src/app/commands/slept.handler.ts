import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';

/**
 * SLEPT Command Handler
 * Direct port from ExtJS: node/Aubit4GLWeb/app/Commands/Slept.js
 * 
 * Indicates that the application has finished sleeping and is now awake.
 * Exact match: currentApplication.windows['screen'].setLoading(false)
 */
export class SleptHandler implements CommandHandler {
  init(injector: Injector): void {
    // No dependencies needed
  }

  async handle(app: Application, command: Command): Promise<void> {
    try {
      // In ExtJS: currentApplication.windows['screen'].setLoading(false)
      // Equivalent in Angular: Clear loading state on the screen window
      const screenWindow = app.windows.get('screen');
      if (screenWindow) {
        (screenWindow as any).loading = false;
      }
    } catch (err) {
      // they might have closed the screen window..
    }
  }
}
