import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { log } from '../shared/utils/log';

/**
 * FORMLOOP Command Handler
 *
 * Manages the form loop lifecycle (INPUT/CONSTRUCT loop).
 * Does NOT send any trigger packets — form loops are server-driven;
 * the 4GL program re-issues INPUT/WAITFOREVENT for each iteration.
 *
 * Source: ExtJS FormLoop.js (no trigger sends in reference implementation)
 */
export class FormLoopHandler implements CommandHandler {
  init(_injector: Injector): void {}

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const mode = (cmd.MODE ?? cmd.mode ?? 'start').toLowerCase();
    const contextId = String(cmd.CONTEXT ?? cmd.context ?? '');

    log.debug('[FormLoopHandler] mode:', mode, 'context:', contextId);

    switch (mode) {
      case 'start':
        this.startFormLoop(app, contextId);
        break;
      case 'continue':
        this.continueFormLoop(app, contextId);
        break;
      case 'end':
        this.endFormLoop(app, contextId);
        break;
      default:
        console.warn('[FormLoopHandler] Unknown mode:', mode);
    }
  }

  private startFormLoop(app: Application, contextId: string): void {
    log.debug('[FormLoopHandler] start, context:', contextId);
    // No trigger — server will send WAITFOREVENT when ready for input
    let context = contextId ? app.contexts?.get('C' + contextId) : undefined;
    if (!context) {
      const newCtx: any = {
        type: 'INPUT',
        fields: [],
        currentFieldIndex: 0,
        isActive: false,
        options: { wrap: true, interrupt: true, help: false, accept: false }
      };
      if (contextId) {
        if (!app.contexts) app.contexts = new Map();
        app.contexts.set('C' + contextId, newCtx);
      }
      context = newCtx;
    }
    (context as any).loopMode = true;
    (context as any).loopCount = 0;
  }

  private continueFormLoop(app: Application, contextId: string): void {
    log.debug('[FormLoopHandler] continue, context:', contextId);
    const context = contextId ? app.contexts?.get('C' + contextId) : undefined;
    if (context) {
      (context as any).loopCount = ((context as any).loopCount || 0) + 1;
    }
    // Clear field values for next iteration via DOM (best-effort)
    const formFields = document.querySelectorAll('.form-field input, .form-field textarea, .form-field select');
    formFields.forEach((field) => {
      if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
        field.value = '';
      } else if (field instanceof HTMLSelectElement) {
        field.value = '';
      }
    });
    // No trigger — server re-issues INPUT + WAITFOREVENT
  }

  private endFormLoop(app: Application, contextId: string): void {
    log.debug('[FormLoopHandler] end, context:', contextId);
    if (!contextId) return;
    const context = app.contexts?.get('C' + contextId);
    if (context) {
      (context as any).loopMode = false;
    }
    // No trigger
  }
}
