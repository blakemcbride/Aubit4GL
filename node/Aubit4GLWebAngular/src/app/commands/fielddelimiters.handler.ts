import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';

/**
 * FIELDDELIMITERS Command Handler
 * 
 * Sets display delimiters for fields. On web, usually ignored as fields have borders.
 */
export class FielddelimitersHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        // No-op for web interface
        console.log('[FielddelimitersHandler] Ignored (web interface)');
    }
}
