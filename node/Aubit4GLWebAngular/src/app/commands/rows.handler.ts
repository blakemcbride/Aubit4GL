import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { log } from '../shared/utils/log';

/**
 * ROWS Command Handler
 */
export class RowsHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        log.debug('[RowsHandler] Rows metadata received:', command.attributes);
        // TODO: Handle rows metadata
    }
}
