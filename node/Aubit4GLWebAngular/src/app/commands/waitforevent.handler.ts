import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * WAITFOREVENT Command Handler
 * 
 * Properties are directly on command object (lowercase):
 *   { type: 'WAITFOREVENT', context: '1' }
 */
export class WaitforeventHandler implements CommandHandler {
  private socketService!: SocketService;

  init(injector: Injector): void {
    this.socketService = injector.get(SocketService);
  }

  async handle(app: Application, command: Command): Promise<void> {
    // Properties directly on command (from server). Check both CONTEXT (uppercase) and context (lowercase).
    const cmd = command as any;
    const contextId = cmd.CONTEXT ?? cmd.context;

    log.debug('[WaitforeventHandler] WAITFOREVENT Context:', contextId);

    // A WAITFOREVENT with NO CONTEXT key is the JSON driver's frontcall-return
    // request (uilib_do_frontcall emits {"type":"WAITFOREVENT"} and blocks until
    // it receives a TRIGGERED with ID:"FRONTCALLRETURN" and EXPECT SVS values).
    // The legacy XML path used CONTEXT="FRONTCALL" for the same thing.
    if (contextId === undefined || contextId === null || contextId === 'FRONTCALL') {
      const appAny = app as any;
      const envelopeId = String(cmd._envelopeID ?? '0');
      if (appAny._frontcallResult !== undefined) {
        const result: any[] = appAny._frontcallResult;
        appAny._frontcallResult = undefined;
        log.debug('[WaitforeventHandler] FRONTCALL return:', result);
        this.socketService.sendTriggered({
          ENVELOPEID: envelopeId,
          ID: 'FRONTCALLRETURN',
          SVS: result.map(v => ({ FN: '', FT: '0', T: '0', Value: String(v) }))
        } as any);
      } else {
        // frontcall still executing (async dialog) — it will send on completion
        log.debug('[WaitforeventHandler] FRONTCALL result pending');
        appAny._frontcallAwaiting = envelopeId;
      }
      return;
    }

    if (contextId === 'GETKEY') {
      log.debug('[WaitforeventHandler] GETKEY - ready for key input');
      return;
    }

    const contextKey = `C${contextId}`;
    const context = app.contexts ? app.contexts.get(contextKey) : null;

    if (!context) {
      console.error(`[WaitforeventHandler] No context found: ${contextKey}`);
      if (app.contexts) {
        log.debug('[WaitforeventHandler] Available:', Array.from(app.contexts.keys()));
      }
      return;
    }

    log.debug(`[WaitforeventHandler] Activating ${contextKey} (Type: ${(context as any).type})`);

    // Call ContextActivate if it exists — pass the WAITFOREVENT command:
    // INPUT ARRAY contexts read Rows (driver-pushed row data) and the fresh
    // envelope ID from it.
    if (typeof (context as any).ContextActivate === 'function') {
      (context as any).ContextActivate(cmd);
    } else {
      (context as any).isActive = true;
    }
  }
}
