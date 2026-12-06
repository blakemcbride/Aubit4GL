import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command, TriggeredPacket } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { CommandUtils } from '../shared/utils/command.utils';
import { log } from '../shared/utils/log';

/**
 * UICANCEL Command Handler
 * 
 * Cancel current input operation.
 * Used to abort ongoing user input (INPUT, MENU, etc.) and return to program.
 * 
 * Command structure from server:
 * <UICANCEL PARAM="cancel_type" />
 */
export class UICancelHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[UICancelHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[UICancelHandler] Handling UICANCEL command:', command);

    const param = CommandUtils.getAttr(command, 'PARAM');
    const context = CommandUtils.getAttr(command, 'CONTEXT');
    const envelopeId = String((command as any)._envelopeID ?? '0');

    log.debug('[UICancelHandler] Cancel param:', param, 'Context:', context);

    // Find active input context
    let activeContext = context ? app.contexts.get(`C${context}`) : null;

    if (!activeContext) {
      // Try to find any active context
      const contextValues = Array.from(app.contexts.values());
      for (const ctx of contextValues) {
        if (ctx.isActive) {
          activeContext = ctx;
          break;
        }
      }
    }

    if (!activeContext) {
      console.warn('[UICancelHandler] No active input context found');
      return;
    }

    // Cancel the input operation
    this.cancelInputOperation(app, activeContext, param, envelopeId);
  }

  /**
   * Cancel the current input operation
   */
  private cancelInputOperation(
    app: Application,
    context: any,
    cancelType: string,
    envelopeId: string
  ): void {
    log.debug('[UICancelHandler] Canceling input operation:', cancelType);

    // Mark context as inactive
    context.isActive = false;

    // Close any open input dialog or form
    this.closeInputDialogs();

    // Clear focus
    const focusedElement = document.activeElement as HTMLElement;
    if (focusedElement) {
      focusedElement.blur();
    }

    // Send TRIGGERED response with cancel signal
    if (this.socketService) {
      try {
        const packet: TriggeredPacket = {
          ENVELOPEID: envelopeId,
          ID: 'CANCEL',
          INFIELD: '',
          LASTKEY: 'CANCEL',
          SVS: [{
            FN: 'UICANCEL',
            FT: '0',
            T: '0',
            Value: cancelType || 'USER_CANCEL'
          }]
        };

        this.socketService.sendTriggered(packet);
      } catch (e) {
        console.error('[UICancelHandler] Failed to send TRIGGERED packet:', e);
      }
    }

    log.debug('[UICancelHandler] Input operation canceled');
  }

  /**
   * Close all open input dialogs and forms
   */
  private closeInputDialogs(): void {
    // Close visible input modals/dialogs
    const dialogs = document.querySelectorAll('.input-dialog, .form-dialog, .modal-dialog');
    dialogs.forEach((dialog) => {
      if (dialog instanceof HTMLElement) {
        // Trigger close animation
        dialog.classList.add('closing');

        setTimeout(() => {
          dialog.remove();
        }, 300);
      }
    });

    // Hide input forms
    const forms = document.querySelectorAll('.input-form, .form-window, .form-container');
    forms.forEach((form) => {
      if (form instanceof HTMLElement) {
        form.style.display = 'none';
      }
    });

    // Clear focus from form fields
    const activeInputs = document.querySelectorAll('input:focus, textarea:focus, select:focus');
    activeInputs.forEach((input) => {
      (input as HTMLElement).blur();
    });
  }
}
