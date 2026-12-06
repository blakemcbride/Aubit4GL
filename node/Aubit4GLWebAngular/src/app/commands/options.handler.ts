import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';

/**
 * OPTIONS Command Handler  (OPTIONS MESSAGE LINE n, COMMENT LINE n, FORM LINE n ...)
 *
 * Real payload: {"type":"OPTIONS","OPTION":"F","VALUE":3}. The option letter is
 * CASE-SENSITIVE (lib/libui/ui_curses/newpanels.c, set_option_value_for_current_window):
 *   C comment line   E error line   F form line   M menu line   m message line   P prompt line
 * Other letters (keys, wrap mode, attributes) are kept in app.options only.
 *
 * Line options apply to the current window and are remembered in app.options so that
 * windows opened afterwards inherit them.
 */
const NAMES: Record<string, string> = {
  C: 'commentLine', E: 'errorLine', F: 'formLine', M: 'menuLine', m: 'messageLine', P: 'promptLine',
};

export class OptionsHandler implements CommandHandler {
  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.appService = injector.get(ApplicationService as any) as ApplicationService;
    } catch (e) {
      console.warn('[OptionsHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    // OPTION/VALUE come directly from libUI_JSON; the legacy XML path lowercases and uses _type.
    const a = command.attributes ?? {};
    const letter = String(a['OPTION'] ?? a['option'] ?? a['_type'] ?? '');
    const raw = a['VALUE'] ?? a['value'];
    const value = parseInt(String(raw), 10);
    const name = NAMES[letter];
    if (!name || isNaN(value)) {
      (app.options as any)[letter] = raw;     // keys, wrap mode, ...: just remembered
      return;
    }
    (app.options as any)[name] = value;
    if (name === 'commentLine' || name === 'messageLine' || name === 'errorLine') {
      const key = name === 'commentLine' ? 'comment' : name === 'messageLine' ? 'message' : 'error';
      app._lineOptions = { ...app._lineOptions, [key]: value };
    }
    this.appService?.applyLineOption(app, app.currentWindow, name, value);
  }
}
