import { Injectable } from '@angular/core';
import { FormDefinition, FormField, FormTable, FieldAttributes, FieldValidation } from '../../shared/models';

/**
 * FormParserService
 * 
 * Parses form definitions from XML/JSON and converts them to Angular-compatible structures.
 * Handles 4GL-specific field types and validation rules.
 */
@Injectable({
  providedIn: 'root'
})
export class FormParserService {

  /**
   * Parse form definition from OPENFORM command
   * Extracts field layout, types, and validation rules
   */
  parseFormDefinition(formData: any): FormDefinition {
    const name = formData.name || formData.FORM || 'default';
    const fields: FormField[] = [];
    const tables: FormTable[] = [];

    // Parse field elements from different possible structures
    if (formData.fields) {
      // Direct fields array
      const fieldArray = Array.isArray(formData.fields) ? formData.fields : [formData.fields];
      fieldArray.forEach((field: any, index: number) => {
        fields.push(this.parseField(field, index));
      });
    } else if (formData.layout) {
      // Walk the entire layout tree recursively to find all FormField items
      let fieldIndex = 0;
      for (const layoutItem of formData.layout) {
        this.collectFieldsRecursive(layoutItem, fields, fieldIndex, tables);
        fieldIndex = fields.length;
      }
      // The packer drops a screen array's grid position — recover the start row
      // and per-column x from the column header labels (the label row whose
      // count matches the column count, e.g. orderform's Item No./Stock No./…).
      if (tables.length) this.positionTablesFromLabels(formData.layout, tables);
    }

    // Extract screen dimensions from form data
    const screen = formData.screen || {
      rows: formData.height || 24,
      cols: formData.width || 80,
      formLine: 3,
      menuLine: 1
    };

    return {
      name,
      fields,
      tables,
      screen,
      defaults: formData.defaults,
      // Store raw layout for rendering labels, boxes etc.
      layout: formData.layout,
      records: formData.Records
    };
  }

  /**
   * Recover screen-array grid placement from the column header labels.
   * For each table, find the label row whose label count equals the column
   * count; that row is the header (e.g. Item No./Stock No./… at posY 12), the
   * array starts on the next row, and each column inherits its header's posX.
   */
  private positionTablesFromLabels(layout: any[], tables: FormTable[]): void {
    // gather all labels (posY,posX) across the layout
    const labels: Array<{ posY: number; posX: number }> = [];
    const walk = (n: any) => {
      if (!n) return;
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (typeof n !== 'object') return;
      if (n.type === 'Label') labels.push({ posY: n.posY || 0, posX: n.posX || 0 });
      if (n.items) walk(n.items);
      if (n.children) walk(n.children);
    };
    walk(layout);

    // group label x-positions by row
    const byRow = new Map<number, number[]>();
    for (const l of labels) {
      const arr = byRow.get(l.posY) || [];
      arr.push(l.posX);
      byRow.set(l.posY, arr);
    }

    for (const table of tables) {
      const n = table.columns.length;
      // candidate header rows: exactly n labels
      const candidates = [...byRow.entries()].filter(([, xs]) => xs.length === n);
      if (candidates.length > 0) {
        // pick the lowest such row (headers sit directly above the array)
        candidates.sort((a, b) => a[0] - b[0]);
        const [headerRow, xs] = candidates[candidates.length - 1];
        xs.sort((a, b) => a - b);
        table.startRow = headerRow + 1;
        table.columns.forEach((c, i) => { (c as any).col = xs[i]; });
        continue;
      }
      // No header row to copy from (fgldemo stock_sel is a bare grid of
      // adjacent fields with no labels at all). The form JSON carries no posX
      // for table columns, so without this every column landed at x=0 and the
      // last one painted over the rest. Lay them out left to right from their
      // widths, which is how the .per rows read.
      let x = 0;
      table.columns.forEach((c: any) => {
        c.col = x;
        x += (c.size || c.widget?.width || 10) + 1;
      });
    }
  }

  /**
   * Recursively walk layout tree to collect all FormField items.
   * Layout items can be of type Screen, Grid, VBox, Table — each can contain nested items.
   */
  private collectFieldsRecursive(node: any, fields: FormField[], startIndex: number,
                                 tables?: FormTable[]): void {
    if (!node) return;

    // Screen arrays: collect the Table subtree as a whole — its member
    // FormFields are columns (no usable posX/posY), not scalar fields.
    if (node.type === 'Table') {
      if (tables) {
        const columns: FormField[] = [];
        for (const item of (node.items || [])) {
          // Table column objects carry name/colName directly (no type wrapper);
          // skip nulls and the trailing {type:"last"} sentinel.
          if (item && (item.name || item.colName) && item.type !== 'last') {
            columns.push(this.parseFormFieldItem(item, columns.length));
          }
        }
        tables.push({
          tabName: node.tabName || '',
          pageSize: node.pageSize || 1,
          columns
        });
      }
      return;
    }

    // If this node is a FormField, collect it
    if (node.type === 'FormField') {
      fields.push(this.parseFormFieldItem(node, startIndex + fields.length));
      return;
    }

    // If this node has items, recurse into them
    if (node.items && Array.isArray(node.items)) {
      for (const child of node.items) {
        this.collectFieldsRecursive(child, fields, startIndex, tables);
      }
    }

    // Some nodes may have children instead of items
    if (node.children && Array.isArray(node.children)) {
      for (const child of node.children) {
        this.collectFieldsRecursive(child, fields, startIndex, tables);
      }
    }
  }

