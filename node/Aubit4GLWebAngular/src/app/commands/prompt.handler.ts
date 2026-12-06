import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * PROMPT Command Handler
 *
 * Lifecycle:
 *  1. handle() — registers context under 'C'+CONTEXT. No dialog shown, no trigger sent.
 *  2. WAITFOREVENT calls ContextActivate() — dialog shown only then.
 *  3. OK   → { ENVELOPEID, ID:'ACCEPT',    SVS:[{FN:'',FT:'-1',T:'0',Value:text}] }
 *     Cancel → { ENVELOPEID, ID:'INTERRUPT', SVS:[{FN:'',FT:'-1',T:'0',Value:''}]  }
 *
 * Reference: ExtJS Commands/Prompt.js
 * Real command: {"type":"PROMPT","CONTEXT":0,"TEXT":"Enter something","CHARMODE":0,"HELPNO":0,"DTYPE_HINT":1310720,"Events":[null]}
 */
export class PromptHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[PromptHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;

    const contextId = String(cmd.CONTEXT ?? cmd.context ?? '');
    const envelopeId = String(cmd._envelopeID ?? '0');
    // TEXT is the prompt label shown to the user
    const text: string = cmd.TEXT ?? cmd.text ?? cmd.message ?? '';

    if (!contextId) {
      console.error('[PromptHandler] Missing CONTEXT. Command keys:', Object.keys(cmd));
      return;
    }

    log.debug('[PromptHandler] Registering context C' + contextId + ' (will show dialog on ContextActivate)');

    const socketService = this.socketService;

    let overlayEl: HTMLElement | null = null;

    const context = {
      type: 'PROMPT',
      contextId,
      envelopeId,
      active: false,

      ContextActivate(_d?: any): void {
        log.debug('[PromptHandler] ContextActivate', contextId);
        context.active = true;
        overlayEl = context._createDialog(text);
      },

      ContextDeactivate(): void {
        log.debug('[PromptHandler] ContextDeactivate', contextId);
        context.active = false;
        if (overlayEl && overlayEl.parentNode) {
          overlayEl.parentNode.removeChild(overlayEl);
          overlayEl = null;
        }
      },

      ContextFree(): void {
        context.ContextDeactivate();
        if (!app.contexts) return;
        app.contexts.delete('C' + contextId);
      },

      _sendAccept(value: string): void {
        if (!socketService) {
          console.warn('[PromptHandler] SocketService unavailable');
          return;
        }
        context.ContextDeactivate();
        socketService.sendTriggered({
          ENVELOPEID: envelopeId,
          ID: 'ACCEPT',
          SVS: [{ FN: '', FT: '-1', T: '0', Value: value }]
        });
        context.ContextFree();
      },

      _sendInterrupt(): void {
        if (!socketService) {
          console.warn('[PromptHandler] SocketService unavailable');
          return;
        }
        context.ContextDeactivate();
        socketService.sendTriggered({
          ENVELOPEID: envelopeId,
          ID: 'INTERRUPT',
          SVS: [{ FN: '', FT: '-1', T: '0', Value: '' }]
        });
        context.ContextFree();
      },

      _createDialog(promptText: string): HTMLElement {
        // Material-quality overlay using CSS classes defined in styles.scss
        const overlay = document.createElement('div');
        overlay.className = 'prompt-overlay';

        const box = document.createElement('div');
        box.className = 'prompt-dialog';

        // Title
        const titleEl = document.createElement('div');
        titleEl.className = 'prompt-dialog-title';
        titleEl.textContent = 'Input Required';
        box.appendChild(titleEl);

        // Prompt text — kept in a named element so tests can find it
        const msgEl = document.createElement('div');
        msgEl.className = 'prompt-dialog-text';
        msgEl.textContent = promptText;
        box.appendChild(msgEl);

        // Input
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'prompt-dialog-input';
        box.appendChild(input);

        // Action buttons
        const btnContainer = document.createElement('div');
        btnContainer.className = 'prompt-dialog-actions';

        const cancelBtn = document.createElement('button');
        cancelBtn.textContent = 'Cancel';
        cancelBtn.className = 'prompt-btn prompt-btn-cancel';
        cancelBtn.onclick = () => context._sendInterrupt();

        const okBtn = document.createElement('button');
        okBtn.textContent = 'OK';
        okBtn.className = 'prompt-btn prompt-btn-ok';
        okBtn.onclick = () => context._sendAccept(input.value);

        btnContainer.appendChild(cancelBtn);
        btnContainer.appendChild(okBtn);
        box.appendChild(btnContainer);
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        input.focus();
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { context._sendAccept(input.value); }
          if (e.key === 'Escape') { context._sendInterrupt(); }
        });

        return overlay;
      }
    };

    if (!app.contexts) app.contexts = new Map();
    app.contexts.set('C' + contextId, context as any);
    log.debug('[PromptHandler] Context registered: C' + contextId);
  }
}
