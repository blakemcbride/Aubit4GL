import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';

/**
 * SYNCFIELDS Command Handler
 */
export class SyncFieldsHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        console.log('[SyncFieldsHandler] Sync fields requested');
        // TODO: trigger field synchronization if needed
    }
}
