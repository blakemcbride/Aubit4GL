import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { log } from '../shared/utils/log';

/**
 * CLEARTODEFAULTS Command Handler
 */
export class CleartodefaultsHandler implements CommandHandler {
    init(injector: Injector): void { }

    async handle(app: Application, command: Command): Promise<void> {
        log.debug('[CleartodefaultsHandler] Executing (delegating to CLEARFORM logic)');
        // Logic similar to CLEARFORM with defaults=true
        // Could try to invoke ClearformHandler if instantiated, or just duplicate logic

        // For now, simple implementation
        const currentWindowName = app.currentWindow;
        if (!currentWindowName) return;
        const win = app.windows.get(currentWindowName);
        if (!win || !win.formName) return;
        const form = app.forms.get(win.formName);
        if (!form) return;

        form.fields.forEach(f => {
            f.value = f.attributes?.default || '';
        });
    }
}
