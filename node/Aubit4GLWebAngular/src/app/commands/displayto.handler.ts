import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { attrToStyle } from '../shared/utils/attr.utils';
import { applyFormat } from '../shared/utils/field-attrs.utils';
import { log } from '../shared/utils/log';

/**
 * DISPLAYTO Command Handler
 *
 * Server emits (from json.c lines 564-624):
 *   { type:"DISPLAYTO", ATTRIBUTE:n,
 *     Fields:[{Name:"fieldname"},...],
 *     Values:[{TYPE:n, Text:"value"},...] }
 *
 * Fields and Values arrays correspond positionally.
 * Nulls may appear as sentinels — skip them.
 * Values are written via ApplicationService (triggers Angular CD) and DOM fallback.
 */
export class DisplaytoHandler implements CommandHandler {
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService as any) as ApplicationService;
    } catch (e) {
      console.warn('[DisplaytoHandler] ApplicationService not available:', e);
    }
    try {
    } catch (e) {
      console.warn('[DisplaytoHandler] AttributeService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const cmd = command as any;

    // Fields array: [{Name:"fieldname"}]
    const fields: any[] = cmd.Fields ?? cmd.fields ?? cmd.attributes?.['Fields'] ?? [];
    // Values array: [{TYPE:n, Text:"value"}]
    const values: any[] = cmd.Values ?? cmd.values ?? cmd.attributes?.['Values'] ?? [];
    const globalAttr = parseInt(cmd.ATTRIBUTE ?? cmd.attribute ?? '0', 10);

    const windowName = app.currentWindow || 'screen';

    // Expand record wildcards (e.g. "orders.*" -> order_num, order_date, ...)
    // so the positional Values line up. fgldemo get_order does
    // DISPLAY p_orders.* TO orders.* this way.
    const fieldNames: string[] = [];
    for (const f of fields) {
      if (f == null) continue;
      const nm: string = f.Name ?? f.name ?? '';
      if (!nm) continue;
      if (nm.endsWith('.*') && this.applicationService) {
        const expanded = this.applicationService.expandRecordWildcard(app, windowName, nm);
        if (expanded.length) { fieldNames.push(...expanded); continue; }
      }
      fieldNames.push(nm);
    }

    const count = Math.min(fieldNames.length, values.length);
    log.debug('[DisplaytoHandler] Setting', count, 'fields:', fieldNames.slice(0, count).join(','));

    // The display attribute (colour) is the command-level ATTRIBUTE; each
    // value's TYPE is its SQL data type (2=int, 7=date, 8=money, 0=char) — NOT
    // a colour. (Misusing TYPE here painted the order fields black.)
    const style = attrToStyle(globalAttr);

    for (let i = 0; i < count; i++) {
      const v = values[i];
      if (v == null) continue;
      const fieldName = fieldNames[i];

      let value: string = String(v.Text ?? v.text ?? v.Value ?? v.value ?? '');
      // FORMAT attribute (numeric picture) applies to what DISPLAY puts in the field
      value = applyFormat(value, this.applicationService?.findFormField(app, windowName, fieldName)?.widget?.format);

      // ApplicationService path (Angular reactive)
      if (this.applicationService) {
        this.applicationService.setFormFieldValue(app, windowName, fieldName, value);
        // colour etc. is state on the field, not a DOM poke (survives re-render)
        this.applicationService.setFieldAttr(app, windowName, fieldName, style);
      }

      // DOM fallback (for non-reactive components)
      const el = (
        document.querySelector(`[data-field-name="${fieldName}"]`) ??
        document.querySelector(`[name="${fieldName}"]`) ??
        document.getElementById(fieldName)
      ) as HTMLInputElement | null;

      if (el) {
        el.value = value;
      }
    }

    if (this.applicationService && count > 0) {
      this.applicationService.notifyWindowsChanged();
    }

    log.debug('[DisplaytoHandler] Done');
  }
}
