import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * NEXTOPTION Command Handler
 *
 * Real payload: { type:"NEXTOPTION", CONTEXT:1, OPTION:"Update-cust" }
 * Moves the menu's current highlight to the named option, mirroring the TUI
 * ring menu where the highlighted option is chosen with Enter.
 *
 * NEXTOPTION normally arrives in the same envelope as — but BEFORE — the
 * WAITFOREVENT that re-shows the menu, so the menu items may not be set yet.
 * We record it as a pending highlight that setWindowMenu applies when the menu
 * appears (and apply immediately if a menu is already showing).
 */
export class NextOptionHandler implements CommandHandler {
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[NextOptionHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const option = cmd.OPTION ?? cmd.option ??
      command.attributes?.['OPTION'] ?? command.attributes?.['option'];
    if (!option) return;

    log.debug('[NextOptionHandler] highlight option:', option);

    // record for the menu re-show (the common case)
    app._pendingMenuHighlight = option;

    // apply immediately if a menu is currently visible
    this.applicationService?.setMenuHighlight(app, option);
  }
}
