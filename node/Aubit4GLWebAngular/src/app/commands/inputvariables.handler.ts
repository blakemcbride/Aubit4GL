import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';

/**
 * INPUTVARIABLES Command Handler
 */
export class InputVariablesHandler implements CommandHandler {
    async handle(app: Application, command: Command): Promise<void> {
        console.log('[InputVariablesHandler] Input variables received:', command.attributes);
        // TODO: Process input variables
    }
}
