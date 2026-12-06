import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { AttributeService } from '../core/attribute.service';

/**
 * DisplayAtHandler
 * 
 * Handles DISPLAYAT command from 4GL program.
 * Displays text at a specific row/column position with optional text attributes.
 * 
 * Command Format:
 * {
 *   type: 'DISPLAYAT',
 *   data: 'Hello World',
 *   X: 10,              // Column (1-based)
 *   Y: 5,               // Row (1-based)
 *   ATTRIBUTE: 256      // Optional: REVERSE=256, BOLD=512, UNDERLINE=1024, BLINK=2048, etc.
 * }
 * 
 * Attribute values follow 4GL encoding (from lib/libui):
 * - Bits 0-2: Foreground color (0=BLACK, 1=RED, 2=GREEN, 3=YELLOW, 4=BLUE, 5=MAGENTA, 6=CYAN, 7=WHITE)
 * - Bits 3-5: Background color (same mapping)
 * - Bit 6: REVERSE (swap fg/bg)
 * - Bit 7: BLINK
 * - Bit 8: UNDERLINE
 * - Bit 9: BOLD
 * 
 * Used by: DISPLAY "text" AT row, col statements
 * 
 * ExtJS Reference: Commands/DisplayAt.js
 */
export class DisplayatHandler implements CommandHandler {

  private socketService?: SocketService;
  private attributeService?: AttributeService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
      this.attributeService = injector.get(AttributeService as any) as AttributeService;
    } catch (e) {
      console.warn('[DisplayatHandler] Services not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    // ExtJS uses X, Y (1-based) not row, column
    const x = parseInt(command.attributes?.['X'] || '1', 10) - 1; // Convert to 0-based
    const y = parseInt(command.attributes?.['Y'] || '1', 10) - 1;
    const data = command.attributes?.['data'] || '';
    const attribute = command.attributes?.['ATTRIBUTE'] || '0';
    const clrline = command.attributes?.['CLRLINE'] || '0';

    console.log(`[DisplayAtHandler] @(${x+1},${y+1}): "${data}"`);

    const windowName = app.currentWindow || '_screen';
    const windowEl = document.getElementById(`window-${windowName}`);
    if (!windowEl) {
      console.warn('[DisplayAtHandler] Window not found');
      return;
    }

    // Clear line if needed
    if (clrline !== '0') {
      const lineElements = windowEl.querySelectorAll(`[data-row="${y}"]`);
      lineElements.forEach(el => el.remove());
    }

    // Render each character at precise position (like ExtJS)
    for (let c = 0; c < data.length; c++) {
      const char = data.charAt(c);
      const textId = `char-${windowName}-${y}-${x + c}`;
      let charEl = document.getElementById(textId);
      
      if (!charEl) {
        charEl = document.createElement('div');
        charEl.id = textId;
        charEl.setAttribute('data-row', y.toString());
        charEl.setAttribute('data-col', (x + c).toString());
        windowEl.appendChild(charEl);
      }

      // Position exactly like ExtJS: left = x * xMultiplier, top = y * yMultiplier
      charEl.style.position = 'absolute';
      charEl.style.left = `${(x + c) * 10}px`; // xMultiplier = 10
      charEl.style.top = `${y * 36}px`; // yMultiplier = 36
      charEl.style.width = '10px';
      charEl.style.height = '36px';
      charEl.style.textAlign = 'center';
      charEl.textContent = char === ' ' ? '\u00A0' : char; // Non-breaking space

      // Apply attribute styling using AttributeService
      if (this.attributeService) {
        this.attributeService.applyToElement(charEl, attribute);
      } else {
        this.applyAttributeFallback(charEl, attribute);
      }
    }
  }

  /**
   * Fallback attribute application if service not available
   */
  private applyAttributeFallback(el: HTMLElement, attr: string): void {
    const attrNum = parseInt(attr);
    // Basic color mapping for common attributes
    if (attrNum === 1280 || attrNum === 0x0500) { // MAGENTA
      el.style.color = '#ff00ff';
    } else if (attrNum & 0x0100) { // REVERSE
      el.style.backgroundColor = '#0f0';
      el.style.color = '#000';
    }
    if (attrNum & 0x0200) { // BOLD
      el.style.fontWeight = 'bold';
    }
  }
}