  /**
   * Parse a FormField item from the layout items array
   * Structure: { type:"FormField", name:"table.col", colName:"col", fieldId:0,
   *   sqlTabName:"table", sqlType:"CHAR(20)", widget:{type:"Edit", width:20, posY:6, posX:22} }
   */
  private parseFormFieldItem(item: any, index: number): FormField {
    const name = item.name || `field_${index}`;
    const sqlType = (item.sqlType || 'CHAR').toUpperCase();
    const widget = item.widget || {};
    const row = widget.posY || 0;
    const col = widget.posX || 0;
    const size = widget.width || widget.gridWidth || 10;

    return {
      name,
      type: sqlType,
      row,
      col,
      size,
      attributes: {
        isInput: !item.noEntry,
        isRequired: !!item.required,
        isDisplay: !!item.noEntry,
        picture: widget.picture,
        // COMMENTS: shown on the comment (message) line while the field has focus
        comments: (widget.comments ?? item.comments) ? [this.decodeXmlText(String(widget.comments ?? item.comments)).trim()] : []
      },
      value: undefined,
      validation: this.parseValidation(item, sqlType),
      isArray: false,
      // Preserve extra info for rendering
      colName: item.colName,
      fieldId: item.fieldId,
      sqlTabName: item.sqlTabName,
      tabIndex: item.tabIndex,
      widget,
      required: !!item.required && !item.noEntry,
      include: item.include,
      defaultValue: item.defaultValue,
      shift: widget.shift === 'up' || widget.shift === 'down' ? widget.shift : undefined
    };
  }

  /** The form compiler leaves XML entities in text (&apos; &quot; ...) */
  private decodeXmlText(t: string): string {
    return t.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }

  /**
   * Parse individual field definition
   */
  private parseField(fieldData: any, index: number): FormField {
    const name = fieldData.name || fieldData.NAME || `field_${index}`;
    const type = (fieldData.type || fieldData.TYPE || 'CHAR').toUpperCase();
    const row = parseInt(fieldData.row || fieldData.ROW || '0', 10);
    const col = parseInt(fieldData.col || fieldData.COL || '0', 10);
    const size = parseInt(fieldData.size || fieldData.SIZE || '10', 10);

    return {
      name,
      type,
      row,
      col,
      size,
      attributes: this.parseAttributes(fieldData),
      value: fieldData.value || fieldData.VALUE,
      validation: this.parseValidation(fieldData, type),
      isArray: fieldData.isArray || false
    };
  }

  /**
   * Parse field display attributes
   */
  private parseAttributes(fieldData: any): FieldAttributes {
    return {
      isInput: !(fieldData.DISPLAY || fieldData.display),
      isRequired: !!(fieldData.REQUIRED || fieldData.required),
      isDisplay: !!(fieldData.DISPLAY || fieldData.display),
      color: fieldData.color || fieldData.COLOR,
      reverse: !!(fieldData.REVERSE || fieldData.reverse),
      blink: !!(fieldData.BLINK || fieldData.blink),
      underline: !!(fieldData.UNDERLINE || fieldData.underline),
      picture: fieldData.picture || fieldData.PICTURE,
      default: fieldData.default || fieldData.DEFAULT,
      include: fieldData.include || fieldData.INCLUDE,
      comments: fieldData.comments ? [fieldData.comments] : []
    };
  }

  /**
   * Parse field validation rules
   */
  private parseValidation(fieldData: any, type: string): FieldValidation {
    const validation: FieldValidation = {
      required: !!(fieldData.REQUIRED || fieldData.required)
    };

    // Type-specific validation
    switch (type) {
      case 'INTEGER':
      case 'SMALLINT':
      case 'BIGINT':
        validation.min = parseInt(fieldData.min || fieldData.MIN || '-2147483648', 10);
        validation.max = parseInt(fieldData.max || fieldData.MAX || '2147483647', 10);
        break;

      case 'DECIMAL':
      case 'MONEY':
        validation.min = parseFloat(fieldData.min || fieldData.MIN || '0');
        validation.max = parseFloat(fieldData.max || fieldData.MAX || '999999.99');
        break;

      case 'CHAR':
      case 'VARCHAR':
        validation.minLength = parseInt(fieldData.minLength || fieldData.MINLENGTH || '0', 10);
        validation.maxLength = parseInt(fieldData.maxLength || fieldData.MAXLENGTH || '255', 10);
        break;

      case 'DATE':
      case 'DATETIME':
        // Date validation handled by Angular Material date picker
        break;
    }

    // Custom pattern if provided
    if (fieldData.pattern || fieldData.PATTERN) {
      validation.pattern = fieldData.pattern || fieldData.PATTERN;
    }

    return validation;
  }

