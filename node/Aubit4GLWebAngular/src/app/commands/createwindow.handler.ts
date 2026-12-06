import { inheritedLineOptions } from '../shared/utils/line-options';
import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * CREATEWINDOW Command Handler
 * 
 * Alias of OPENWINDOW. Creates a window via ApplicationService.
 * No DOM manipulation.
 */
export class CreatewindowHandler implements CommandHandler {
    private applicationService?: ApplicationService;

    init(injector: Injector): void {
        try {
            this.applicationService = injector.get(ApplicationService);
        } catch (e) {
            console.warn('[CreatewindowHandler] ApplicationService not available');
        }
    }

    async handle(app: Application, command: Command): Promise<void> {
        const windowName = this.getAttr(command, 'WINDOW') || this.getAttr(command, 'window') || `window_${Date.now()}`;
        const x = parseInt(this.getAttr(command, 'X') || this.getAttr(command, 'x') || '0');
        const y = parseInt(this.getAttr(command, 'Y') || this.getAttr(command, 'y') || '0');
        const rows = parseInt(this.getAttr(command, 'ROWS') || this.getAttr(command, 'rows') || '24');
        const columns = parseInt(this.getAttr(command, 'COLUMNS') || this.getAttr(command, 'columns') || '80');
        const border = this.getAttr(command, 'BORDER') === '1' || this.getAttr(command, 'border') === '1';

        log.debug('[CreatewindowHandler] Creating window:', { windowName, x, y, rows, columns, border });

        if (!app.windows) app.windows = new Map();

        const windowState = {
            name: windowName,
            x, y,
            width: columns,
            height: rows,
            visible: true,
            border: border,
            formLine: app.options?.formLine || 3,
            lineOptions: inheritedLineOptions(app),
            menuLine: app.options?.menuLine || 1,
        };

        app.currentWindow = windowName;

        if (this.applicationService) {
            this.applicationService.setWindow(app, windowName, windowState);
        } else {
            app.windows.set(windowName, windowState);
            if (!app.windowStack.includes(windowName)) {
                app.windowStack.push(windowName);
            }
        }
    }

    private getAttr(command: Command, name: string): string {
        const cmd = command as any;
        return cmd[name] || cmd[name.toLowerCase()] || cmd.attributes?.[name] || cmd.attributes?.[name.toLowerCase()] || '';
    }
}
