import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * RESETSTATE Command Handler
 * 
 * Resets the application state to initial/default values.
 * Clears forms, windows, field values, and contexts.
 * 
 * Command Format:
 * {
 *   type: 'RESETSTATE',
 *   siotype: 'STARTUP'
 * }
 * 
 * ExtJS Reference: Commands/ResetState.js (~20 lines)
 */
export class ResetStateHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ResetStateHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const siotype = command.attributes?.['siotype'] || command.attributes?.['SIOTYPE'] || '';

    log.debug('[ResetStateHandler] Resetting application state:', { siotype });

    // Clear all contexts
    if (app.contexts) {
      Array.from(app.contexts.entries()).forEach(([key, context]) => {
        this.cleanupContext(context);
      });
      app.contexts.clear();
    }

    // Clear forms (but keep window frames)
    if (app.forms) {
      app.forms.clear();
    }

    // Clear stdout buffer
    if (app.stdoutBuffer) {
      app.stdoutBuffer.length = 0;
    }

    // Clear any overlays/modals
    this.clearOverlays();

    // Clear all form content while keeping window structure
    const windowElements = document.querySelectorAll('[data-window-type="form"]');
    Array.from(windowElements).forEach(windowEl => {
      const contentArea = windowEl.querySelector('[data-window-content]');
      if (contentArea) {
        contentArea.innerHTML = '';
      }
    });

    log.debug('[ResetStateHandler] Application state reset complete');
  }

  private cleanupContext(context: any): void {
    if (!context) return;

    // Remove event listeners
    if (context.tableElement) {
      context.tableElement.remove();
    }

    if (context.ContextDeactivate) {
      try {
        context.ContextDeactivate();
      } catch (e) {
        console.warn('[ResetStateHandler] Error deactivating context:', e);
      }
    }

    if (context.ContextFree) {
      try {
        context.ContextFree();
      } catch (e) {
        console.warn('[ResetStateHandler] Error freeing context:', e);
      }
    }
  }

  private clearOverlays(): void {
    const overlays = document.querySelectorAll('.modal-overlay, .dialog-overlay, .modal-backdrop');
    Array.from(overlays).forEach(overlay => overlay.remove());
  }
}
