import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { log } from '../shared/utils/log';

/**
 * INPUTVARIABLES Command Handler
 */
export class InputVariablesHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        log.debug('[InputVariablesHandler] Input variables received:', command.attributes);
        // TODO: Process input variables
    }
}
