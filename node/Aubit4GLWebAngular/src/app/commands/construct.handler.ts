import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command, MenuItem } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * CONSTRUCT Command Handler
 *
 * Implements the 4GL CONSTRUCT statement for building search criteria.
 * Fields are enabled for input, a toolbar with OK/Cancel is shown,
 * and field values are collected and sent back on ACCEPT.
 *
 * Mirrors: node/Aubit4GLWeb/app/Commands/Construct.js
 *
 * Flow:
 * 1. CONSTRUCT command arrives → create context, store as C{id}
 * 2. WAITFOREVENT calls ContextActivate → enable fields, show toolbar, focus first field
 * 3. User types criteria → clicks OK or presses Enter
 * 4. action('ACCEPT') → collect getSyncValues → send response → ContextDeactivate/Free
 * 5. Cancel/Escape → action('INTERRUPT') → send INTERRUPT → deactivate
 */

interface ConstructContext {
  contextId: string;
  fieldNames: string[];
  columns: any;
  events: any[];
  active: boolean;
  activeWindow: string;
  lastFocusField: string | null;
  first: boolean;

  action: (actionId: string, eventType: string) => void;
  ContextActivate: () => void;
  ContextDeactivate: () => void;
  ContextFree: () => void;
  getSyncValues: () => any;
}

