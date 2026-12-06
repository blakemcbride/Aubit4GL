import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { CommandUtils } from '../shared/utils/command.utils';
import { ApplicationService } from '../core/application.service';
import { attrToStyle } from '../shared/utils/attr.utils';
import { log } from '../shared/utils/log';

/**
 * ERROR Command Handler
 *
 * TUI mode is the source of truth: ERROR shows a message on the error line
 * that REMAINS until the next key press (or until an empty ERROR call clears
 * it). It is non-blocking — the program continues immediately (e.g. fgldemo's
 * `ERROR "Customer data entered"` while a Many-add loop re-opens the INPUT
 * underneath).
 *
 * ExtJS additionally offered a configurable dialog mode. That is preserved as
 * an opt-in: set window.A4GL_ERROR_DIALOG = true (or localStorage
 * 'A4GL_ERROR_DIALOG'='1') to show a modal dialog instead of the error line.
 */
export class ErrorHandler implements CommandHandler {
  private appService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.appService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[ErrorHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const data = CommandUtils.getAttr(command, 'DATA') || '';
    if (log.debugOn) log.debug('[ErrorHandler] Error line:', JSON.stringify(data));

    const windowName = app.currentWindow;

    if (this.dialogMode()) {
      if (data) this.showErrorDialog(data);
      return;
    }

    if (!this.appService || !windowName) return;

    // Empty ERROR call clears the error line.
    if (!data) {
      this.appService.setWindowError(app, windowName, '');
      return;
    }

    this.appService.setWindowError(app, windowName, data, attrToStyle(CommandUtils.getAttr(command, 'ATTRIBUTE')));

    // Persist until the next key press / click (traditional behaviour), then
    // clear. Deferred registration so the very interaction that produced this
    // error doesn't immediately dismiss it.
    const clear = () => {
      const win = app.windows.get(windowName);
      if (win && win.errorText === data) {
        this.appService!.setWindowError(app, windowName, '');
      }
      document.removeEventListener('keydown', clear, true);
      document.removeEventListener('mousedown', clear, true);
    };
    setTimeout(() => {
      document.addEventListener('keydown', clear, true);
      document.addEventListener('mousedown', clear, true);
    }, 0);
  }

  private dialogMode(): boolean {
    try {
      if ((window as any).A4GL_ERROR_DIALOG) return true;
      return localStorage.getItem('A4GL_ERROR_DIALOG') === '1';
    } catch {
      return false;
    }
  }

  private showErrorDialog(message: string): void {
    const overlay = document.createElement('div');
    overlay.style.cssText =
      'position:fixed;inset:0;background:rgba(0,0,0,0.4);z-index:10001';
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.style.cssText =
      'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);' +
      'background:#fff;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,0.3);' +
      'min-width:300px;max-width:520px;z-index:10002;overflow:hidden;' +
      'font-family:Roboto,sans-serif';
    dialog.innerHTML =
      '<div style="background:#d32f2f;color:#fff;padding:12px 16px;font-weight:600">Error</div>' +
      '<div style="padding:20px;color:#333;white-space:pre-wrap"></div>' +
      '<div style="padding:12px 16px;background:#f5f5f5;text-align:right">' +
      '<button style="padding:6px 16px;background:#d32f2f;color:#fff;border:none;border-radius:4px;cursor:pointer">Close</button></div>';
    (dialog.querySelector('div:nth-child(2)') as HTMLElement).textContent = message;
    const close = () => { dialog.remove(); overlay.remove(); };
    overlay.onclick = close;
    (dialog.querySelector('button') as HTMLButtonElement).onclick = close;
    document.body.appendChild(overlay);
    document.body.appendChild(dialog);
    (dialog.querySelector('button') as HTMLButtonElement).focus();
  }
}
