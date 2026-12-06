import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { AttributeService } from '../core/attribute.service';

/**
 * SETFIELDS Command Handler
 *
 * Note: UILIB_A4GL_set_fields() in json.c is a stub (returns 1, emits nothing).
 * This handler is kept for completeness but will rarely be called.
 *
 * Real field-value delivery is done via DISPLAYTO which emits:
 *   { type:"DISPLAYTO", ATTRIBUTE:n,
 *     Fields:[{Name:"fieldname"},...],
 *     Values:[{TYPE:n, Text:"value"},...] }
 *
 * For any SETFIELDS payload that does arrive, we look for:
 *   VS: [{Name/FN, Value/Text, ATTR}]  (tolerant of multiple key conventions)
 *
 * Values are written via ApplicationService where possible.
 */
export class SetfieldsHandler implements CommandHandler {
  private applicationService?: ApplicationService;
  private attributeService?: AttributeService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService as any) as ApplicationService;
    } catch (e) {
      console.warn('[SetfieldsHandler] ApplicationService not available:', e);
    }
    try {
      this.attributeService = injector.get(AttributeService as any) as AttributeService;
    } catch (e) {
      console.warn('[SetfieldsHandler] AttributeService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;

    // Support VS (legacy) and also Fields+Values (DISPLAYTO-like, if ever routed here)
    const vs: any[] = cmd.VS ?? cmd.vs ?? cmd.attributes?.['VS'] ?? [];

    // Also handle Fields/Values pairing (same shape as DISPLAYTO)
    const fields: any[] = cmd.Fields ?? cmd.fields ?? [];
    const values: any[] = cmd.Values ?? cmd.values ?? [];

    const windowName = app.currentWindow || 'screen';

    // Process VS array (legacy format)
    for (const item of vs) {
      if (item == null) continue;
      const fieldName: string = item.Name ?? item.name ?? item.FN ?? item.fn ?? '';
      const value: string = String(item.Value ?? item.value ?? item.Text ?? item.text ?? '');
      const attr = parseInt(item.ATTR ?? item.attr ?? '0', 10);

      if (!fieldName) continue;
      this.setFieldValue(app, windowName, fieldName, value, attr);
    }

    // Process Fields+Values pairing (DISPLAYTO shape)
    const count = Math.min(fields.length, values.length);
    for (let i = 0; i < count; i++) {
      const f = fields[i];
      const v = values[i];
      if (f == null || v == null) continue;
      const fieldName: string = f.Name ?? f.name ?? '';
      const value: string = String(v.Text ?? v.text ?? v.Value ?? v.value ?? '');
      if (!fieldName) continue;
      this.setFieldValue(app, windowName, fieldName, value, 0);
    }
  }

  private setFieldValue(app: Application, windowName: string, fieldName: string, value: string, attr: number): void {
    console.log('[SetfieldsHandler] Set', fieldName, '=', value);

    // Prefer ApplicationService (triggers Angular change detection)
    if (this.applicationService) {
      this.applicationService.setFormFieldValue(app, windowName, fieldName, value);
    }

    // Also update DOM element directly (for non-reactive components)
    const field = this.findField(fieldName);
    if (field) {
      (field as any).value = value;
      field.setAttribute('data-touched', 'false');
      if (attr && this.attributeService) {
        this.attributeService.applyToElement(field as HTMLElement, attr);
      }
    }
  }

  private findField(fieldName: string): Element | null {
    return (
      document.querySelector(`[name="${fieldName}"]`) ??
      document.querySelector(`[data-field-name="${fieldName}"]`) ??
      document.getElementById(fieldName)
    );
  }
}
