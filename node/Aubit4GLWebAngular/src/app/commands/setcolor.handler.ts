import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * SETCOLOR Command Handler
 * 
 * Set color scheme for UI elements.
 * Limited in web - uses CSS classes instead of direct color manipulation.
 * 
 * Command Format:
 * {
 *   type: 'SETCOLOR',
 *   element: string,        // Element type (foreground, background, etc)
 *   color: string           // Color value
 * }
 * 
 * ExtJS Reference: Commands/SetColor.js (~25 lines)
 * Note: Web version limited - colors typically managed via CSS
 */
export class SetColorHandler implements CommandHandler {

  private socketService?: SocketService;
  private colorScheme: any = {};

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[SetColorHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const element = command.attributes?.['element'] || command.attributes?.['ELEMENT'];
    const color = command.attributes?.['color'] || command.attributes?.['COLOR'];

    log.debug('[SetColorHandler] SETCOLOR command received:', {
      element,
      color
    });

    if (element && color) {
      this.colorScheme[element] = color;

      // Apply color to UI elements
      this.applyColor(element, color);

      log.debug('[SetColorHandler] Color set:', element, '=', color);
    }
  }

  private applyColor(element: string, color: string): void {
    // Map element types to CSS selectors
    const selectors: any = {
      'foreground': '.fgl-text, .fgl-content',
      'background': '.fgl-background',
      'field': '.fgl-field',
      'highlight': '.fgl-highlight',
      'error': '.fgl-error',
      'warning': '.fgl-warning',
      'success': '.fgl-success'
    };

    const selector = selectors[element.toLowerCase()];
    if (!selector) {
      console.warn('[SetColorHandler] Unknown color element:', element);
      return;
    }

    // Get or create style element
    let styleEl = document.getElementById('fgl-color-style');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'fgl-color-style';
      document.head.appendChild(styleEl);
    }

    // Determine if it's a foreground or background color
    const isForeground = element.toLowerCase().includes('foreground') || element.toLowerCase().includes('text');
    const colorProp = isForeground ? 'color' : 'background-color';

    // Add or update style rule
    const rule = `${selector} { ${colorProp}: ${color} !important; }`;
    if (styleEl.textContent) {
      styleEl.textContent += '\n' + rule;
    } else {
      styleEl.textContent = rule;
    }

    log.debug('[SetColorHandler] Color rule applied');
  }

  getColorScheme(): any {
    return this.colorScheme;
  }
}
