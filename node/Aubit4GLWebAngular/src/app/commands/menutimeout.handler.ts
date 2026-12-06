import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';

/**
 * MENUTIMEOUT Command Handler
 */
export class MenutimeoutHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        console.log('[MenutimeoutHandler] Menu timeout configuration received:', command.attributes);
        // TODO: Implement menu timeout logic
    }
}
