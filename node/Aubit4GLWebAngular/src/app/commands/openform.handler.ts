import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command } from '../shared/models';
import { Injector } from '@angular/core';
import { FormParserService } from '../features/forms/form-parser.service';
import { log } from '../shared/utils/log';

/**
 * OPENFORM Command Handler
 * 
 * Opens and parses a 4GL form definition.
 * JSON mode sends: { type:"OPENFORM", formname:"...", source:"...",
 *   xmlform: { Name:"...", File:"...", Data:["base64chunk1","base64chunk2",...,null] } }
 * The Data array entries (excluding null) are concatenated to form a base64 string
 * which decodes to JSON form definition.
 */
export class OpenformHandler implements CommandHandler {
  private formParser!: FormParserService;

  init(injector: Injector): void {
    this.formParser = injector.get(FormParserService);
  }

  async handle(app: Application, command: Command): Promise<void> {
    let formDataStr = '';
    const attrs: any = command.attributes || command;

    // Real JSON-driver payload (verified live):
    //   { type:"OPENFORM", FORMNAME:"customer", SOURCE:"custform",
    //     Form: { Name:"...", File:"...", Data:["b64chunk",...,null] } }
    // Normalise the form object under the legacy 'xmlform' key so the
    // extraction logic below handles every variant.
    if (!attrs['xmlform']) {
      const formObj = attrs['Form'] ?? attrs['FORM'] ?? (command as any).Form;
      if (formObj) {
        attrs['xmlform'] = formObj;
      }
    }

    // 1. Extract form data string
    if (attrs['data'] && typeof attrs['data'] === 'string') {
      // "data" is a JSON string wrapping the form (ExtJS JSON mode)
      try {
        const wrapper = JSON.parse(attrs['data']);
        if (Array.isArray(wrapper.Data)) {
          formDataStr = wrapper.Data.filter((d: any) => d !== null).join('');
        } else {
          formDataStr = wrapper.Data;
        }
      } catch (e) {
        console.error('[OpenformHandler] Failed to parse data attribute:', e);
        return;
      }
    } else if (attrs['xmlform']) {
      // xmlform is an object: { Name:"...", File:"...", Data:["base64chunk",...,null] }
      const xmlData = attrs['xmlform'];
      let base64Str = '';
      if (xmlData && typeof xmlData === 'object') {
        if (Array.isArray(xmlData.Data)) {
          // Filter out null entries and join base64 chunks
          base64Str = xmlData.Data.filter((d: any) => d !== null).join('');
        } else if (typeof xmlData.Data === 'string') {
          base64Str = xmlData.Data;
        } else if (Array.isArray(xmlData.data)) {
          // lowercase 'data' variant
          base64Str = xmlData.data.filter((d: any) => d !== null).join('');
        } else if (typeof xmlData.data === 'string') {
          base64Str = xmlData.data;
        }
      } else if (typeof xmlData === 'string') {
        base64Str = xmlData;
      }

      if (base64Str) {
        try {
          // Base64-decode to get JSON form definition
          formDataStr = atob(base64Str);
        } catch (e) {
          console.error('[OpenformHandler] Base64 decode failed:', e);
          // Maybe it's already plain JSON?
          formDataStr = base64Str;
        }
      }
    }

    if (!formDataStr) {
      console.error('[OpenformHandler] No form data found. Command keys:', Object.keys(attrs));
      return;
    }

    // 2. Parse the form definition
    try {
      let formJson: any;
      if (formDataStr.trim().startsWith('{')) {
        formJson = JSON.parse(formDataStr);
      } else {
        console.warn('[OpenformHandler] Non-JSON form data. Content start:', formDataStr.substring(0, 50));
        return;
      }

      // 3. Use FormParserService to create definition
      const formDef = this.formParser.parseFormDefinition(formJson);

      // Override name if provided in command attributes — DISPLAYFORM looks
      // the form up by this name (driver sends FORMNAME:"customer" while the
      // parsed definition is named after the file, e.g. "custform")
      const cmdFormName = attrs['FORMNAME'] ?? attrs['formname'];
      if (cmdFormName) {
        formDef.name = cmdFormName;
      }

      // 4. Store in application
      if (!app.forms) app.forms = new Map();
      app.forms.set(formDef.name, formDef);

      log.debug(`[OpenformHandler] Loaded form '${formDef.name}' with ${formDef.fields.length} fields`);

    } catch (e) {
      console.error('[OpenformHandler] Error parsing form definition:', e);
      console.error('[OpenformHandler] Form data start:', formDataStr.substring(0, 200));
    }
  }
}
