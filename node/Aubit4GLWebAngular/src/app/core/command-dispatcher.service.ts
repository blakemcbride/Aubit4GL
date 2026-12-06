import { Injectable, Injector, Type } from '@angular/core';
import { Envelope, Command, Application } from '../shared/models';
import { ApplicationService } from './application.service';
import { log } from '../shared/utils/log';

/**
 * Base interface for command handlers
 */
export interface CommandHandler {
  handle(app: Application, command: Command): Promise<void> | void;
}

/**
 * CommandDispatcherService
 * 
 * Central dispatcher for ENVELOPE commands received from the server.
 * 
 * Responsibilities:
 * - Route commands to appropriate handlers
 * - Lazy load command handler modules (to reduce initial bundle size)
 * - Manage command execution order
 * - Handle command errors gracefully
 * 
 * Command handlers are lazy-loaded on first use to optimize bundle size.
 * Each command type (OPENFORM, INPUT, MENU, etc.) has its own handler module.
 */
@Injectable({
  providedIn: 'root'
})
export class CommandDispatcherService {
  // Map of command type → handler instance
  private handlers = new Map<string, CommandHandler>();

  // Map of command type → loading promise (to prevent duplicate loads)
  private loadingHandlers = new Map<string, Promise<void>>();

  // Statistics for debugging
  private stats = {
    commandsProcessed: 0,
    commandsErrored: 0,
    handlersCached: 0
  };

  constructor(
    private injector: Injector,
    private applicationService: ApplicationService
  ) {
    log.debug('[CommandDispatcher] Service initialized');
  }

  /**
   * Dispatch entire ENVELOPE to appropriate handlers
   * Commands are executed sequentially to maintain order
   * 
   * @param envelope ENVELOPE packet from server
   */
  async dispatchEnvelope(envelope: Envelope): Promise<void> {
    log.debug('[CommandDispatcher] Dispatching envelope:', {
      id: envelope.ID,
      execGuid: envelope.EXECUID,
      commandCount: envelope.commands.length
    });

    // Get or create application for this envelope
    let app = this.applicationService.getApplication(envelope.EXECUID);
    if (!app) {
      log.debug('[CommandDispatcher] Creating new application for:', envelope.EXECUID);
      app = this.applicationService.createApplication(envelope);
    }

    // Execute commands sequentially
    for (let i = 0; i < envelope.commands.length; i++) {
      const command = envelope.commands[i];

      // Attach envelope reference so handlers can send TRIGGERED packets
      // without needing the full envelope object passed separately.
      // envelope.ID is already a string (e.g. "3") — pass it through as-is.
      (command as any)._envelopeID = envelope.ID;

      try {
        log.debug(`[CommandDispatcher] Processing command ${i + 1}/${envelope.commands.length}:`, command.type);
        await this.dispatchCommand(app, command);
        this.stats.commandsProcessed++;
      } catch (error) {
        console.error(`[CommandDispatcher] Error processing command ${command.type}:`, error);
        this.stats.commandsErrored++;

        // Decide whether to continue or abort
        if (this.isFatalError(command.type, error)) {
          console.error('[CommandDispatcher] Fatal error, aborting envelope processing');
          throw error;
        } else {
          console.warn('[CommandDispatcher] Non-fatal error, continuing to next command');
        }
      }
    }

    log.debug('[CommandDispatcher] Envelope processing complete');
  }

  /**
   * Dispatch a single command to its handler
   * 
   * @param app Application context
   * @param command Command to execute
   */
  async dispatchCommand(app: Application, command: Command): Promise<void> {
    const commandType = command.type.toUpperCase();

    // Ensure handler is loaded
    await this.ensureHandlerLoaded(commandType);

    // Get handler
    const handler = this.handlers.get(commandType);
    if (!handler) {
      console.warn(`[CommandDispatcher] No handler available for command: ${commandType}`);
      // Don't throw - some commands may not be implemented yet
      return;
    }

    // Execute handler
    // If handler exposes an `init` method, provide the injector so it can obtain
    // required services (SocketService, etc.) even though handlers are instantiated
    // manually (not by Angular DI).
    try {
      if ((handler as any).init && typeof (handler as any).init === 'function') {
        (handler as any).init(this.injector);
      }
    } catch (e) {
      console.warn('[CommandDispatcher] Handler init failed:', e);
    }

    // Compatibility shim: server's convertXMLEnvelopeToObject spreads attributes
    // directly on the command object (lowercase). But many handlers expect them in
    // command.attributes. Copy direct properties into attributes for backward compat.
    if (!command.attributes || Object.keys(command.attributes).length === 0) {
      const attrs: Record<string, any> = {};
      const skipKeys = new Set(['type', '_envelopeID', 'attributes']);
      for (const key of Object.keys(command)) {
        if (!skipKeys.has(key)) {
          attrs[key] = (command as any)[key];
          // Also provide uppercase version for handlers that check both cases
          attrs[key.toUpperCase()] = (command as any)[key];
        }
      }
      (command as any).attributes = attrs;
    }

    await handler.handle(app, command);
  }

