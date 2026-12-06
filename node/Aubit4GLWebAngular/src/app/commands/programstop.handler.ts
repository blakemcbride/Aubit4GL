import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { ApplicationService } from '../core/application.service';
import { CommandUtils } from '../shared/utils/command.utils';
import { log } from '../shared/utils/log';

/**
 * PROGRAMSTOP Command Handler
 * 
 * Terminates the program and cleans up resources.
 * 
 * Command structure from server:
 * <PROGRAMSTOP EXITCODE="0" />
 */
export class ProgramstopHandler implements CommandHandler {
  private socketService?: SocketService;
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService as any) as ApplicationService;
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ProgramstopHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    log.debug('[ProgramstopHandler] Handling PROGRAMSTOP command:', command);

    const exitCode = CommandUtils.getInt(command, 'EXITCODE', -1);

    // Check multiple attribute names for message/data
    const data = CommandUtils.getAttr(command, 'DATA') ||
      CommandUtils.getAttr(command, 'LINE');

    // PROGRAMSTOP rarely carries text; the program's DISPLAY output is the useful part
    const message = data || (app.stdoutBuffer || []).map(l => l.content).join('\n');

    log.debug('[ProgramstopHandler] Program stopping with exit code:', exitCode);

    // Close any open windows for this application
    this.closeApplicationWindows(app);

    // Show exit message to user
    this.showExitMessage(app, exitCode, message);

    // Clean up any remaining resources
    this.cleanupApplication(app);

    // Tell the workspace its windows are gone (otherwise the stale form stays on screen)
    app.windowStack = [];
    this.applicationService?.notifyWindowsChanged();

    // Mark app as stopping
    app.options.debug = false;
  }

  /**
   * Close all windows belonging to this application
   */
  private closeApplicationWindows(app: Application): void {
    log.debug('[ProgramstopHandler] Closing windows for application:', app.execGuid);

    // Close the main screen window
    const mainWindow = document.querySelector('[data-window-name="_screen"]');
    if (mainWindow) {
      mainWindow.remove();
    }

    // Close any other window elements
    for (const [windowName, windowState] of app.windows) {
      const windowElement = document.querySelector(`[data-window-name="${windowName}"]`);
      if (windowElement) {
        windowElement.remove();
        log.debug('[ProgramstopHandler] Closed window:', windowName);
      }
    }

    app.windows.clear();
    app.windowStack = [];
    app.currentWindow = null;
  }

  /**
   * Display exit message to user
   */
  private showExitMessage(app: Application, exitCode: number, data: string): void {
    log.debug('[ProgramstopHandler] Showing exit message. Exit code:', exitCode);

    const title = `Program stopped - exit code: ${exitCode}`;
    const message = data || '(no output)';  // data already holds the DISPLAY output when present

    // Show an alert to the user
    const dialogDiv = document.createElement('div');
    dialogDiv.setAttribute('data-dialog', 'programstop');
    dialogDiv.setAttribute('role', 'dialog');
    dialogDiv.setAttribute('aria-modal', 'true');
    dialogDiv.setAttribute('aria-label', title);
    dialogDiv.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background-color: #f0f0f0;
      border: 2px solid #333;
      padding: 20px;
      border-radius: 5px;
      z-index: 10000;
      max-width: 600px;
      max-height: 400px;
      overflow: auto;
      font-family: Arial, sans-serif;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
    `;

    const titleElement = document.createElement('h2');
    titleElement.textContent = title;
    titleElement.style.cssText = 'margin-top: 0; color: #d32f2f;';
    dialogDiv.appendChild(titleElement);

    const messageElement = document.createElement('p');
    messageElement.textContent = message;
    messageElement.style.cssText = 'color: #333; white-space: pre-wrap; word-wrap: break-word;';
    dialogDiv.appendChild(messageElement);

    const buttonElement = document.createElement('button');
    buttonElement.textContent = 'OK';
    buttonElement.style.cssText = `
      background-color: #2196F3;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
      margin-top: 10px;
    `;
    buttonElement.onclick = () => {
      dialogDiv.remove();
      // Optionally reload page or navigate to home
      log.debug('[ProgramstopHandler] User acknowledged program stop');
    };
    dialogDiv.appendChild(buttonElement);

    // Modal behaviour: focus the OK button, keep Tab inside, Escape/Enter close it
    dialogDiv.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Tab') { e.preventDefault(); buttonElement.focus(); }
      if (e.key === 'Escape') { e.preventDefault(); buttonElement.click(); }
    });
    document.body.appendChild(dialogDiv);
    buttonElement.focus();
  }

  /**
   * Clean up application resources
   */
  private cleanupApplication(app: Application): void {
    log.debug('[ProgramstopHandler] Cleaning up application:', app.execGuid);

    // Clear forms
    app.forms.clear();

    // Clear contexts
    app.contexts.clear();

    // Clear windows
    app.windows.clear();

    // stdoutBuffer is deliberately kept: the workspace Output panel still shows it

    // Clear displayed text
    if (app.displayedText) {
      app.displayedText = [];
    }

    log.debug('[ProgramstopHandler] Application cleanup complete');
  }
}
