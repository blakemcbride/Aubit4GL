
/**
 * CommandUtils
 * 
 * Shared utilities for handling 4GL commands.
 * Provides consistent attribute access (case-insensitive) and type conversion.
 */
export class CommandUtils {

    /**
     * Get an attribute value from a command object, checking multiple case variations.
     * Priority: exact match > uppercase > lowercase > direct property match
     */
    static getAttr(command: any, name: string, defaultValue: string = ''): string {
        if (!command) return defaultValue;

        // Check attributes object if present
        if (command.attributes) {
            if (command.attributes[name] !== undefined) return String(command.attributes[name]);
            if (command.attributes[name.toUpperCase()] !== undefined) return String(command.attributes[name.toUpperCase()]);
            if (command.attributes[name.toLowerCase()] !== undefined) return String(command.attributes[name.toLowerCase()]);
        }

        // Check command object directly (for properties spread onto command)
        if (command[name] !== undefined) return String(command[name]);
        if (command[name.toUpperCase()] !== undefined) return String(command[name.toUpperCase()]);
        if (command[name.toLowerCase()] !== undefined) return String(command[name.toLowerCase()]);

        return defaultValue;
    }

    /**
     * Get a boolean attribute value.
     * Handles '1', 'true', 'yes', 'on' as true.
     */
    static getBool(command: any, name: string, defaultValue: boolean = false): boolean {
        const val = this.getAttr(command, name, '').toLowerCase();
        if (val === '') return defaultValue;
        return val === '1' || val === 'true' || val === 'yes' || val === 'on';
    }

    /**
     * Get an integer attribute value.
     */
    static getInt(command: any, name: string, defaultValue: number = 0): number {
        const val = this.getAttr(command, name, '');
        if (val === '') return defaultValue;
        const num = parseInt(val, 10);
        return isNaN(num) ? defaultValue : num;
    }
}
