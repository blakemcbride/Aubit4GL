import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * DRAWBOX Command Handler
 * 
 * Draws a box (border) on the screen at specified coordinates.
 * Used to create UI section dividers and visual groupings.
 * 
 * Command structure from server:
 * <DRAWBOX arg1="42" arg2="3" arg3="32" arg4="3" arg5="0" arg6="0" />
 * 
 * Parameters:
 * - arg1: Starting column (x)
 * - arg2: Starting row (y)
 * - arg3: Width (columns)
 * - arg4: Height (rows)
 * - arg5: Style (0=simple, 1=double, 2=shadow)
 * - arg6: Attribute/Color (background color value)
 * 
 * Coordinate system: 4GL character positions
 * 
 * In the web implementation:
 * - Draw as CSS border or SVG element
 * - Position based on character grid (col * 10px, row * 24-36px)
 * - Styles map to CSS border styles
 */
export class DrawboxHandler implements CommandHandler {
  private socketService?: SocketService;
  private xMultiplier = 10;      // pixels per column
  private yMultiplier = 24;      // pixels per row (adjustable per theme)

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[DrawboxHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    // Extract parameters - handle both attribute and arg naming patterns
    const col = this.getArgValue(command, ['arg1', 'startcol', 'column']);
    const row = this.getArgValue(command, ['arg2', 'startrow', 'row']);
    const width = this.getArgValue(command, ['arg3', 'width']);
    const height = this.getArgValue(command, ['arg4', 'height']);
    const style = this.getArgValue(command, ['arg5', 'style'], 0);
    const color = this.getArgValue(command, ['arg6', 'color', 'attribute'], 0);

    log.debug('[DrawboxHandler] Drawing box:', {
      col, row, width, height, style, color
    });

    if (col === null || row === null || width === null || height === null) {
      console.warn('[DrawboxHandler] Missing required box parameters');
      return;
    }

    // Convert character positions to pixel positions
    const pixelX = col * this.xMultiplier;
    const pixelY = row * this.yMultiplier;
    const pixelWidth = width * this.xMultiplier;
    const pixelHeight = height * this.yMultiplier;

    // Get current window to draw in
    const windows = Array.from(app.windows.values());
    if (windows.length === 0) {
      console.warn('[DrawboxHandler] No windows available to draw in');
      return;
    }

    // Create box drawing element
    // In a full implementation, this would:
    // 1. Create an SVG or div element
    // 2. Position it at pixelX, pixelY
    // 3. Size it to pixelWidth x pixelHeight
    // 4. Apply border style based on style parameter
    // 5. Add to window's DOM

    // Style mapping:
    // 0 = Single line box
    // 1 = Double line box
    // 2 = Shadow box

    const borderStyle = style !== null ? this.getBoxStyle(style) : 'solid';
    const borderColor = color !== null ? this.getBoxColor(color) : '#000000';

    log.debug('[DrawboxHandler] Box style:', borderStyle, 'color:', borderColor);
    log.debug('[DrawboxHandler] Box dimensions (px):', {
      x: pixelX, y: pixelY, w: pixelWidth, h: pixelHeight
    });

    // Note: In the web version, drawing boxes is typically handled by the form
    // rendering system or by explicit SVG/Canvas rendering. This handler
    // currently logs the drawing request but doesn't render it.
    // Full implementation would require access to the rendering engine.
  }

  /**
   * Get argument value from command attributes or direct properties
   */
  private getArgValue(
    command: Command,
    possibleNames: string[],
    defaultValue: number | null = null
  ): number | null {
    for (const name of possibleNames) {
      const value = command.attributes?.[name] ||
                    command.attributes?.[name.toUpperCase()] ||
                    (command as any)[name] ||
                    (command as any)[name.toUpperCase()];
      
      if (value !== undefined && value !== null && value !== '') {
        const num = parseInt(String(value), 10);
        if (!isNaN(num)) {
          return num;
        }
      }
    }
    return defaultValue;
  }

  /**
   * Map style code to border CSS style
   */
  private getBoxStyle(styleCode: number): string {
    switch (styleCode) {
      case 0: return 'solid';      // Single line
      case 1: return 'double';     // Double line
      case 2: return 'outset';     // Shadow/3D effect
      default: return 'solid';
    }
  }

  /**
   * Map color code to CSS color
   */
  private getBoxColor(colorCode: number): string {
    // Standard 4GL color palette
    const colorMap: Record<number, string> = {
      0: '#000000',  // Black
      1: '#0000FF',  // Blue
      2: '#00FF00',  // Green
      3: '#00FFFF',  // Cyan
      4: '#FF0000',  // Red
      5: '#FF00FF',  // Magenta
      6: '#FFFF00',  // Yellow
      7: '#FFFFFF',  // White
    };
    
    return colorMap[colorCode] || '#000000';
  }
}
