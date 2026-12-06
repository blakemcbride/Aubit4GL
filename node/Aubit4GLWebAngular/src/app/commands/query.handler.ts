import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { log } from '../shared/utils/log';

/**
 * QUERY Command Handler
 * 
 * Query/popup dialog with options.
 * Similar to WinQuestion but with more options.
 * 
 * Command Format:
 * {
 *   type: 'QUERY',
 *   title: string,          // Dialog title
 *   text: string,           // Query text
 *   options: array,         // Option list
 *   default: number,        // Default option
 *   pos: object,            // Position {x, y}
 *   icon: string            // Icon type
 * }
 * 
 * ExtJS Reference: Commands/Query.js (~35 lines)
 */
export class QueryHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[QueryHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const title = command.attributes?.['title'] || command.attributes?.['TITLE'] || 'Query';
    const text = command.attributes?.['text'] || command.attributes?.['TEXT'];
    const options = command.attributes?.['options'] || command.attributes?.['OPTIONS'] || [];
    const defaultOption = command.attributes?.['default'] || command.attributes?.['DEFAULT'] || 0;
    const pos = command.attributes?.['pos'] || command.attributes?.['POS'] || { x: 0, y: 0 };
    const icon = command.attributes?.['icon'] || command.attributes?.['ICON'] || 'info';

    log.debug('[QueryHandler] QUERY command received:', {
      title,
      text,
      options,
      defaultOption,
      pos,
      icon
    });

    this.showQueryDialog(title, text, options, defaultOption, pos, icon, app);
  }

  private showQueryDialog(
    title: string,
    text: string,
    options: string[],
    defaultOption: number,
    pos: any,
    icon: string,
    app: Application
  ): void {
    // Create overlay
    const overlay = document.createElement('div');
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0,0,0,0.5);
      z-index: 9998;
    `;
    document.body.appendChild(overlay);

    // Create dialog
    const dialogDiv = document.createElement('div');
    const x = pos.x || (window.innerWidth / 2 - 200);
    const y = pos.y || (window.innerHeight / 2 - 150);

    dialogDiv.style.cssText = `
      position: fixed;
      top: ${y}px;
      left: ${x}px;
      background: white;
      border: 1px solid #ccc;
      border-radius: 4px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.3);
      min-width: 350px;
      z-index: 9999;
      padding: 0;
      display: flex;
      flex-direction: column;
    `;

    // Header
    const header = document.createElement('div');
    header.style.cssText = `
      padding: 12px 16px;
      border-bottom: 1px solid #eee;
      font-weight: bold;
      background: #f9f9f9;
    `;
    header.textContent = title;

    // Content
    const content = document.createElement('div');
    content.style.cssText = `
      padding: 16px;
      line-height: 1.6;
    `;
    content.textContent = text;

    // Options list
    const optionsList = document.createElement('div');
    optionsList.style.cssText = `
      padding: 8px 16px;
      border-top: 1px solid #eee;
      max-height: 200px;
      overflow-y: auto;
    `;

    const closeDialog = () => {
      document.body.removeChild(dialogDiv);
      document.body.removeChild(overlay);
    };

    options.forEach((option, idx) => {
      const optionDiv = document.createElement('div');
      optionDiv.style.cssText = `
        padding: 8px;
        border-radius: 4px;
        cursor: pointer;
        background: ${idx === defaultOption ? '#e3f2fd' : 'transparent'};
        border: 1px solid ${idx === defaultOption ? '#2196f3' : 'transparent'};
        margin-bottom: 4px;
      `;
      optionDiv.textContent = option;

      optionDiv.onmouseover = () => {
        optionDiv.style.background = '#f5f5f5';
      };
      optionDiv.onmouseout = () => {
        optionDiv.style.background = idx === defaultOption ? '#e3f2fd' : 'transparent';
      };

      optionDiv.onclick = () => {
        log.debug('[QueryHandler] Option selected:', option);
        closeDialog();
        this.sendResponse(app, {
          ID: 'QUERY_' + idx,
          option: idx,
          text: option
        });
      };

      optionsList.appendChild(optionDiv);
    });

    // Button bar
    const buttonBar = document.createElement('div');
    buttonBar.style.cssText = `
      padding: 12px 16px;
      border-top: 1px solid #eee;
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    `;

    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Cancel';
    cancelBtn.style.cssText = `
      padding: 6px 16px;
      background: #f0f0f0;
      border: 1px solid #ccc;
      border-radius: 4px;
      cursor: pointer;
    `;
    cancelBtn.onclick = () => {
      closeDialog();
      this.sendResponse(app, { ID: 'QUERY_CANCEL' });
    };
    buttonBar.appendChild(cancelBtn);

    // Assemble dialog
    dialogDiv.appendChild(header);
    dialogDiv.appendChild(content);
    dialogDiv.appendChild(optionsList);
    dialogDiv.appendChild(buttonBar);
    document.body.appendChild(dialogDiv);

    log.debug('[QueryHandler] Query dialog displayed');
  }

  private sendResponse(app: Application, response: any): void {
    if (this.socketService) {
      const packet = {
        ENVELOPEID: '0',
        INFIELD: '',
        LASTKEY: '',
        SVS: [],
        ...response
      };
      this.socketService.emit('trigger', packet);
    }
  }
}
