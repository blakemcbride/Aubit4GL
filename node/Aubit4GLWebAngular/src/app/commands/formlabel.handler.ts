import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { log } from '../shared/utils/log';

/**
 * FORMLABEL Command Handler
 * 
 * Displays text at a specific position on the form.
 * Effectively a DISPLAY ... AT ... command.
 */
export class FormlabelHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        const text = command.attributes?.['TEXT'] || command.attributes?.['text'] || '';
        const row = parseInt(command.attributes?.['ROW'] || '0');
        const col = parseInt(command.attributes?.['COL'] || '0'); // COL or COLUMN? ExtJS says 'column' in log

        // In valid 4GL commands, attributes are usually uppercase

        log.debug(`[FormlabelHandler] Displaying '${text}' at ${row},${col}`);

        // Store in app.displayedText for rendering
        if (!app.displayedText) app.displayedText = [];

        app.displayedText.push({
            content: text,
            row,
            column: col,
            timestamp: new Date()
        });

        // TODO: Trigger UI update via service
    }
}
