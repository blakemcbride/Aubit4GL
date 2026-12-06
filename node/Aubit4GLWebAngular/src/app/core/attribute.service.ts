import { Injectable } from '@angular/core';

/**
 * Attribute Service
 * 
 * Decodes 4GL text attributes from numeric codes into styled CSS/HTML attributes.
 * 
 * 4GL uses 10-bit color encoding (from libui):
 * Bits 0-2:   Foreground color (0=BLACK, 1=RED, 2=GREEN, 3=YELLOW, 4=BLUE, 5=MAGENTA, 6=CYAN, 7=WHITE)
 * Bits 3-5:   Background color (same mapping, shifted by 3)
 * Bit 6:      Reverse (swap foreground/background)
 * Bit 7:      Blink
 * Bit 8:      Underline
 * Bit 9:      Bold
 * 
 * Source: lib/libui/ui_xml/uilib/uilib.h
 * 
 * Common attribute values:
 * 256 (0x0100):    REVERSE flag
 * 512 (0x0200):    BOLD flag
 * 1024 (0x0400):   UNDERLINE flag
 * 2048 (0x0800):   BLINK flag
 * 1280 (0x0500):   MAGENTA (5 << 8 | BOLD)
 */

export interface AttributeStyle {
  fgColor: string;        // Foreground color name (e.g., 'red', 'blue')
  bgColor: string;        // Background color name
  reverse: boolean;       // Inverted colors
  bold: boolean;          // Bold text
  underline: boolean;     // Underlined text
  blink: boolean;         // Blinking text
  css: string;            // Combined CSS string
  classes: string[];      // CSS class names
}

@Injectable({
  providedIn: 'root'
})
export class AttributeService {

  private readonly COLOR_NAMES = [
    'black',    // 0
    'red',      // 1
    'green',    // 2
    'yellow',   // 3
    'blue',     // 4
    'magenta',  // 5
    'cyan',     // 6
    'white'     // 7
  ];

  private readonly COLOR_HEX = {
    'black':    '#000000',
    'red':      '#ff0000',
    'green':    '#00aa00',
    'yellow':   '#ffff00',
    'blue':     '#0000ff',
    'magenta':  '#ff00ff',
    'cyan':     '#00ffff',
    'white':    '#ffffff'
  };

  // Bit flags
  private readonly BIT_FG_COLOR = 0x0007;        // Bits 0-2
  private readonly BIT_BG_COLOR = 0x0038;        // Bits 3-5
  private readonly BIT_REVERSE = 0x0040;         // Bit 6
  private readonly BIT_BLINK = 0x0080;           // Bit 7
  private readonly BIT_UNDERLINE = 0x0100;       // Bit 8
  private readonly BIT_BOLD = 0x0200;            // Bit 9

  constructor() { }

  /**
   * Decode numeric attribute value to style information
   * Handles both simple flags (e.g., 256 for REVERSE) and complex codes
   */
  decode(attrValue: number | string): AttributeStyle {
    let attr = 0;

    // Handle string input (from attributes like "REVERSE", "1024", etc.)
    if (typeof attrValue === 'string') {
      const trimmed = attrValue.trim();
      attr = parseInt(trimmed, 10) || this.nameToCode(trimmed);
    } else {
      attr = attrValue || 0;
    }

    return this.decodeInternal(attr);
  }

  /**
   * Decode and apply styles to an HTML element
   */
  applyToElement(element: HTMLElement, attrValue: number | string): void {
    const style = this.decode(attrValue);
    
    // Apply CSS classes
    style.classes.forEach(cls => element.classList.add(cls));
    
    // Apply inline styles
    if (style.css) {
      element.style.cssText = style.css;
    }
  }

  /**
   * Get CSS class name for attribute value
   * Useful for applying predefined CSS classes
   */
  getClassName(attrValue: number | string): string {
    const style = this.decode(attrValue);
    return style.classes.join(' ');
  }

  /**
   * Get inline CSS for attribute value
   */
  getCSS(attrValue: number | string): string {
    return this.decode(attrValue).css;
  }

  /**
   * Convert named attribute to numeric code
   * Examples: "REVERSE" -> 256, "BOLD" -> 512, "RED" -> 1, etc.
   */
  private nameToCode(name: string): number {
    const upper = name.toUpperCase().trim();

    // Flags
    if (upper === 'REVERSE') return this.BIT_REVERSE;
    if (upper === 'BOLD') return this.BIT_BOLD;
    if (upper === 'UNDERLINE') return this.BIT_UNDERLINE;
    if (upper === 'BLINK') return this.BIT_BLINK;

    // Foreground colors
    if (upper === 'BLACK') return 0;
    if (upper === 'RED') return 1;
    if (upper === 'GREEN') return 2;
    if (upper === 'YELLOW') return 3;
    if (upper === 'BLUE') return 4;
    if (upper === 'MAGENTA') return 5;
    if (upper === 'CYAN') return 6;
    if (upper === 'WHITE') return 7;

    return 0;
  }

  /**
   * Internal decode logic
   */
  private decodeInternal(attr: number): AttributeStyle {
    // Extract bit fields
    const fgColorIdx = attr & this.BIT_FG_COLOR;
    const bgColorIdx = (attr & this.BIT_BG_COLOR) >> 3;
    const reverse = !!(attr & this.BIT_REVERSE);
    const bold = !!(attr & this.BIT_BOLD);
    const underline = !!(attr & this.BIT_UNDERLINE);
    const blink = !!(attr & this.BIT_BLINK);

    // Get color names
    let fgColor = this.COLOR_NAMES[fgColorIdx] || 'black';
    let bgColor = this.COLOR_NAMES[bgColorIdx] || 'black';

    // Apply reverse: swap foreground and background
    if (reverse) {
      [fgColor, bgColor] = [bgColor, fgColor];
    }

    // Build CSS
    const cssRules: string[] = [];
    cssRules.push(`color: ${this.COLOR_HEX[fgColor as keyof typeof this.COLOR_HEX]}`);
    cssRules.push(`background-color: ${this.COLOR_HEX[bgColor as keyof typeof this.COLOR_HEX]}`);

    if (bold) {
      cssRules.push('font-weight: bold');
    }
    if (underline) {
      cssRules.push('text-decoration: underline');
    }
    if (blink) {
      // CSS animation for blink effect
      cssRules.push('animation: blink 0.7s infinite');
    }

    const css = cssRules.join('; ') + ';';

    // Build class names
    const classes: string[] = [
      `attr-fg-${fgColor}`,
      `attr-bg-${bgColor}`
    ];
    if (bold) classes.push('attr-bold');
    if (underline) classes.push('attr-underline');
    if (blink) classes.push('attr-blink');
    if (reverse) classes.push('attr-reverse');

    return {
      fgColor,
      bgColor,
      reverse,
      bold,
      underline,
      blink,
      css,
      classes
    };
  }
}
