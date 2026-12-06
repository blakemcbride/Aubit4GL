import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { SetHelpFileHandler } from './sethelpfile.handler';
import { log } from '../shared/utils/log';

/**
 * SHOWHELP Command Handler
 * 
 * Display help dialog with help file content.
 * Uses help file prefix set by SETHELPFILE command.
 * 
 * Command Format:
 * {
 *   type: 'SHOWHELP',
 *   helpid: string          // Help topic ID
 * }
 * 
 * ExtJS Reference: Commands/ShowHelp.js (~30 lines)
 */
export class ShowHelpHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[ShowHelpHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const helpid = command.attributes?.['helpid'] || command.attributes?.['HELPID'];

    log.debug('[ShowHelpHandler] SHOWHELP command received:', {
      helpid
    });

    if (!helpid) {
      console.warn('[ShowHelpHandler] No help ID provided');
      return;
    }

    // Get help file prefix from SetHelpFile handler
    const helpFilePrefix = SetHelpFileHandler.getHelpFilePrefix();
    const helpUrl = `/${helpFilePrefix}/${helpid}.html`;

    log.debug('[ShowHelpHandler] Loading help from:', helpUrl);

    // Create help dialog window
    this.createHelpWindow(helpUrl, helpid);
  }

  private createHelpWindow(url: string, title: string): void {
    // Note: In Angular, we would typically use a component and modal service
    // This is a simplified implementation using native browser features
    
    // Create container for help dialog
    const dialogDiv = document.createElement('div');
    dialogDiv.style.cssText = `
      position: fixed;
      top: 10px;
      left: 10px;
      width: 600px;
      height: 300px;
      background: white;
      border: 1px solid #ccc;
      border-radius: 4px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
      display: flex;
      flex-direction: column;
      z-index: 10000;
    `;

    // Create title bar
    const titleBar = document.createElement('div');
    titleBar.style.cssText = `
      padding: 10px;
      border-bottom: 1px solid #ccc;
      background: #f5f5f5;
      font-weight: bold;
      display: flex;
      justify-content: space-between;
      align-items: center;
    `;
    titleBar.textContent = 'Application Help: ' + title;

    // Create close button
    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕';
    closeBtn.style.cssText = `
      background: none;
      border: none;
      cursor: pointer;
      font-size: 18px;
      padding: 0;
      width: 20px;
      height: 20px;
    `;
    closeBtn.onclick = () => {
      document.body.removeChild(dialogDiv);
    };
    titleBar.appendChild(closeBtn);

    // Create content area
    const contentArea = document.createElement('iframe');
    contentArea.src = url;
    contentArea.style.cssText = `
      flex: 1;
      border: none;
      padding: 0;
      margin: 0;
    `;

    // Create button bar
    const buttonBar = document.createElement('div');
    buttonBar.style.cssText = `
      padding: 10px;
      border-top: 1px solid #ccc;
      background: #f5f5f5;
      text-align: right;
    `;

    const okBtn = document.createElement('button');
    okBtn.textContent = 'OK';
    okBtn.style.cssText = `
      padding: 6px 16px;
      background: #007bff;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
    `;
    okBtn.onclick = () => {
      document.body.removeChild(dialogDiv);
    };
    buttonBar.appendChild(okBtn);

    // Assemble dialog
    dialogDiv.appendChild(titleBar);
    dialogDiv.appendChild(contentArea);
    dialogDiv.appendChild(buttonBar);

    // Add to body
    document.body.appendChild(dialogDiv);

    log.debug('[ShowHelpHandler] Help window created');
  }
}
