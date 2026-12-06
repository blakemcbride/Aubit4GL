import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { log } from '../shared/utils/log';

/**
 * FIELDDELIMITERS Command Handler
 * 
 * Sets display delimiters for fields. On web, usually ignored as fields have borders.
 */
export class FielddelimitersHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        // No-op for web interface
        log.debug('[FielddelimitersHandler] Ignored (web interface)');
    }
}
