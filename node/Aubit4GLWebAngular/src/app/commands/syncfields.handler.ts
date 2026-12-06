import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { log } from '../shared/utils/log';

/**
 * SYNCFIELDS Command Handler
 */
export class SyncFieldsHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        log.debug('[SyncFieldsHandler] Sync fields requested');
        // TODO: trigger field synchronization if needed
    }
}
