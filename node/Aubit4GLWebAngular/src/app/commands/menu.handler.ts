import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * MENU Command Handler
 *
 * Lifecycle:
 *  1. handle() — parses MenuCommands, registers context under 'C'+CONTEXT.
 *                No UI shown / no trigger sent.
 *  2. WAITFOREVENT calls ContextActivate() — menu becomes visible.
 *  3. User clicks a menu item → trigger: { ENVELOPEID, ID:"<item.ID as string>" }
 *
 * Real payload:
 *   { type:"MENU", CONTEXT:0, TITLE:"Run", COMMENT:"", STYLE:"", IMAGE:"",
 *     MenuCommands:[
 *       {CONTEXT:0, KEYS:"", ID:1, TEXT:"Run 2", DESCRIPTION:"", HELPNO:0},
 *       {CONTEXT:0, ID:3, ACTION:"fgl_exit_menu", CMD_NO_TIMEOUT:2},
 *       null  ← filter these
 *     ] }
 *
 * Items to show: MenuCommands entries that have TEXT (skip ACTION-only rows like fgl_exit_menu).
 */
export class MenuHandler implements CommandHandler {
  private socketService!: SocketService;
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    this.socketService = injector.get(SocketService);
    try {
      this.applicationService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[MenuHandler] ApplicationService not available');
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;

    // CONTEXT comes uppercase in real payloads
    const contextId = String(cmd.CONTEXT ?? cmd.context ?? '');
    const title: string = cmd.TITLE ?? cmd.title ?? 'Menu';
    const envelopeId: string = String(cmd._envelopeID ?? '0');

    log.debug('[MenuHandler] Envelope ID:', envelopeId, 'Context:', contextId, 'Title:', title);

    if (contextId === '' || contextId === 'undefined') {
      console.error('[MenuHandler] Missing CONTEXT. Command keys:', Object.keys(cmd));
      return;
    }

    // Parse items from MenuCommands (real payload) or fall back to legacy formats
    const menuItems = this.parseMenuCommands(
      cmd.MenuCommands ?? cmd.menuCommands ?? cmd.menucommands, envelopeId);
    log.debug('[MenuHandler] Parsed', menuItems.length, 'visible menu items');

    const windowName = app.currentWindow || 'screen';
    const socketService = this.socketService;
    const applicationService = this.applicationService;

    const context = {
      type: 'MENU',
      contextId,
      envelopeId,
      menuItems,
      windowName,
      active: false,

      ContextActivate(_d?: any): void {
        log.debug('[MenuContext] ContextActivate C' + contextId);
        context.active = true;
        if (applicationService) {
          // Attach click handler via _envelopeID on each item (done in parseMenuCommands)
          applicationService.setWindowMenu(app, windowName, menuItems, title);
          // Register as the window's active context so WindowComponent routes
          // menu clicks through selectItem (active-check + single trigger)
          applicationService.setWindowActiveContext(app, windowName, context);
          applicationService.notifyWindowsChanged();
        }
      },

      ContextDeactivate(): void {
        context.active = false;
        if (applicationService) {
          applicationService.setWindowActiveContext(app, windowName, null);
          // Hide the menu display while inactive (like the TUI: the ring menu
          // disappears during CONSTRUCT/INPUT). The context stays registered —
          // the next WAITFOREVENT for it re-shows the menu via ContextActivate.
          applicationService.setWindowMenu(app, windowName, null);
        }
      },

      ContextFree(): void {
        if (applicationService) {
          applicationService.setWindowMenu(app, windowName, null);
        }
        if (app.contexts) app.contexts.delete('C' + contextId);
      },

      /** Called by WindowComponent when user clicks a menu item.
       *  Deactivate only — the 4GL MENU statement stays alive across
       *  selections (e.g. BROWSE Next/Previous): the driver re-arms it with
       *  another WAITFOREVENT for the same context, and sends FREE when the
       *  menu really ends. Do NOT free here. */
      selectItem(itemId: string): void {
        if (!context.active) return;
        context.ContextDeactivate();
        socketService.sendTriggered({
          ENVELOPEID: envelopeId,
          ID: itemId
        });
      }
    };

    if (!app.contexts) app.contexts = new Map();
    app.contexts.set('C' + contextId, context as any);
    log.debug('[MenuHandler] Context registered: C' + contextId);
  }

  /**
   * Parse MenuCommands array from real payload.
   * Each item: { CONTEXT, KEYS, ID:number, TEXT, DESCRIPTION, HELPNO }
   * Skip: null entries, items without TEXT (e.g. ACTION:"fgl_exit_menu" entries)
   * item.ID is a number — convert to String for trigger payload.
   */
  private parseMenuCommands(menuCommands: any, envelopeId: string): any[] {
    if (!menuCommands) return [];
    const raw: any[] = Array.isArray(menuCommands) ? menuCommands : [menuCommands];
    const items: any[] = [];

    for (const item of raw) {
      if (item == null) continue;
      // Skip action-only entries (no displayable text)
      const text: string = item.TEXT ?? item.text ?? '';
      if (!text) continue;
      // Skip fgl_exit_menu and similar internal actions
      const action: string = item.ACTION ?? item.action ?? '';
      if (action === 'fgl_exit_menu') continue;

      items.push({
        label: text,
        code: String(item.ID ?? item.id ?? ''),
        isTitle: false,
        shortcut: item.KEYS ?? item.keys ?? undefined,
        // WorkspaceComponent.onMenuAction sends the trigger as
        // {ENVELOPEID: item._envelopeID, ID: item.code} — without this
        // the click is silently dropped
        _envelopeID: envelopeId
      });
    }

    return items;
  }
}
