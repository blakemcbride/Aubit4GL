import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command, ScreenValue } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * INPUT Command Handler
 *
 * Lifecycle:
 *  1. handle() — reads Fields array ({Name} objects), registers context under 'C'+CONTEXT.
 *                NO UI shown, NO trigger sent.
 *  2. WAITFOREVENT calls ContextActivate() — only then does the UI go interactive.
 *  3. User action (ACCEPT/INTERRUPT) → one trigger emit with verified payload shape:
 *       { ENVELOPEID, ID:'ACCEPT', INFIELD, SVS:[{FN,FT,T,Value},...] }
 *
 * Tolerates both:
 *   - Real payload: Fields:[{Name:'fname'},{Name:'lname'},null]  (filter nulls)
 *   - Legacy comma-string:  FIELDLIST:'fname,lname'
 *
 * Reference: ExtJS Commands/Input.js
 */

interface InputContextObj {
  type: 'INPUT';
  contextId: string;
  fieldNames: string[];
  envelopeId: string;
  active: boolean;
  lastFocusField: string | null;
  getSyncValues: () => ScreenValue[];
  onKey: (keycode: string) => boolean;
  onAction: (id: string) => boolean;
  action: (actionId: string) => void;
  ContextActivate: (d?: any) => void;
  ContextDeactivate: () => void;
  ContextFree: () => void;
}

