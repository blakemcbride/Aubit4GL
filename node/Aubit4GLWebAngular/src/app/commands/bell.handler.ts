import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * BELL Command Handler
 * 
 * Sound a bell/beep to alert user.
 * Uses Web Audio API if available, falls back to visual indicator.
 * 
 * Command Format:
 * {
 *   type: 'BELL'
 * }
 * 
 * ExtJS Reference: Commands/Bell.js (~15 lines)
 */
export class BellHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[BellHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[BellHandler] BELL command received');

    // Try Web Audio API first
    try {
      const audioContext = new (window as any).AudioContext || (window as any).webkitAudioContext();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = 800; // Hz
      oscillator.type = 'sine';

      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);

      log.debug('[BellHandler] Bell sound played');
    } catch (e) {
      console.warn('[BellHandler] Web Audio API not available, trying fallback');
      this.playFallbackBell();
    }
  }

  private playFallbackBell(): void {
    // Fallback: visual indication
    const bellDiv = document.createElement('div');
    bellDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ff9800;
      color: white;
      padding: 12px 20px;
      border-radius: 4px;
      font-weight: bold;
      z-index: 9999;
      animation: fadeOut 1s forwards;
    `;
    bellDiv.textContent = '🔔 BELL';

    // Add animation keyframes if not already present
    if (!document.getElementById('bell-animation')) {
      const style = document.createElement('style');
      style.id = 'bell-animation';
      style.textContent = `
        @keyframes fadeOut {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(bellDiv);

    // Remove after animation
    setTimeout(() => {
      document.body.removeChild(bellDiv);
    }, 1000);

    log.debug('[BellHandler] Fallback bell (visual) displayed');
  }
}