  /**
   * Get Angular form control type from 4GL field type
   */
  getFormControlType(fieldType: string): string {
    const type = fieldType.toUpperCase();

    switch (type) {
      case 'INTEGER':
      case 'SMALLINT':
      case 'BIGINT':
        return 'number';

      case 'DECIMAL':
      case 'MONEY':
        return 'decimal';

      case 'DATE':
        return 'date';

      case 'DATETIME':
      case 'TIMESTAMP':
        return 'datetime';

      case 'BOOLEAN':
        return 'checkbox';

      default:
        return 'text';
    }
  }

  /**
   * Convert 4GL field value to Angular form value
   */
  convertToFormValue(value: any, fieldType: string): any {
    if (value === null || value === undefined || value === '') {
      return null;
    }

    const type = fieldType.toUpperCase();

    switch (type) {
      case 'INTEGER':
      case 'SMALLINT':
      case 'BIGINT':
        return parseInt(String(value), 10);

      case 'DECIMAL':
      case 'MONEY':
        return parseFloat(String(value));

      case 'DATE':
        return new Date(String(value));

      case 'BOOLEAN':
        return value === '1' || value === 'true' || value === true;

      default:
        return String(value);
    }
  }

  /**
   * Convert Angular form value back to 4GL format
   */
  convertFromFormValue(value: any, fieldType: string): string {
    if (value === null || value === undefined) {
      return '';
    }

    const type = fieldType.toUpperCase();

    switch (type) {
      case 'DATE':
        return value instanceof Date ? value.toISOString().split('T')[0] : String(value);

      case 'DATETIME':
      case 'TIMESTAMP':
        return value instanceof Date ? value.toISOString() : String(value);

      case 'BOOLEAN':
        return value ? '1' : '0';

      default:
        return String(value);
    }
  }

  /**
   * Format field value for display
   */
  formatFieldValue(value: any, fieldType: string, picture?: string): string {
    if (value === null || value === undefined) {
      return '';
    }

    const type = fieldType.toUpperCase();

    switch (type) {
      case 'MONEY':
        return `$${parseFloat(String(value)).toFixed(2)}`;

      case 'DATE':
        const date = value instanceof Date ? value : new Date(String(value));
        return date.toLocaleDateString();

      case 'DATETIME':
      case 'TIMESTAMP':
        const dt = value instanceof Date ? value : new Date(String(value));
        return dt.toLocaleString();

      case 'DECIMAL':
        return parseFloat(String(value)).toFixed(2);

      default:
        return String(value);
    }
  }

  /**
   * Validate field value against 4GL rules
   */
  validateFieldValue(value: any, field: FormField): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Required check
    if (field.attributes.isRequired && (!value || String(value).trim() === '')) {
      errors.push(`${field.name} is required`);
    }

    if (!value) {
      return { valid: errors.length === 0, errors };
    }

    // Type-specific validation
    const validation = field.validation;
    const type = field.type.toUpperCase();

    switch (type) {
      case 'INTEGER':
      case 'SMALLINT':
      case 'BIGINT':
        const intVal = parseInt(String(value), 10);
        if (validation?.min !== undefined && intVal < validation.min) {
          errors.push(`${field.name} must be >= ${validation.min}`);
        }
        if (validation?.max !== undefined && intVal > validation.max) {
          errors.push(`${field.name} must be <= ${validation.max}`);
        }
        break;

      case 'DECIMAL':
      case 'MONEY':
        const decVal = parseFloat(String(value));
        if (validation?.min !== undefined && decVal < validation.min) {
          errors.push(`${field.name} must be >= ${validation.min}`);
        }
        if (validation?.max !== undefined && decVal > validation.max) {
          errors.push(`${field.name} must be <= ${validation.max}`);
        }
        break;

      case 'CHAR':
      case 'VARCHAR':
        const strVal = String(value);
        if (validation?.minLength && strVal.length < validation.minLength) {
          errors.push(`${field.name} must be at least ${validation.minLength} characters`);
        }
        if (validation?.maxLength && strVal.length > validation.maxLength) {
          errors.push(`${field.name} must be at most ${validation.maxLength} characters`);
        }
        break;
    }

    return { valid: errors.length === 0, errors };
  }
}
