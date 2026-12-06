import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { attrToStyle } from '../shared/utils/attr.utils';

/**
 * DISPLAYAT Command Handler  (DISPLAY "text" AT row,col)
 *
 * Real payload (verified live, fgldemo):
 *   {"type":"DISPLAYAT","X":25,"Y":8,"ATTRIBUTE":-1,"CLRLINE":1,"Data":"Current print option:"}
 * CLRLINE=1 (the TUI's clr_end_of_line) also erases the rest of the row.
 * X is the COLUMN and Y the ROW (both 1-based); `DISPLAY ... AT 8,25` arrives as
 * X:25,Y:8. ATTRIBUTE is the Aubit numeric attribute (-1 = none), see attr.utils.ts.
 *
 * The text is kept as window state (WindowState.displayAt) and rendered by
 * WindowComponent on the window's character grid, overwriting what was under it.
 */
export class DisplayatHandler implements CommandHandler {
  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.appService = injector.get(ApplicationService as any) as ApplicationService;
    } catch (e) {
      console.warn('[DisplayatHandler] ApplicationService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const a = command.attributes || {};
    const col = parseInt(String(a['X'] ?? '1'), 10);
    const row = parseInt(String(a['Y'] ?? '1'), 10);
    const text = String(a['Data'] ?? a['data'] ?? '');
    const windowName = app.currentWindow || '_screen';
    const clrLine = String(a['CLRLINE'] ?? '0') !== '0';
    this.appService?.displayAtText(app, windowName, row, col, text, attrToStyle(a['ATTRIBUTE']), clrLine);
  }
}
