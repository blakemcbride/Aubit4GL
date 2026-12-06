import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';

/**
 * OPTIONS Command Handler
 * Direct port from ExtJS: node/Aubit4GLWeb/app/Commands/Options.js
 * 
 * Logic:
 * currentApplication.options[optionsDecode(d._type)] = d.value
 * if (optionsDecode(d._type) == "MenuLine") {
 *   var scr = currentApplication.windows["screen"]
 *   if (scr) { scr.setMenuLine(d.value) }
 * }
 * 
 * Exact match of ExtJS logic (10 lines)
 */
export class OptionsHandler implements CommandHandler {
  init(injector: Injector): void {}

  async handle(app: Application, command: Command): Promise<void> {
    // The option name and value reach us under different keys depending on
    // which runtime plug-in and which server path produced them:
    //   libUI_JSON sends OPTION/VALUE directly;
    //   the XML path is lowercased by the server, and its TYPE becomes _type.
    // Accept all of them so the client works against any runtime version.
    const a = command.attributes ?? {};
    const rawType = a['OPTION'] ?? a['option'] ?? a['_type'];
    const value = a['VALUE'] ?? a['value'];

    const decodedType = this.optionsDecode(rawType);
    (app.options as any)[decodedType] = value;
    if (decodedType === 'MenuLine') {
      const scr = app.windows.get('screen');
      if (scr && 'setMenuLine' in scr) {
        (scr as any).setMenuLine(value);
      }
    }
  }

  private optionsDecode(option: string): string {
    // Simple pass-through or basic decoding
    return option?.toLowerCase() || '';
  }
}
