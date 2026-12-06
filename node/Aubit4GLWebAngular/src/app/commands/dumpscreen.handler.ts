import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * DUMPSCREEN Command Handler
 * 
 * Dump screen to file or clipboard.
 * Web version uses browser APIs for screen capture if available.
 * 
 * Command Format:
 * {
 *   type: 'DUMPSCREEN'
 * }
 * 
 * ExtJS Reference: Commands/DumpScreen.js (~30 lines)
 * Note: Web implementation uses Screen Capture API when available
 */
export class DumpScreenHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[DumpScreenHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[DumpScreenHandler] DUMPSCREEN command received');

    // Modern approach using Screen Capture API
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: { mediaSource: 'screen' } as any
        });

        const video = document.createElement('video');
        video.srcObject = stream;
        video.play();

        // Wait for video to load
        await new Promise((resolve) => {
          video.addEventListener('loadedmetadata', () => {
            resolve(null);
          }, { once: true });
        });

        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0);

          // Convert to blob and copy to clipboard
          canvas.toBlob(blob => {
            if (blob) {
              navigator.clipboard.write([
                new ClipboardItem({ 'image/png': blob })
              ]).then(() => {
                log.debug('[DumpScreenHandler] Screen captured to clipboard');
              }).catch(err => {
                console.error('[DumpScreenHandler] Failed to copy to clipboard:', err);
              });
            }
          });
        }

        // Stop the stream
        stream.getTracks().forEach(track => track.stop());
      } else {
        console.warn('[DumpScreenHandler] Screen Capture API not available');
      }
    } catch (err) {
      console.error('[DumpScreenHandler] Screen capture failed:', err);
    }
  }
}
