import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * MOVEWINDOW Command Handler
 * 
 * Moves a window to a new position on the screen.
 * Coordinates can be absolute (screen coordinates) or relative (offset).
 * 
 * Command Format:
 * {
 *   type: 'MOVEWINDOW',
 *   window: 'windowname',
 *   x: 100,          // X coordinate (pixels or character columns)
 *   y: 50,           // Y coordinate (pixels or character rows)
 *   absolute: true   // true=absolute coords, false=relative offset
 * }
 * 
 * ExtJS Reference: Commands/MoveWindow.js (~20 lines)
 */
export class MovewindowHandler implements CommandHandler {

  private socketService?: SocketService;
  private xMultiplier = 10;  // Character width in pixels
  private yMultiplier = 36;  // Character height in pixels

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[MovewindowHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const windowName = command.attributes?.['window'] || command.attributes?.['WINDOW'];
    const x = parseInt(command.attributes?.['x'] || command.attributes?.['X'] || '0');
    const y = parseInt(command.attributes?.['y'] || command.attributes?.['Y'] || '0');
    const absolute = (command.attributes?.['absolute'] || command.attributes?.['ABSOLUTE'] || 'true').toString().toLowerCase() === 'true';

    log.debug('[MovewindowHandler] Moving window:', {
      window: windowName,
      position: { x, y },
      absolute: absolute
    });

    if (!windowName) {
      console.warn('[MovewindowHandler] No window name specified');
      return;
    }

    // Get the window element
    const windowElement = document.getElementById(`window-${windowName}`) as HTMLElement;
    if (!windowElement) {
      console.warn('[MovewindowHandler] Window element not found:', windowName);
      return;
    }

    // Convert character coordinates to pixels if needed
    let pixelX = x;
    let pixelY = y;
    
    // Check if coordinates are in character units (smaller values typically)
    if (x < 256 && y < 256) {
      pixelX = x * this.xMultiplier;
      pixelY = y * this.yMultiplier;
    }

    // Calculate final position
    let finalX = pixelX;
    let finalY = pixelY;

    if (!absolute) {
      // Relative movement - add to current position
      const currentX = parseInt(windowElement.style.left) || 0;
      const currentY = parseInt(windowElement.style.top) || 0;
      finalX = currentX + pixelX;
      finalY = currentY + pixelY;
    }

    // Ensure window stays within viewport bounds
    finalX = Math.max(0, finalX);
    finalY = Math.max(0, finalY);

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const windowWidth = windowElement.offsetWidth;
    const windowHeight = windowElement.offsetHeight;

    finalX = Math.min(finalX, viewportWidth - windowWidth);
    finalY = Math.min(finalY, viewportHeight - windowHeight);

    // Apply new position
    windowElement.style.left = finalX + 'px';
    windowElement.style.top = finalY + 'px';

    // Update window state
    const windowState = app.windows.get(windowName);
    if (windowState) {
      windowState.x = finalX;
      windowState.y = finalY;
    }

    log.debug('[MovewindowHandler] Window moved to:', { x: finalX, y: finalY });
  }
}
