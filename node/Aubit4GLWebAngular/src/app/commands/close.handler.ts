import { Command, Application } from '../shared/models';
import { CommandHandler } from '../core/command-dispatcher.service';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';

/**
 * CLOSE Command Handler
 * 
 * Handles program termination.
 * 
 * Command structure from server:
 * <CLOSE />
 * 
 * This signals that the 4GL program has exited.
 */
export class CloseHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[CloseHandler] SocketService not available via injector:', e);
    }
  }
  
  async handle(app: Application, command: Command): Promise<void> {
    console.log('[CloseHandler] Handling CLOSE command - program terminating');
    
    // Close all windows for this application
    for (const windowName of Array.from(app.windows.keys())) {
      app.windows.delete(windowName);
    }
    
    // Clear forms
    app.forms.clear();
    
    // Clear contexts
    app.contexts.clear();
    
    // In a complete implementation, you would:
    // 1. Show a "Program terminated" message
    // 2. Remove the application from the application service
    // 3. If this is the last application, redirect to login or show home screen
    
    console.log('[CloseHandler] Application cleanup complete');
  }
}
