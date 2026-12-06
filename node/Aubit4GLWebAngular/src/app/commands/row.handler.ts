import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';

/**
 * ROW Command Handler
 */
export class RowHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        // console.log('[RowHandler] Row data received'); 
        // Verbose log, maybe suppress?
        // TODO: Handle row data for DisplayArray
    }
}
