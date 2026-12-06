import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { CommandUtils } from '../shared/utils/command.utils';
import { log } from '../shared/utils/log';

/**
 * MESSAGE_BOX Command Handler
 * 
 * Extended message dialog with multiple options and styling.
 * Similar to MESSAGE but with more configuration options.
 * 
 * Command Format:
 * {
 *   type: 'MESSAGE_BOX',
 *   title: string,          // Dialog title
 *   message: string,        // Message text
 *   buttons: array,         // Button labels
 *   icon: string,           // Icon type (info, warning, error, etc)
 *   modal: boolean,         // Modal dialog flag
 *   default: number         // Default button index
 * }
 */
export class MessageBoxHandler implements CommandHandler {

  private socketService?: SocketService;

  init(injector: Injector): void {
    try {
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[MessageBoxHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const title = CommandUtils.getAttr(command, 'TITLE', 'Message');
    const message = CommandUtils.getAttr(command, 'MESSAGE') || CommandUtils.getAttr(command, 'DATA');
    let buttonsStr = CommandUtils.getAttr(command, 'BUTTONS');
    const buttons = buttonsStr ? (buttonsStr.includes(',') ? buttonsStr.split(',') : [buttonsStr]) : ['OK'];

    // Check if buttons is actually an array in command object
    const rawButtons = (command.attributes as any)?.['buttons'] || (command as any)?.['buttons'];
    if (Array.isArray(rawButtons)) {
      buttons.length = 0;
      buttons.push(...rawButtons);
    }

    const icon = CommandUtils.getAttr(command, 'ICON', 'info');
    const modalAttr = CommandUtils.getAttr(command, 'MODAL');
    const modal = modalAttr !== 'false' && modalAttr !== '0'; // default true

    const defaultBtn = CommandUtils.getInt(command, 'DEFAULT', 0);

    log.debug('[MessageBoxHandler] MESSAGE_BOX command received:', {
      title,
      message,
      buttons,
      icon,
      modal,
      defaultBtn
    });

    this.showMessageBox(title, message, buttons, icon, modal, defaultBtn, app);
  }

  private showMessageBox(
    title: string,
    message: string,
    buttons: string[],
    icon: string,
    modal: boolean,
    defaultBtn: number,
    app: Application
  ): void {
    // Create overlay if modal
    let overlay: HTMLElement | null = null;
    if (modal) {
      overlay = document.createElement('div');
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
    }

    // Create dialog
    const dialogDiv = document.createElement('div');
    dialogDiv.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      border: 1px solid #ccc;
      border-radius: 4px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.3);
      min-width: 300px;
      max-width: 600px;
      z-index: 9999;
      padding: 0;
      display: flex;
      flex-direction: column;
    `;

    // Header with icon and title
    const header = document.createElement('div');
    header.style.cssText = `
      padding: 16px;
      border-bottom: 1px solid #eee;
      display: flex;
      align-items: center;
      gap: 12px;
    `;

    const iconSpan = document.createElement('span');
    iconSpan.style.cssText = `
      font-size: 24px;
      min-width: 32px;
    `;

    // Set icon based on type
    switch (icon.toLowerCase()) {
      case 'warning':
        iconSpan.textContent = '⚠️';
        break;
      case 'error':
        iconSpan.textContent = '❌';
        break;
      case 'success':
        iconSpan.textContent = '✅';
        break;
      default:
        iconSpan.textContent = 'ℹ️';
    }

    const titleSpan = document.createElement('span');
    titleSpan.textContent = title;
    titleSpan.style.cssText = 'font-weight: bold; font-size: 16px;';
    header.appendChild(iconSpan);
    header.appendChild(titleSpan);

    // Message content
    const content = document.createElement('div');
    content.style.cssText = `
      padding: 16px;
      flex: 1;
      line-height: 1.5;
      white-space: pre-wrap;
      word-wrap: break-word;
    `;
    content.textContent = message;

    // Button bar
    const buttonBar = document.createElement('div');
    buttonBar.style.cssText = `
      padding: 12px 16px;
      border-top: 1px solid #eee;
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    `;

    const closeDialog = () => {
      document.body.removeChild(dialogDiv);
      if (overlay) {
        document.body.removeChild(overlay);
      }
    };

    // Create buttons
    buttons.forEach((btnText, idx) => {
      const btn = document.createElement('button');
      btn.textContent = btnText;
      btn.style.cssText = `
        padding: 6px 16px;
        background: ${idx === defaultBtn ? '#007bff' : '#f0f0f0'};
        color: ${idx === defaultBtn ? 'white' : 'black'};
        border: 1px solid #ccc;
        border-radius: 4px;
        cursor: pointer;
        font-size: 14px;
      `;
      btn.onmouseover = () => {
        btn.style.background = idx === defaultBtn ? '#0056b3' : '#e0e0e0';
      };
      btn.onmouseout = () => {
        btn.style.background = idx === defaultBtn ? '#007bff' : '#f0f0f0';
      };
      btn.onclick = () => {
        log.debug('[MessageBoxHandler] Button clicked:', btnText);
        closeDialog();
        // Send response back to application
        this.sendResponse(app, {
          ID: 'MESSAGEBOX_' + idx,
          button: idx,
          text: btnText
        });
      };
      buttonBar.appendChild(btn);
    });

    // Assemble dialog
    dialogDiv.appendChild(header);
    dialogDiv.appendChild(content);
    dialogDiv.appendChild(buttonBar);
    document.body.appendChild(dialogDiv);

    log.debug('[MessageBoxHandler] Message box displayed');
  }

  private sendResponse(app: Application, response: any): void {
    if (this.socketService) {
      this.socketService.sendTriggered({
        ENVELOPEID: '0',
        ID: 'RETURN',
        INFIELD: '',
        LASTKEY: '',
        SVS: [],
        ...response
      });
    }
  }
}