  /**
   * Ensure command handler is loaded
   * Uses dynamic imports for lazy loading
   */
  private async ensureHandlerLoaded(commandType: string): Promise<void> {
    // Already loaded?
    if (this.handlers.has(commandType)) {
      return;
    }

    // Already loading?
    const existingLoad = this.loadingHandlers.get(commandType);
    if (existingLoad) {
      return existingLoad;
    }

    // Start loading
    const loadPromise = this.loadHandler(commandType);
    this.loadingHandlers.set(commandType, loadPromise);

    try {
      await loadPromise;
    } finally {
      this.loadingHandlers.delete(commandType);
    }
  }

  /**
   * Dynamically load command handler module
   */
  private async loadHandler(commandType: string): Promise<void> {
    try {
      log.debug(`[CommandDispatcher] Loading handler for: ${commandType}`);

      // Static import map for Webpack bundling
      // Webpack requires explicit file paths, can't use dynamic template strings
      // Note: Only handlers that exist are listed. Missing handlers will be logged as unimplemented.
      const handlerImports: Record<string, () => Promise<any>> = {
        'ADDTOTOOLBAR': () => import('../commands/addtotoolbar.handler'),
        'BELL': () => import('../commands/bell.handler'),
        'CLEAR': () => import('../commands/clear.handler'),
        'CLEARSCREEN': () => import('../commands/clearscreen.handler'),
        'CLEARWINDOW': () => import('../commands/clearwindow.handler'),
        'CLEARFORM': () => import('../commands/clearform.handler'),
        'CLEARTODEFAULTS': () => import('../commands/cleartodefaults.handler'),
        'CLOSE': () => import('../commands/close.handler'),
        'CONSTRUCT': () => import('../commands/construct.handler'),
        'CLOSEFORM': () => import('../commands/closeform.handler'),
        'CLOSEWINDOW': () => import('../commands/closewindow.handler'),
        'CREATEWINDOW': () => import('../commands/createwindow.handler'),
        'CURRENTWINDOW': () => import('../commands/currentwindow.handler'),
        'DISPLAY': () => import('../commands/display.handler'),
        'DISPLAYARRAY': () => import('../commands/displayarray.handler'),
        'DISPLAYAT': () => import('../commands/displayat.handler'),
        'DISPLAYFORM': () => import('../commands/displayform.handler'),
        'REPORTPAUSE': () => import('../commands/reportpause.handler'),
        'DISPLAYTO': () => import('../commands/displayto.handler'),
        'DRAWBOX': () => import('../commands/drawbox.handler'),
        'DUMPSCREEN': () => import('../commands/dumpscreen.handler'),
        'ERROR': () => import('../commands/error.handler'),
        'EXECUTE': () => import('../commands/execute.handler'),
        'FILE': () => import('../commands/file.handler'),
        'FIELDDELIMITERS': () => import('../commands/fielddelimiters.handler'),
        'FINISHSCREENIO': () => import('../commands/finishscreenio.handler'),
        'FORMLOOP': () => import('../commands/formloop.handler'),
        'FORMLABEL': () => import('../commands/formlabel.handler'),
        'FREE': () => import('../commands/free.handler'),
        'FRONTCALL': () => import('../commands/frontcall.handler'),
        'GETKEY': () => import('../commands/getkey.handler'),
        'GETMENU': () => import('../commands/getmenu.handler'),
        'HIDEOPTION': () => import('../commands/hideoption.handler'),
        'HIDEWINDOW': () => import('../commands/hidewindow.handler'),
        'INPUT': () => import('../commands/input.handler'),
        'INPUTARRAY': () => import('../commands/inputarray.handler'),
        'INPUTVARIABLES': () => import('../commands/inputvariables.handler'),
        'MENU': () => import('../commands/menu.handler'),
        'MENUACTION': () => import('../commands/menuaction.handler'),
        'MENUTIMEOUT': () => import('../commands/menutimeout.handler'),
        'MENUSET': () => import('../commands/menuset.handler'),
        'MESSAGE': () => import('../commands/message.handler'),
        'MESSAGEBOX': () => import('../commands/messagebox.handler'),
        'MOVEWINDOW': () => import('../commands/movewindow.handler'),
        'NEXTFIELD': () => import('../commands/nextfield.handler'),
        'NEXTOPTION': () => import('../commands/nextoption.handler'),
        'OPENFORM': () => import('../commands/openform.handler'),
        'OPENWINDOW': () => import('../commands/openwindow.handler'),
        'OPENWINDOWWITHFORM': () => import('../commands/openwindowwithform.handler'),
        'OPTIONS': () => import('../commands/options.handler'),
        'PRINTFILE': () => import('../commands/printfile.handler'),
        'PROGRAMSTARTUP': () => import('../commands/programstartup.handler'),
        'PROGRAMSTOP': () => import('../commands/programstop.handler'),
        'PROMPT': () => import('../commands/prompt.handler'),
        'QUERY': () => import('../commands/query.handler'),
        'READFIELDS': () => import('../commands/readfields.handler'),
        'RESETSTATE': () => import('../commands/resetstate.handler'),
        'ROW': () => import('../commands/row.handler'),
        'ROWS': () => import('../commands/rows.handler'),
        'SCREENMODE': () => import('../commands/screenmode.handler'),
        'SETCOLOR': () => import('../commands/setcolor.handler'),
        'SETCURSOR': () => import('../commands/setcursor.handler'),
        'SETFIELDATTRIBUTES': () => import('../commands/setfieldattributes.handler'),
        'SETFIELDS': () => import('../commands/setfields.handler'),
        'SETFONT': () => import('../commands/setfont.handler'),
        'SETHELPFILE': () => import('../commands/sethelpfile.handler'),
        'SETMENU': () => import('../commands/setmenu.handler'),
        'SETWINDOWTITLE': () => import('../commands/setwindowtitle.handler'),
        'SHOWHELP': () => import('../commands/showhelp.handler'),
        'SHOWOPTION': () => import('../commands/showoption.handler'),
        'SHOWWINDOW': () => import('../commands/showwindow.handler'),
        'SLEEP': () => import('../commands/sleep.handler'),
        'SLEEPING': () => import('../commands/sleeping.handler'),
        'SLEPT': () => import('../commands/slept.handler'),
        'SYNCFIELDS': () => import('../commands/syncfields.handler'),
        'TIMEOUT': () => import('../commands/timeout.handler'),
        'UICANCEL': () => import('../commands/uicancel.handler'),
        'WAITFOREVENT': () => import('../commands/waitforevent.handler'),
      };

      const importFn = handlerImports[commandType];
      if (!importFn) {
        throw new Error(`No handler registered for ${commandType}`);
      }

      // Dynamic import of handler module
      const module = await importFn();

      // Get handler class - use explicit mapping for consistent naming
      const handlerClassName = this.getHandlerClassName(commandType);
      const HandlerClass: Type<CommandHandler> = module[handlerClassName];

      if (!HandlerClass) {
        throw new Error(`Handler class ${handlerClassName} not found in module for ${commandType}`);
      }

      // Instantiate handler
      const handler = new HandlerClass();

      // Register handler
      this.handlers.set(commandType, handler);
      this.stats.handlersCached++;

      log.debug(`[CommandDispatcher] Handler loaded: ${commandType} (${this.stats.handlersCached} cached)`);

    } catch (error) {
      // Handler module doesn't exist or failed to load
      console.warn(`[CommandDispatcher] Failed to load handler for ${commandType}:`, error);

      // Register a no-op handler so we don't keep trying to load it
      this.handlers.set(commandType, {
        handle: async (app: Application, command: Command) => {
          console.warn(`[CommandDispatcher] Unimplemented command: ${commandType}`, command);
        }
      });
    }
  }

