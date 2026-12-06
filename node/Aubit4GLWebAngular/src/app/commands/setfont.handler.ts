import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * SETFONT Command Handler
 * 
 * Set font for UI elements.
 * Limited in web - fonts typically managed via CSS.
 * 
 * Command Format:
 * {
 *   type: 'SETFONT',
 *   element: string,        // Element type
 *   font: string,           // Font name
 *   size: number,           // Font size
 *   style: string           // Font style (normal, italic, bold, etc)
 * }
 * 
 * ExtJS Reference: Commands/SetFont.js (~20 lines)
 * Note: Web version limited - fonts managed via CSS
 */
export class SetFontHandler implements CommandHandler {

  private socketService?: SocketService;
  private fontScheme: any = {};

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[SetFontHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const element = command.attributes?.['element'] || command.attributes?.['ELEMENT'];
    const font = command.attributes?.['font'] || command.attributes?.['FONT'];
    const size = command.attributes?.['size'] || command.attributes?.['SIZE'];
    const style = command.attributes?.['style'] || command.attributes?.['STYLE'];

    log.debug('[SetFontHandler] SETFONT command received:', {
      element,
      font,
      size,
      style
    });

    if (element && font) {
      this.fontScheme[element] = {
        font,
        size,
        style
      };

      // Apply font to UI elements
      this.applyFont(element, font, size, style);

      log.debug('[SetFontHandler] Font set:', element);
    }
  }

  private applyFont(element: string, font: string, size: any, style: string): void {
    // Map element types to CSS selectors
    const selectors: any = {
      'label': '.fgl-label',
      'field': '.fgl-field',
      'button': '.fgl-button',
      'text': '.fgl-text',
      'title': '.fgl-title',
      'body': '.fgl-body'
    };

    const selector = selectors[element.toLowerCase()];
    if (!selector) {
      console.warn('[SetFontHandler] Unknown font element:', element);
      return;
    }

    // Get or create style element
    let styleEl = document.getElementById('fgl-font-style');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'fgl-font-style';
      document.head.appendChild(styleEl);
    }

    // Build font CSS
    let fontCss = `font-family: "${font}", sans-serif`;
    if (size) {
      fontCss += `; font-size: ${size}px`;
    }
    if (style) {
      const styles = style.split(',').map((s: string) => s.trim());
      if (styles.includes('bold')) {
        fontCss += '; font-weight: bold';
      }
      if (styles.includes('italic')) {
        fontCss += '; font-style: italic';
      }
      if (styles.includes('underline')) {
        fontCss += '; text-decoration: underline';
      }
    }

    // Add style rule
    const rule = `${selector} { ${fontCss} !important; }`;
    if (styleEl.textContent) {
      styleEl.textContent += '\n' + rule;
    } else {
      styleEl.textContent = rule;
    }

    log.debug('[SetFontHandler] Font rule applied');
  }

  getFontScheme(): any {
    return this.fontScheme;
  }
}
