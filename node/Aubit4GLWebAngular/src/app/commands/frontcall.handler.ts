import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * FRONTCALL Command Handler
 * 
 * Executes front-end JavaScript functions and callbacks.
 * Handles custom UI extensions and dynamic client-side operations.
 * 
 * Command Format:
 * {
 *   type: 'FRONTCALL',
 *   name: 'ui.extjs.executejavascript',
 *   expect: 0,
 *   vs: [{Value: 'alert("test")'}]  // Arguments as value structures
 * }
 * 
 * Supported front calls (full ui.extjs.* contract from
 * lib/libaubit4gl/ui_objects/ui.extjs.objspec):
 * - ui.extjs.executejavascript(code) -> result
 * - ui.extjs.setapplicationname(name)
 * - ui.extjs.setscreenname(title)
 * - ui.extjs.setwindowname(windowName, title)
 * - ui.extjs.setgetkeymessage(message)
 * - ui.extjs.prompt(title, text, value) -> entered text ('' if cancelled)
 * - ui.extjs.messagebox(title, text, buttons) -> button code (1/2/3)
 *
 * ExtJS Reference: Commands/FrontCall.js
 */
export class FrontcallHandler implements CommandHandler {

  private socketService?: SocketService;
  private appService?: ApplicationService;
  private static readonly FRONTCALL_MAGIC_ID = -123;
  private lastResult: Map<string, any> = new Map();

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[FrontcallHandler] SocketService not available via injector:', e);
    }
    try {
      this.appService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[FrontcallHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;
    const frontcallName = command.attributes?.['name'] || command.attributes?.['NAME'] || '';
    const expects = parseInt(command.attributes?.['expect'] || command.attributes?.['EXPECT'] || '0');
    const appId = app.execGuid || 'default';

    // JSON driver sends Parameters:["arg1","arg2",...,null]; legacy XML sent vs
    let args: any[];
    if (Array.isArray(cmd.Parameters)) {
      args = cmd.Parameters.filter((p: any) => p != null).map(String);
    } else {
      args = this.decodeValueStructures(command.attributes?.['vs'] as any[] || []);
    }

    log.debug('[FrontcallHandler] Processing front call:', {
      name: frontcallName,
      expect: expects,
      argCount: args.length
    });

    // Execute the appropriate front-end function
    await this.executeFrontCall(app, frontcallName, args, expects, appId);
  }

  private decodeValueStructures(vs: any[]): any[] {
    const args: any[] = [];

    if (!vs || !vs[0]) return args;

    const values = vs[0].Value || vs[0].value || vs[0];

    if (Array.isArray(values)) {
      for (const v of values) {
        args.push(typeof v === 'string' ? v : String(v));
      }
    } else if (values) {
      args.push(String(values));
    }

    return args;
  }

  private async executeFrontCall(app: Application, name: string, args: any[], expects: number, appId: string): Promise<void> {
    const callName = name.toLowerCase();

    switch (callName) {
      case 'ui.extjs.executejavascript':
        this.executeJavaScript(app, args, appId);
        break;

      case 'ui.extjs.setapplicationname':
        this.setApplicationName(app, args, appId);
        break;

      case 'ui.extjs.setscreenname':
        this.setScreenName(app, args, appId);
        break;

      case 'ui.extjs.setwindowname':
        this.setWindowName(app, args, appId);
        break;

      case 'ui.extjs.setgetkeymessage':
        this.setGetKeyMessage(app, args, appId);
        break;

      case 'ui.extjs.prompt':
        await this.showPrompt(app, args, appId);
        break;

      case 'ui.extjs.messagebox':
        await this.showMessageBox(app, args, appId);
        break;

      default:
        console.warn('[FrontcallHandler] Unknown front call:', name);
        this.lastResult.set(appId, []);
        break;
    }

    // Do NOT send the result unsolicited: the driver only expects a reply when
    // EXPECT > 0, and it asks for it with a bare WAITFOREVENT (handled by
    // waitforevent.handler). Publish the result on the app object; if the
    // WAITFOREVENT already arrived while we were executing, send now.
    if (expects > 0) {
      const result = this.lastResult.get(appId) || [];
      this.lastResult.delete(appId);
      const appAny = app as any;
      if (appAny._frontcallAwaiting !== undefined) {
        const envelopeId = appAny._frontcallAwaiting;
        appAny._frontcallAwaiting = undefined;
        this.sendFrontCallResult(envelopeId, result);
      } else {
        appAny._frontcallResult = result;
      }
    } else {
      this.lastResult.delete(appId);
    }
  }

  private executeJavaScript(app: Application, args: any[], appId: string): void {
    if (args.length === 0) return;

    try {
      const code = args[0];
      log.debug('[FrontcallHandler] Executing JavaScript:', code);
      // @ts-ignore - Direct eval required for ExtJS compatibility
      const result = eval(code);
      this.lastResult.set(appId, [result]);
    } catch (e) {
      console.error('[FrontcallHandler] JavaScript execution error:', e);
      this.lastResult.set(appId, ['ERROR: ' + e]);
    }
  }

  private setApplicationName(app: Application, args: any[], appId: string): void {
    if (args.length === 0) return;
    const title = String(args[0]);
    app.appTitle = title;          // shown in the app bar (reactive)
    document.title = title;
    this.appService?.notifyWindowsChanged();
    this.lastResult.set(appId, []);
  }

  private setScreenName(app: Application, args: any[], appId: string): void {
    if (args.length === 0) return;
    const screenName = String(args[0]);
    // Title of the current (screen) window — set reactively.
    const windowName = app.currentWindow || 'screen';
    const win = app.windows.get(windowName);
    if (win) {
      win.title = screenName;
      this.appService?.notifyWindowsChanged();
    }
    this.lastResult.set(appId, []);
  }

  /** ui.extjs.setWindowName(windowName, windowTitle) — set a named window's title */
  private setWindowName(app: Application, args: any[], appId: string): void {
    if (args.length < 2) { this.lastResult.set(appId, []); return; }
    const windowName = String(args[0]);
    const windowTitle = String(args[1]);
    const win = app.windows.get(windowName);
    if (win) {
      win.title = windowTitle;
      this.appService?.notifyWindowsChanged();
    } else {
      console.warn('[FrontcallHandler] setWindowName: window not found:', windowName);
    }
    this.lastResult.set(appId, []);
  }

  private setGetKeyMessage(app: Application, args: any[], appId: string): void {
    if (args.length === 0) return;
    const message = args[0];
    // Store globally for use in GETKEY handler
    (window as any).getKeyMessage = message;
    this.lastResult.set(appId, []);
  }

  /** ui.extjs.prompt(title, text, value) -> char (entered string, '' if cancelled) */
  private async showPrompt(app: Application, args: any[], appId: string): Promise<void> {
    if (args.length < 2) { this.lastResult.set(appId, ['']); return; }
    const title = String(args[0] || '');
    const message = String(args[1] || '');
    const defaultValue = String(args[2] || '');

    const result = await this.modalDialog({
      title, message,
      input: defaultValue,
      buttons: [{ label: 'OK', value: '__OK__' }, { label: 'Cancel', value: '__CANCEL__' }],
    });
    // OK → entered text; Cancel → empty string
    const text = (result.button === '__OK__') ? (result.input ?? '') : '';
    this.lastResult.set(appId, [text]);
  }

  /**
   * ui.extjs.messageBox(title, text, buttons:int) -> int
   * buttonType: 0=OK 1=OK/Cancel 2=Retry/Cancel 3=Yes/No/Cancel 4=Yes/No
   * return code (matches ExtJS FrontCall.js): OK/Yes=1, Cancel=2, Retry/No=3
   */
  private async showMessageBox(app: Application, args: any[], appId: string): Promise<void> {
    if (args.length < 3) { this.lastResult.set(appId, [-1]); return; }
    const title = String(args[0] || '');
    const message = String(args[1] || '');
    const buttonType = parseInt(args[2]) || 0;

    // [label, return-code]
    const sets: Record<number, Array<[string, number]>> = {
      0: [['OK', 1]],
      1: [['OK', 1], ['Cancel', 2]],
      2: [['Retry', 3], ['Cancel', 2]],
      3: [['Yes', 1], ['No', 3], ['Cancel', 2]],
      4: [['Yes', 1], ['No', 3]],
    };
    const spec = sets[buttonType] || sets[0];

    const result = await this.modalDialog({
      title, message,
      buttons: spec.map(([label, code]) => ({ label, value: String(code) })),
    });
    this.lastResult.set(appId, [parseInt(result.button, 10)]);
  }

  /**
   * Material-styled modal dialog rendered imperatively (handlers run outside
   * Angular change detection). Resolves when a button is clicked with the
   * clicked button's value and the input field text (if any).
   */
  private modalDialog(opts: {
    title: string; message: string; input?: string;
    buttons: Array<{ label: string; value: string }>;
  }): Promise<{ button: string; input?: string }> {
    return new Promise(resolve => {
      const overlay = document.createElement('div');
      overlay.style.cssText =
        'position:fixed;inset:0;background:rgba(0,0,0,0.4);z-index:10001;' +
        'display:flex;align-items:center;justify-content:center';
      const card = document.createElement('div');
      card.style.cssText =
        'background:#fff;border-radius:8px;box-shadow:0 8px 32px rgba(0,0,0,0.3);' +
        'min-width:320px;max-width:540px;overflow:hidden;font-family:Roboto,sans-serif';

      const header = document.createElement('div');
      header.style.cssText =
        'background:#1976d2;color:#fff;padding:12px 18px;font-weight:600;font-size:15px';
      header.textContent = opts.title || 'Message';

      const body = document.createElement('div');
      body.style.cssText = 'padding:18px;color:#1f2933;white-space:pre-wrap;line-height:1.5';
      body.textContent = opts.message;

      let inputEl: HTMLInputElement | null = null;
      if (opts.input !== undefined) {
        inputEl = document.createElement('input');
        inputEl.type = 'text';
        inputEl.value = opts.input;
        inputEl.style.cssText =
          'display:block;width:100%;margin-top:12px;padding:6px 8px;box-sizing:border-box;' +
          'border:1px solid #c4c8ce;border-radius:4px;font-size:14px;font-family:inherit';
        body.appendChild(inputEl);
      }

      const footer = document.createElement('div');
      footer.style.cssText =
        'padding:12px 18px;background:#f5f5f5;display:flex;gap:8px;justify-content:flex-end';

      const finish = (button: string) => {
        document.removeEventListener('keydown', onKey, true);
        overlay.remove();
        resolve({ button, input: inputEl ? inputEl.value : undefined });
      };

      opts.buttons.forEach((b, i) => {
        const btn = document.createElement('button');
        btn.textContent = b.label;
        const primary = i === 0;
        btn.style.cssText =
          'padding:6px 16px;border-radius:4px;cursor:pointer;font-size:13px;font-weight:500;' +
          (primary
            ? 'background:#1976d2;color:#fff;border:1px solid #1565c0'
            : 'background:#fff;color:#1976d2;border:1px solid #90caf9');
        btn.onclick = () => finish(b.value);
        footer.appendChild(btn);
      });

      // Enter → first button (default), Escape → last button (usually Cancel)
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Enter') { e.preventDefault(); finish(opts.buttons[0].value); }
        else if (e.key === 'Escape') { e.preventDefault(); finish(opts.buttons[opts.buttons.length - 1].value); }
      };
      document.addEventListener('keydown', onKey, true);

      card.appendChild(header);
      card.appendChild(body);
      card.appendChild(footer);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      (inputEl || footer.querySelector('button'))?.focus();
      if (inputEl) inputEl.select();
    });
  }

  /** Reply to the driver's frontcall-return WAITFOREVENT. The C side
   *  (ui_json/uilib/comms.c) classifies the response by ID:"FRONTCALLRETURN"
   *  and requires exactly EXPECT SVS values. */
  private sendFrontCallResult(envelopeId: string, result: any[]): void {
    const syncValues: any[] = [];
    for (const val of result) {
      const valAsString = typeof val === 'string' ? val : JSON.stringify(val);
      syncValues.push({ FN: '', FT: '0', T: '0', Value: valAsString });
    }

    const response = {
      ENVELOPEID: envelopeId,
      ID: 'FRONTCALLRETURN',
      SVS: syncValues
    };

    if (this.socketService) {
      this.socketService.emit('trigger', response);
    }
  }
}
