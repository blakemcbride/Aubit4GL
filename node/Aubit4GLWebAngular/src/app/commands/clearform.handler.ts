import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { log } from '../shared/utils/log';

/**
 * CLEARFORM Command Handler
 * 
 * Clears fields in the current form.
 */
export class ClearformHandler implements CommandHandler {
    init(injector: Injector): void {
    }

    async handle(app: Application, command: Command): Promise<void> {
        const toDefaults = command.attributes?.['todefaults'] === 'true' || command.attributes?.['defaults'] === 'true';

        const currentWindowName = app.currentWindow;
        if (!currentWindowName) return;

        const win = app.windows.get(currentWindowName);
        if (!win || !win.formName) {
            console.warn('[ClearformHandler] No form associated with current window');
            return;
        }

        const form = app.forms.get(win.formName);
        if (!form) return;

        log.debug(`[ClearformHandler] Clearing form ${form.name} (defaults: ${toDefaults})`);

        form.fields.forEach(f => {
            // Reset value
            f.value = toDefaults && f.attributes?.default ? f.attributes.default : '';
        });

        // In a reactive setup, changing form.fields[i].value should propagate if subscribed.
        // Since we don't have full binding yet, this just updates state.
    }
}