  /**
   * Get handler class name from command type
   * Maps command names to their actual handler class names
   */
  private getHandlerClassName(commandType: string): string {
    // Explicit mapping for handler class names that don't follow simple conventions
    const classNameMap: Record<string, string> = {
      'ADDTOTOOLBAR': 'AddToToolbarHandler',
      'CLEARSCREEN': 'ClearscreenHandler',
      'CLEARWINDOW': 'ClearwindowHandler',
      'CLEARFORM': 'ClearformHandler',
      'CLEARTODEFAULTS': 'CleartodefaultsHandler',
      'CLOSEFORM': 'CloseformHandler',
      'CLOSEWINDOW': 'ClosewindowHandler',
      'CREATEWINDOW': 'CreatewindowHandler',
      'CURRENTWINDOW': 'CurrentwindowHandler',
      'DISPLAYARRAY': 'DisplayarrayHandler',
      'DISPLAYAT': 'DisplayatHandler',
      'DISPLAYFORM': 'DisplayformHandler',
      'REPORTPAUSE': 'ReportpauseHandler',
      'DISPLAYTO': 'DisplaytoHandler',
      'DRAWBOX': 'DrawboxHandler',
      'DUMPSCREEN': 'DumpScreenHandler',
      'FINISHSCREENIO': 'FinishscreenioHandler',
      'FORMLOOP': 'FormLoopHandler',
      'FORMLABEL': 'FormlabelHandler',
      'FIELDDELIMITERS': 'FielddelimitersHandler',
      'FRONTCALL': 'FrontcallHandler',
      'GETKEY': 'GetkeyHandler',
      'GETMENU': 'GetMenuHandler',
      'HIDEOPTION': 'HideOptionHandler',
      'HIDEWINDOW': 'HidewindowHandler',
      'INPUTARRAY': 'InputArrayHandler',
      'INPUTVARIABLES': 'InputVariablesHandler',
      'MESSAGEBOX': 'MessageBoxHandler',
      'MENUACTION': 'MenuActionHandler',
      'MENUTIMEOUT': 'MenutimeoutHandler',
      'MENUSET': 'MenuSetHandler',
      'MOVEWINDOW': 'MovewindowHandler',
      'NEXTFIELD': 'NextFieldHandler',
      'NEXTOPTION': 'NextOptionHandler',
      'OPENFORM': 'OpenformHandler',
      'OPENWINDOW': 'OpenwindowHandler',
      'OPENWINDOWWITHFORM': 'OpenwindowwithformHandler',
      'PRINTFILE': 'PrintFileHandler',
      'PROGRAMSTARTUP': 'ProgramstartupHandler',
      'PROGRAMSTOP': 'ProgramstopHandler',
      'READFIELDS': 'ReadfieldsHandler',
      'RESETSTATE': 'ResetStateHandler',
      'ROW': 'RowHandler',
      'ROWS': 'RowsHandler',
      'SCREENMODE': 'ScreenmodeHandler',
      'SETCOLOR': 'SetColorHandler',
      'SETCURSOR': 'SetCursorHandler',
      'SETFIELDATTRIBUTES': 'SetFieldAttributesHandler',
      'SETFIELDS': 'SetfieldsHandler',
      'SETFONT': 'SetFontHandler',
      'SETHELPFILE': 'SetHelpFileHandler',
      'SETMENU': 'SetMenuHandler',
      'SETWINDOWTITLE': 'SetwindowtitleHandler',
      'SHOWOPTION': 'ShowOptionHandler',
      'SHOWHELP': 'ShowHelpHandler',
      'SHOWWINDOW': 'ShowwindowHandler',
      'SYNCFIELDS': 'SyncFieldsHandler',
      'UICANCEL': 'UICancelHandler',
      'WAITFOREVENT': 'WaitforeventHandler',
    };

    // Check mapping first
    if (classNameMap[commandType]) {
      return classNameMap[commandType];
    }

    // Fallback: convert COMMAND_NAME to CommandNameHandler
    const parts = commandType.split('_');
    const camelCase = parts
      .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join('');
    return `${camelCase}Handler`;
  }

  /**
   * Register a handler manually (for testing or special cases)
   */
  registerHandler(commandType: string, handler: CommandHandler): void {
    log.debug(`[CommandDispatcher] Manually registering handler: ${commandType}`);
    this.handlers.set(commandType.toUpperCase(), handler);
    this.stats.handlersCached++;
  }

  /**
   * Determine if error is fatal (should abort envelope processing)
   */
  private isFatalError(commandType: string, error: any): boolean {
    // Most errors are non-fatal - we want to continue processing
    // Only abort on critical errors that would leave app in bad state

    const fatalCommandTypes = [
      'CLOSE',       // Program termination
      'FATAL_ERROR', // Explicit fatal error from server
    ];

    return fatalCommandTypes.includes(commandType);
  }

  /**
   * Get dispatcher statistics (for debugging)
   */
  getStats(): any {
    return {
      ...this.stats,
      handlersLoaded: this.handlers.size,
      currentlyLoading: this.loadingHandlers.size
    };
  }

  /**
   * Clear all handlers (for testing)
   */
  clearHandlers(): void {
    log.debug('[CommandDispatcher] Clearing all handlers');
    this.handlers.clear();
    this.loadingHandlers.clear();
    this.stats.handlersCached = 0;
  }
}