export class ConstructHandler implements CommandHandler {
  private socketService?: SocketService;
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ConstructHandler] SocketService not available:', e);
    }
    try {
      this.applicationService = injector.get(ApplicationService as any) as ApplicationService;
    } catch (e) {
      console.warn('[ConstructHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const contextId = String(cmd.CONTEXT ?? cmd.context ?? '');
    const envelopeId = String(cmd._envelopeID ?? '0');

    // Real JSON-driver payload (verified live with fgldemo Find-cust):
    //   { type:"CONSTRUCT", CONTEXT:2, ATTRIBUTE:"-1", WRAP:0,
    //     Fields:[{Name:"customer.*"}],          <- may contain wildcards
    //     Columns:[{Name:"customer.fname"},...], <- the queryable columns
    //     Events:[{event:"BEFORE_FIELD",FIELD:"fname",ID:1},...,null] }
    let fieldNames: string[] = [];
    if (Array.isArray(cmd.Fields)) {
      fieldNames = cmd.Fields.filter((f: any) => f && f.Name).map((f: any) => String(f.Name));
    } else {
      const fieldlist = this.getAttr(command, 'FIELDLIST');
      if (fieldlist) fieldNames = fieldlist.split(',').map((f: string) => f.trim());
    }

    const columns: string[] = Array.isArray(cmd.Columns)
      ? cmd.Columns.filter((c: any) => c && c.Name).map((c: any) => String(c.Name))
      : [];

    const events: any[] = Array.isArray(cmd.Events)
      ? cmd.Events.filter((e: any) => e != null)
      : [];

    if (!contextId || (fieldNames.length === 0 && columns.length === 0)) {
      console.error('[ConstructHandler] Missing CONTEXT or Fields/Columns. Keys:', Object.keys(cmd));
      return;
    }

    const windowName = app.currentWindow || '_screen';

    log.debug('[ConstructHandler] Creating construct context:', contextId,
      'fields:', fieldNames, 'columns:', columns.length, 'window:', windowName);

    // Clear criteria values — by column (field names may be wildcards like 'customer.*')
    if (this.applicationService) {
      for (const col of columns) {
        const short = col.split('.').pop() || col;
        this.applicationService.setFormFieldValue(app, windowName, short, '');
      }
    }

    // Generate toolbar items from events (like ExtJS generateToolbar)
    const toolbarItems = this.generateToolbarItems(events);

    // Create construct context
    const context: ConstructContext = {
      contextId,
      fieldNames,
      columns,
      events: [{ events }],
      active: false,
      activeWindow: windowName,
      lastFocusField: null,
      first: true,

      action: (actionId: string, eventType: string) => {
        this.handleAction(app, context, actionId, eventType, envelopeId);
      },

      getSyncValues: () => {
        // One SV per queryable COLUMN (not per Fields entry — those can be
        // wildcards). FN is the short column name; Value the QBE criteria.
        const svs: any[] = [];
        if (this.applicationService) {
          const values = this.applicationService.getFormFieldValues(app, windowName);
          for (const col of columns) {
            const short = col.split('.').pop() || col;
            const v = values[short] ?? values[col] ?? '';
            svs.push({
              FN: short,
              FT: '0',
              T: v !== '' ? '1' : '0',
              Value: String(v)
            });
          }
        }
        return { SVS: svs };
      },

      ContextActivate: () => {
        log.debug('[ConstructHandler] ContextActivate for', contextId);
        context.active = true;

        if (this.applicationService) {
          // Enable fields on the window
          this.applicationService.setWindowEnabledFields(app, windowName, fieldNames);
          // Set toolbar (OK + Cancel + event buttons)
          this.applicationService.setWindowToolbar(app, windowName, toolbarItems);
          // Set active context for toolbar/keyboard routing
          this.applicationService.setWindowActiveContext(app, windowName, context);
        }

        // Focus first field on initial activation
        if (context.first) {
          context.first = false;
          context.lastFocusField = fieldNames.length > 0 ? fieldNames[0] : null;
        }
      },

      ContextDeactivate: () => {
        log.debug('[ConstructHandler] ContextDeactivate for', contextId);
        context.active = false;

        if (this.applicationService) {
          // Disable fields
          this.applicationService.setWindowEnabledFields(app, windowName, null);
          // Hide toolbar
          this.applicationService.setWindowToolbar(app, windowName, null);
          // Clear active context
          this.applicationService.setWindowActiveContext(app, windowName, null);
        }
      },

      ContextFree: () => {
        log.debug('[ConstructHandler] ContextFree for', contextId);
        if (context.active) {
          context.ContextDeactivate();
        }
        app.contexts.delete(`C${contextId}`);
      }
    };

    // Store context
    if (!app.contexts) app.contexts = new Map();
    app.contexts.set(`C${contextId}`, context as any);

    log.debug('[ConstructHandler] Context created and stored as C' + contextId);
  }

  /**
   * Handle actions (ACCEPT, INTERRUPT, or custom toolbar events)
   */
  private handleAction(app: Application, context: ConstructContext, actionId: string, eventType: string, envelopeId: string): void {
    if (!this.socketService) {
      console.error('[ConstructHandler] SocketService not available, cannot send response');
      return;
    }

    log.debug('[ConstructHandler] Action:', actionId, eventType);

    let packet: any = {
      ENVELOPEID: envelopeId,
      ID: actionId,
      INFIELD: context.lastFocusField || ''
    };

    // Attach field values for non-INTERRUPT actions
    if (eventType !== 'INTERRUPT') {
      Object.assign(packet, context.getSyncValues());
    }

    // Deactivate and free context
    context.ContextDeactivate();

    log.debug('[ConstructHandler] Sending response:', packet);
    this.socketService.sendTriggered(packet);
  }

  /**
   * Generate toolbar items from event definitions
   * Matches ExtJS generateToolbar: adds event buttons + OK + Cancel
   */
  private generateToolbarItems(events: any[]): MenuItem[] {
    const items: MenuItem[] = [];

    // Add event-based buttons. Real driver events look like:
    //   {event:"ONKEY", KEY:"F1", ID:n} / {event:"ON_ACTION", ACTION:"x", ID:n}
    //   (BEFORE_FIELD/AFTER_FIELD etc. are not toolbar-worthy)
    if (events && events.length > 0) {
      const eventList = Array.isArray(events) ? events : (events as any)[0]?.events || [];
      for (const evt of eventList) {
        if (!evt) continue;
        const kind = evt.event ?? evt.type ?? '';
        if (kind === 'ONKEY' && evt.KEY) {
          items.push({
            label: this.getKeyName(String(evt.KEY).trim()),
            code: String(evt.KEY).trim(),
            isTitle: false
          });
        }
        if (kind === 'ON_ACTION' && evt.ACTION) {
          items.push({
            label: String(evt.ACTION).trim(),
            code: String(evt.ACTION).trim(),
            isTitle: false
          });
        }
      }
    }

    // Always add OK (ACCEPT) and Cancel (INTERRUPT) at the end
    items.push({
      label: 'OK',
      code: 'ACCEPT',
      isTitle: false
    });
    items.push({
      label: 'Cancel',
      code: 'INTERRUPT',
      isTitle: false
    });

    return items;
  }

  /**
   * Convert key codes to human-readable names
   */
  private getKeyName(key: string): string {
    const keyMap: Record<string, string> = {
      '2016': 'ACCEPT',
      '2011': 'INTERRUPT',
      '3000': 'F1', '3001': 'F2', '3002': 'F3', '3003': 'F4',
      '3004': 'F5', '3005': 'F6', '3006': 'F7', '3007': 'F8',
      '3008': 'F9', '3009': 'F10', '3010': 'F11', '3011': 'F12',
      '2000': 'DOWN', '2001': 'UP', '2002': 'LEFT', '2003': 'RIGHT'
    };
    return keyMap[key] || key;
  }

  private getAttr(command: Command, name: string): string {
    return command.attributes?.[name] || command.attributes?.[name.toLowerCase()] || '';
  }
}
