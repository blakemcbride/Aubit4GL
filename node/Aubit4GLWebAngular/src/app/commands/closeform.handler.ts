import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { SocketService } from '../core/socket.service';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * CLOSEFORM Command Handler
 * 
 * Removes a form from the current window.
 * Clears the form definition from the application's form registry.
 * Cleans up associated fields and event listeners.
 * 
 * Command Format:
 * {
 *   type: 'CLOSEFORM',
 *   formname: 'formname'  // Name of form to close
 * }
 * 
 * Behavior:
 * - Removes form from DOM
 * - Deletes form definition from app.forms map
 * - Clears field values and listeners
 * - Updates window state (removes form reference)
 * - Fires cleanup/destroy events if available
 * 
 * Form lifecycle:
 * 1. OPENFORM - loads form definition
 * 2. SETFIELDS - populates field values
 * 3. INPUT/MENU - user interaction
 * 4. CLOSEFORM - cleanup and removal
 * 
 * Typical sequence:
 * - OPENFORM "myform"         // Load form
 * - SETFIELDS                 // Populate values
 * - INPUT fieldlist events    // Wait for user input
 * - READFIELDS                // Get updated values
 * - CLOSEFORM "myform"        // Cleanup (repeat for next form)
 * 
 * ExtJS Reference: Commands/CloseForm.js
 */
export class CloseformHandler implements CommandHandler {

  private socketService?: SocketService;
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService as any) as ApplicationService;
      this.socketService = injector.get(SocketService as any) as SocketService;
    } catch (e) {
      console.warn('[CloseformHandler] SocketService not available via injector:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const formName = command.attributes?.['formname'] || command.attributes?.['FORMNAME'];

    if (!formName) {
      console.warn('[CloseformHandler] No form name specified');
      return;
    }

    log.debug('[CloseformHandler] Closing form:', formName);

    // The form is rendered from window state: take it off every window showing it
    this.applicationService?.removeFormFromWindows(app, formName);

    // Verify form exists
    if (!app.forms || !app.forms.has(formName)) {
      console.warn('[CloseformHandler] Form not found:', formName);
      return;
    }

    // Get form definition before deletion
    const formDef = app.forms.get(formName);

    // Remove form from DOM
    this.removeFormFromDOM(formName, formDef);

    // Clean up field listeners and references
    if (formDef?.fields) {
      for (const field of formDef.fields) {
        this.cleanupField(field, formName);
      }
    }

    // Remove form from registry
    app.forms.delete(formName);

    // Update window state
    if (app.currentWindow && app.windows) {
      const windowState = app.windows.get(app.currentWindow);
      if (windowState && windowState.formName === formName) {
        windowState.formName = undefined;
      }
    }

    log.debug('[CloseformHandler] Form closed successfully:', formName);
  }

  /**
   * Remove form DOM elements
   */
  private removeFormFromDOM(formName: string, formDef: any): void {
    // Find form container in DOM
    // Forms are typically rendered in the current window
    const formContainer = document.getElementById(`form-${formName}`);
    
    if (formContainer) {
      formContainer.remove();
      return;
    }

    // If form not directly found, look for form elements within current window
    const formElements = document.querySelectorAll(
      `[data-form-name="${formName}"], [data-form="${formName}"]`
    );

    Array.from(formElements).forEach((element) => {
      element.remove();
    });

    // Also remove any input fields associated with form fields
    if (formDef?.fields) {
      for (const field of formDef.fields) {
        const inputEl = document.querySelector(
          `[name="${field.name}"], [data-field-name="${field.name}"]`
        );
        if (inputEl) {
          inputEl.remove();
        }
      }
    }

    log.debug('[CloseformHandler] Form DOM elements removed:', formName);
  }

  /**
   * Clean up field listeners and references
   */
  private cleanupField(field: any, formName: string): void {
    // Find input element
    const inputEl = document.querySelector(
      `[name="${field.name}"], [data-field-name="${field.name}"]`
    ) as HTMLElement;

    if (!inputEl) return;

    // Remove event listeners (if we added any)
    // Note: Angular handles cleanup automatically in most cases
    
    // Remove data attributes
    if (inputEl instanceof HTMLInputElement || 
        inputEl instanceof HTMLTextAreaElement ||
        inputEl instanceof HTMLSelectElement) {
      inputEl.removeAttribute('data-form-name');
      inputEl.removeAttribute('data-field-name');
      inputEl.removeAttribute('data-original-value');
    }

    // Clear any validation errors
    inputEl.classList.remove('ng-invalid', 'ng-invalid-required', 'ng-invalid-type');
    
    // Reset style if we applied field attributes
    inputEl.classList.remove(
      'field-reverse',
      'field-bold',
      'field-underline',
      'field-blink',
      'field-black',
      'field-red',
      'field-green',
      'field-yellow',
      'field-blue',
      'field-magenta',
      'field-cyan',
      'field-white'
    );

    // Reset inline styles
    if (inputEl instanceof HTMLElement) {
      inputEl.style.backgroundColor = '';
      inputEl.style.color = '';
      inputEl.style.fontWeight = '';
      inputEl.style.textDecoration = '';
      inputEl.style.animation = '';
    }

    log.debug('[CloseformHandler] Field cleaned up:', field.name);
  }
}
