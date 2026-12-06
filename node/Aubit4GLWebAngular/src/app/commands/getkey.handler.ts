import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * GETKEY Command Handler
 *
 * Waits for a single key press (no field input).
 * Creates modal overlay to capture key and sends numeric code to server.
 *
 * Source: node/Aubit4GLWeb/app/Commands/GetKey.js (105 lines)
 *
 * Key codes:
 * - Function keys: F1-F12 (1001-1012)
 * - Arrow keys: UP, DOWN, LEFT, RIGHT (2002-2005)
 * - ESCAPE (2011), ENTER (2016), TAB (2017)
 * - ASCII codes for letter/number keys
 */

export class GetkeyHandler implements CommandHandler {
  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[GetkeyHandler] SocketService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const envelopeId = String((command as any)._envelopeID ?? '0');
    log.debug('[GetkeyHandler] Waiting for key press');
    this.createKeyCapture(app, envelopeId);
  }

  private createKeyCapture(app: Application, envelopeId: string): void {
    const overlay = document.createElement('div');
    overlay.id = 'getkey-overlay';
    overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.7); z-index: 9999;
      display: flex; align-items: center; justify-content: center;
    `;

    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.style.cssText = `
      background: #fff; border: 2px solid #333; border-radius: 8px;
      padding: 30px; text-align: center; min-width: 300px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.3);
    `;
    dialog.innerHTML = '<p style="font-size:18px; margin-bottom:20px;">Press any key...</p>';

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = 'padding: 10px 20px; font-size: 14px; cursor: pointer;';
    cancelBtn.addEventListener('click', () => this.closeKeyCapture(app, envelopeId, 2011));

    dialog.appendChild(cancelBtn);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    const handleKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const keyCode = this.mapKeyToCode(e);
      this.closeKeyCapture(app, envelopeId, keyCode);
    };

    document.addEventListener('keydown', handleKey, true);
    (dialog as any)._cleanup = () => document.removeEventListener('keydown', handleKey, true);
  }

  private mapKeyToCode(event: KeyboardEvent): number {
    const key = event.key?.toUpperCase() || '';
    const code = event.code?.toUpperCase() || '';

    // Function keys (F1-F12)
    if (code.startsWith('F') && code.length === 2) {
      const n = parseInt(code.substring(1));
      if (n >= 1 && n <= 12) return 1000 + n;
    }

    // Arrow keys
    if (code === 'ARROWUP') return 2002;
    if (code === 'ARROWDOWN') return 2004;
    if (code === 'ARROWLEFT') return 2003;
    if (code === 'ARROWRIGHT') return 2005;

    // Control keys
    if (key === 'ESCAPE') return 2011;
    if (key === 'ENTER') return 2016;
    if (key === 'TAB') return 2017;

    // ASCII for regular keys
    if (event.keyCode >= 32 && event.keyCode <= 126) {
      return event.keyCode;
    }

    return event.keyCode || 0;
  }

  private closeKeyCapture(app: Application, envelopeId: string, keyCode: number): void {
    const overlay = document.getElementById('getkey-overlay');
    if (overlay) {
      const dialog = overlay.querySelector('div');
      if (dialog && (dialog as any)._cleanup) {
        (dialog as any)._cleanup();
      }
      overlay.remove();
    }

    if (this.socketService) {
      this.socketService.sendTriggered({
        ENVELOPEID: envelopeId,
        ID: String(keyCode),
        LASTKEY: String(keyCode),
        INFIELD: '',
        SVS: []
      });
    }
  }
}