export class InputHandler implements CommandHandler {
  private socketService?: SocketService;
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[InputHandler] SocketService not available:', e);
    }
    try {
      this.applicationService = injector.get(ApplicationService as any) as ApplicationService;
    } catch (e) {
      console.warn('[InputHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;

    // CONTEXT comes directly on the command object (lowercase, from dispatcher shim)
    const contextId = String(cmd.CONTEXT ?? cmd.context ?? '');
    const envelopeId = String(cmd._envelopeID ?? '0');

    if (!contextId) {
      console.error('[InputHandler] Missing CONTEXT. Command keys:', Object.keys(cmd));
      return;
    }

    // --- Parse field names ---
    // Primary: Fields array of {Name} objects (real payload); filter nulls
    let fieldNames: string[] = [];
    const fieldsArr: any[] | undefined = cmd.Fields ?? cmd.fields;
    if (Array.isArray(fieldsArr)) {
      fieldNames = (fieldsArr as any[])
        .filter((f: any) => f != null && f.Name)
        .map((f: any) => String(f.Name));
    }

    // Fallback: legacy FIELDLIST comma-string
    if (fieldNames.length === 0) {
      const fieldList: string = cmd.FIELDLIST ?? cmd.fieldlist ?? '';
      if (fieldList) {
        fieldNames = fieldList.split(',').map((f: string) => f.trim()).filter(Boolean);
      }
    }

    // ON KEY (CONTROL-x) blocks: {event:"ONKEY",KEY:"2",ID:1}; KEY is the 4GL keycode
    // (CONTROL-A=1 .. CONTROL-Z=26). BEFORE/AFTER FIELD etc. events are not handled here.
    const eventsArr: any[] = (cmd.Events ?? cmd.events ?? []).filter((e: any) => e);
    const keyEvents: { key: string; id: string; label: string }[] = eventsArr
      .filter(e => e.event === 'ONKEY' && e.KEY !== undefined)
      .map(e => {
        const code = parseInt(String(e.KEY), 10);
        const label = (code >= 1 && code <= 26) ? `Ctrl-${String.fromCharCode(64 + code)}` : `Key ${e.KEY}`;
        return { key: String(e.KEY), id: String(e.ID), label };
      });

    // ON ACTION name blocks: {event:"ON_ACTION",ACTION:"refresh_data",ID:3}. Shown as a toolbar button each (Genero would use a toolbar/menu).
    const actionEvents: { name: string; id: string; label: string }[] = eventsArr
      .filter(e => (e.event === 'ON_ACTION' || e.event === 'ONACTION') && e.ACTION !== undefined)
      .map(e => {
        const text = String(e.ACTION).replace(/_/g, ' ').trim();
        return { name: String(e.ACTION), id: String(e.ID), label: text.charAt(0).toUpperCase() + text.slice(1) };
      });

    log.debug('[InputHandler] Context:', contextId, 'Fields:', fieldNames, 'EnvelopeID:', envelopeId);

    const socketService = this.socketService;
    const applicationService = this.applicationService;
    const windowName = app.currentWindow || 'screen';

    // WITHOUT_DEFAULTS=0  → INPUT BY NAME: clear fields to blank before entry
    //                       (One-add, Many-add; also a 2nd Many-add iteration
    //                        must not show the previous record).
    // WITHOUT_DEFAULTS=1  → INPUT BY NAME WITHOUT DEFAULTS: keep current values
    //                       (Update-cust pre-fills the found row).
    const withoutDefaults = Number(cmd.WITHOUT_DEFAULTS ?? cmd.without_defaults ?? 0);
    if (!withoutDefaults && applicationService) {
      // blank each field, or give it its form DEFAULT (TODAY, a literal)
      applicationService.applyFieldDefaults(app, windowName, fieldNames);
    }

    const context: InputContextObj = {
      type: 'INPUT',
      contextId,
      fieldNames,
      envelopeId,
      active: false,
      lastFocusField: fieldNames[0] || null,

      getSyncValues(): ScreenValue[] {
        // Collect values from the window's form fields via ApplicationService
        const svs: ScreenValue[] = [];
        if (applicationService) {
          const formValues = applicationService.getFormFieldValues(app, windowName);
          for (const name of fieldNames) {
            const rawVal = formValues[name] ?? '';
            svs.push({
              FN: name,
              FT: '0',
              T: '1',
              Value: String(rawVal)
            });
          }
        } else {
          // DOM fallback
          for (const name of fieldNames) {
            const el = document.querySelector(`[name="${name}"], [data-field-name="${name}"]`) as HTMLInputElement | null;
            svs.push({
              FN: name,
              FT: '0',
              T: el ? (el.getAttribute('data-touched') === 'true' ? '1' : '0') : '0',
              Value: el ? (el.value ?? '') : ''
            });
          }
        }
        return svs;
      },

      /** Fire an ON KEY block: the trigger carries the numeric event id plus the
       *  current field values so the 4GL block sees what the user has typed. The
       *  INPUT stays open; the program answers with a fresh WAITFOREVENT. */
      onKey(keycode: string): boolean {
        const evt = keyEvents.find(k => k.key === String(keycode));
        if (!evt || !socketService || !context.active) return false;
        log.debug('[InputHandler] ON KEY', evt.label, '-> event', evt.id);
        socketService.sendTriggered({
          ENVELOPEID: envelopeId,
          ID: evt.id,
          INFIELD: context.lastFocusField || '',
          SVS: context.getSyncValues()
        });
        return true;
      },

      /** Fire an ON ACTION block (same protocol as ON KEY: the event id plus the current field values; the INPUT stays open). */
      onAction(id: string): boolean {
        const evt = actionEvents.find(a => a.id === String(id));
        if (!evt || !socketService || !context.active) return false;
        log.debug('[InputHandler] ON ACTION', evt.name, '-> event', evt.id);
        socketService.sendTriggered({
          ENVELOPEID: envelopeId,
          ID: evt.id,
          INFIELD: context.lastFocusField || '',
          SVS: context.getSyncValues()
        });
        return true;
      },

      action(actionId: string): void {
        if (!socketService) {
          console.warn('[InputHandler] SocketService unavailable, cannot send trigger');
          return;
        }
        // ON KEY toolbar buttons are coded 'ONKEY:<keycode>'
        if (actionId.startsWith('ONKEY:')) {
          context.onKey(actionId.slice('ONKEY:'.length));
          return;
        }
        if (actionId.startsWith('ONACTION:')) {
          context.onAction(actionId.slice('ONACTION:'.length));
          return;
        }
        // REQUIRED / INCLUDE are checked in the browser; a bad field keeps the INPUT open
        if (actionId === 'ACCEPT' && applicationService) {
          const problem = applicationService.validateInputFields(app, windowName, fieldNames);
          if (problem) {
            applicationService.setWindowError(app, windowName, problem.message);
            (document.getElementById('field-' + problem.field) as HTMLElement | null)?.focus();
            return;
          }
        }

        context.ContextDeactivate();

        if (actionId === 'INTERRUPT') {
          socketService.sendTriggered({
            ENVELOPEID: envelopeId,
            ID: 'INTERRUPT'
          });
        } else {
          // ACCEPT (or other field action)
          const svs = context.getSyncValues();
          socketService.sendTriggered({
            ENVELOPEID: envelopeId,
            ID: actionId,
            INFIELD: context.lastFocusField || '',
            SVS: svs
          });
        }

        context.ContextFree();
      },

      ContextActivate(_d?: any): void {
        log.debug('[InputHandler] ContextActivate', contextId);
        context.active = true;

        // Enable fields on the window
        if (applicationService) {
          applicationService.setWindowEnabledFields(app, windowName, fieldNames);
          applicationService.setWindowActiveContext(app, windowName, context);
          // Show OK/Cancel toolbar
          applicationService.setWindowToolbar(app, windowName, [
            { label: 'OK', code: 'ACCEPT', isTitle: false },
            { label: 'Cancel', code: 'INTERRUPT', isTitle: false },
            // ON KEY blocks: in the TUI these are keystrokes the program tells you
            // about; a button each makes them discoverable (and works where the
            // browser owns the shortcut)
            ...keyEvents.map(k => ({ label: k.label, code: `ONKEY:${k.key}`, isTitle: false })),
            ...actionEvents.map(a => ({ label: a.label, code: `ONACTION:${a.id}`, isTitle: false }))
          ]);
          applicationService.notifyWindowsChanged();
        }
      },

      ContextDeactivate(): void {
        log.debug('[InputHandler] ContextDeactivate', contextId);
        context.active = false;
        if (applicationService) {
          applicationService.setWindowEnabledFields(app, windowName, null);
          applicationService.setWindowToolbar(app, windowName, null);
          applicationService.setWindowActiveContext(app, windowName, null);
          applicationService.notifyWindowsChanged();
        }
      },

      ContextFree(): void {
        if (context.active) context.ContextDeactivate();
        if (!app.contexts) return;
        app.contexts.delete('C' + contextId);
      }
    };

    // Register context — do NOT activate yet (WAITFOREVENT does that)
    if (!app.contexts) app.contexts = new Map();
    app.contexts.set('C' + contextId, context as any);
    log.debug('[InputHandler] Context registered: C' + contextId);
  }
}
