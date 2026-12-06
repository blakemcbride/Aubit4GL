import { Component, Input, OnChanges, SimpleChanges, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormDefinition, FormField } from '../../shared/models';
import { ApplicationService } from '../../core/application.service';
import { dbdatePattern, dbdateToIso, isoToDbdate } from '../../shared/utils/date.utils';

/**
 * DynamicFormComponent
 * 
 * Renders a 4GL form using character-grid layout.
 * Supports enabledFields input to control which fields are editable
 * during INPUT/CONSTRUCT mode.
 */
@Component({
  selector: 'app-dynamic-form',
  standalone: true,
  template: `
    <div class="form-grid" *ngIf="formDefinition"
      [style.width.ch]="gridWidth + 1"
      [style.min-height.em]="gridHeight * rowHeight">

      <!-- Labels -->
      <span *ngFor="let lbl of labels"
        class="form-label"
        [style.top.em]="lbl.posY * rowHeight"
        [style.left.ch]="lbl.posX">
        {{ lbl.text }}
      </span>

      <!-- Fields — widget-type dispatch -->
      <ng-container *ngFor="let field of formDefinition?.fields; trackBy: trackByFieldName">

        <!-- TextEdit → textarea -->
        <div *ngIf="getWidgetType(field) === 'TextEdit'"
          class="form-input"
          [style.top.em]="field.row * rowHeight"
          [style.left.ch]="field.col"
          [style.width.ch]="field.size + 1">
          <textarea
            [attr.id]="'field-' + field.name"
            [attr.data-field-name]="field.name"
            [value]="getDisplayValue(field)"
            (input)="onInput(field.name, $event)"
            (focus)="onFieldFocus(field.name)"
            (keydown)="onFieldKeydown($event)"
            [readonly]="isFieldReadonly(field)"
            [class.field-enabled]="isFieldEnabled(field)"
            [attr.tabindex]="isFieldEnabled(field) ? (field.tabIndex || 0) : -1"
            [style.width.ch]="field.size"
            rows="3"
            class="field-textarea">
          </textarea>
        </div>

        <!-- Button → styled button -->
        <div *ngIf="getWidgetType(field) === 'Button'"
          class="form-input"
          [style.top.em]="field.row * rowHeight"
          [style.left.ch]="field.col"
          [style.width.ch]="field.size + 1">
          <button
            [attr.id]="'field-' + field.name"
            [attr.data-field-name]="field.name"
            (click)="onFieldFocus(field.name)"
            (keydown)="onFieldKeydown($event)"
            [disabled]="isFieldReadonly(field)"
            [class.field-enabled]="isFieldEnabled(field)"
            [attr.tabindex]="isFieldEnabled(field) ? (field.tabIndex || 0) : -1"
            [style.width.ch]="field.size"
            class="field-button">
            {{ getDisplayValue(field) || field.name }}
          </button>
        </div>

        <!-- DateEdit → text shown in DBDATE format + a calendar picker button.
             A native type=date input can't display a custom format, so we show
             the DBDATE string and use the picker only to choose, converting
             ISO ↔ DBDATE. -->
        <div *ngIf="isDateField(field)"
          class="form-input date-field"
          [style.top.em]="field.row * rowHeight"
          [style.left.ch]="field.col"
          [style.width.ch]="field.size + 3">
          <input
            [attr.id]="'field-' + field.name"
            [attr.data-field-name]="field.name"
            type="text"
            [value]="getDisplayValue(field)"
            (input)="onInput(field.name, $event)"
            (focus)="onFieldFocus(field.name)"
            (keydown)="onFieldKeydown($event)"
            [readonly]="isFieldReadonly(field)"
            [class.field-enabled]="isFieldEnabled(field)"
            [attr.tabindex]="isFieldEnabled(field) ? (field.tabIndex || 0) : -1"
            [placeholder]="datePattern"
            [style.width.ch]="field.size">
          <button type="button" class="date-pick-btn"
            *ngIf="isFieldEnabled(field)"
            (click)="openDatePicker(field)" tabindex="-1" title="Pick date">📅</button>
        </div>

        <!-- All other types: Edit (default text), SpinEdit (number) -->
        <div *ngIf="getWidgetType(field) !== 'TextEdit' && getWidgetType(field) !== 'Button' && !isDateField(field)"
          class="form-input"
          [style.top.em]="field.row * rowHeight"
          [style.left.ch]="field.col"
          [style.width.ch]="field.size + 1">
          <input
            [attr.id]="'field-' + field.name"
            [attr.data-field-name]="field.name"
            [type]="getInputType(field)"
            [value]="getDisplayValue(field)"
            (input)="onInput(field.name, $event)"
            (focus)="onFieldFocus(field.name)"
            (keydown)="onFieldKeydown($event)"
            [readonly]="isFieldReadonly(field)"
            [class.field-enabled]="isFieldEnabled(field)"
            [attr.maxlength]="getMaxLength(field)"
            [attr.tabindex]="isFieldEnabled(field) ? (field.tabIndex || 0) : -1"
            [placeholder]="' '"
            [style.width.ch]="field.size">
        </div>

      </ng-container>

      <!-- Screen arrays (Table layout items) as a scrollable grid positioned at
           the array's grid coords. Shows pageSize rows; scrolls when the data
           (ARRCOUNT) exceeds that. Cells use subscripted names 'col[1]'. -->
      <div *ngFor="let tbl of formDefinition?.tables"
        class="screen-array-scroll"
        [style.top.em]="(tbl.startRow != null ? tbl.startRow : gridHeight) * rowHeight"
        [style.height.em]="tbl.pageSize * rowHeight">
        <div class="sa-row" *ngFor="let r of arrayRows(tbl)"
          [style.height.em]="rowHeight">
          <div class="form-input sa-cell" *ngFor="let c of tbl.columns"
            [style.left.ch]="c.col || 0"
            [style.width.ch]="c.size + 1">
            <input
              [attr.id]="'field-' + c.name + '[' + r + ']'"
              [attr.data-field-name]="c.name + '[' + r + ']'"
              [value]="getCellValue(c.name, r)"
              (input)="onInput(c.name + '[' + r + ']', $event)"
              (focus)="onFieldFocus(c.name + '[' + r + ']')"
              (keydown)="onFieldKeydown($event)"
              [readonly]="isCellReadonly(c, r)"
              [class.field-enabled]="!isCellReadonly(c, r)"
              [attr.maxlength]="getMaxLength(c)"
              [style.width.ch]="c.size">
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .form-grid {
      position: relative;
      background-color: #ffffff;
      color: #1f2933;
      font-family: 'Courier New', Consolas, monospace;
      font-size: 14px;
      line-height: 1em;
      padding: 8px;
      min-height: 200px;
    }

    /* Labels — proportional font, dark text */
    .form-label {
      position: absolute;
      color: #1f2933;
      font-family: 'Courier New', Consolas, monospace;
      font-size: 14px;
      white-space: nowrap;
      pointer-events: none;
      z-index: 1;
      line-height: 1.8em;
      height: 1.8em;
    }

    .form-input {
      position: absolute;
      z-index: 2;
    }

    /* Base input — Material-ish: white bg, border, radius */
    .form-input input {
      font-family: 'Courier New', Consolas, monospace;
      font-size: 14px;
      color: #1f2933;
      background: #ffffff;
      border: 1px solid #c4c8ce;
      border-radius: 4px;
      outline: none;
      padding: 2px 6px;
      line-height: 1.8em;
      height: 1.8em;
      box-sizing: border-box;
      transition: border-color 0.15s, box-shadow 0.15s;
    }

    .form-input input:focus {
      border-color: #1976d2;
      box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.2);
    }

    .form-input input[readonly] {
      color: #52606d;
      background: #f0f2f5;
      border-color: #dde1e6;
      cursor: default;
    }

    .form-input input.field-enabled {
      color: #1f2933;
      background: #ffffff;
      border-color: #c4c8ce;
      cursor: text;
    }

    .form-input input.field-enabled:focus {
      border-color: #1976d2;
      box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.2);
    }

    /* Textarea (TextEdit widget) */
    .field-textarea {
      font-family: 'Courier New', Consolas, monospace;
      font-size: 14px;
      color: #1f2933;
      background: #ffffff;
      border: 1px solid #c4c8ce;
      border-radius: 4px;
      outline: none;
      padding: 2px 6px;
      box-sizing: border-box;
      resize: vertical;
      transition: border-color 0.15s, box-shadow 0.15s;
    }

    .field-textarea:focus {
      border-color: #1976d2;
      box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.2);
    }

    .field-textarea[readonly] {
      color: #52606d;
      background: #f0f2f5;
      border-color: #dde1e6;
      cursor: default;
    }

    .field-textarea.field-enabled {
      color: #1f2933;
      background: #ffffff;
    }

    /* Button widget */
    .field-button {
      font-family: Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 13px;
      font-weight: 500;
      color: #1976d2;
      background: #ffffff;
      border: 1px solid #90caf9;
      border-radius: 4px;
      padding: 3px 10px;
      height: 1.8em;
      box-sizing: border-box;
      cursor: pointer;
      transition: background-color 0.15s, box-shadow 0.15s;
    }

    .field-button:hover:not(:disabled) {
      background-color: #e3f2fd;
      box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    }

    .field-button:disabled {
      color: #9aa5b4;
      border-color: #dde1e6;
      cursor: default;
    }

    /* Date field with calendar picker button */
    .date-field { display: flex; align-items: center; }
    .date-pick-btn {
      border: 1px solid #c4c8ce;
      border-radius: 4px;
      background: #fff;
      cursor: pointer;
      font-size: 12px;
      line-height: 1;
      padding: 2px 4px;
      margin-left: 2px;
      height: 1.8em;
    }
    .date-pick-btn:hover { background: #e3f2fd; border-color: #1976d2; }

    /* Screen array: scrollable grid positioned at the array's grid coords.
       Fixed height = pageSize rows; scrolls when the data exceeds it. */
    .screen-array-scroll {
      position: absolute;
      left: 0;
      width: 100%;
      overflow-y: auto;
      overflow-x: hidden;
      z-index: 2;
    }

    .screen-array-scroll .sa-row {
      position: relative;
    }

    .screen-array-scroll .sa-cell {
      position: absolute;
      top: 0;
    }

    /* Screen arrays (4GL Table layout items) */
    .form-tables {
      position: relative;
      z-index: 2;
      padding: 4px 0;
    }

    .screen-array {
      border-collapse: collapse;
      margin-bottom: 12px;
      background: #ffffff;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08);
      border-radius: 4px;
      overflow: hidden;
    }

    .screen-array th {
      background: #f0f2f5;
      color: #52606d;
      font-family: Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 12px;
      font-weight: 500;
      text-align: left;
      padding: 6px 8px;
      border-bottom: 1px solid #dde1e6;
    }

    .screen-array td {
      padding: 2px 4px;
      border-bottom: 1px solid #eef0f3;
    }

    .screen-array td input {
      font-family: 'Courier New', Consolas, monospace;
      font-size: 14px;
      color: #1f2933;
      background: #ffffff;
      border: 1px solid transparent;
      border-radius: 4px;
      outline: none;
      padding: 2px 6px;
      line-height: 1.6em;
      box-sizing: border-box;
    }

    .screen-array td input:focus {
      border-color: #1976d2;
      box-shadow: 0 0 0 2px rgba(25, 118, 210, 0.2);
    }

    .screen-array td input[readonly] {
      color: #52606d;
      cursor: default;
    }
  `],
  imports: [CommonModule, FormsModule]
})
export class DynamicFormComponent implements OnChanges {
  @Input() formDefinition: FormDefinition | null = null;
  /** If set, only these field names are editable; all others are readonly */
  @Input() enabledFields: string[] | null = null;

  /** Emitted when a field value changes */
  @Output() fieldValueChange = new EventEmitter<{ name: string; value: string }>();
  /** Emitted when a field gets focus */
  @Output() fieldFocused = new EventEmitter<string>();
  /** Emitted on Enter key in an enabled field */
  @Output() fieldAccept = new EventEmitter<void>();
  /** Emitted on Escape key in an enabled field */
  @Output() fieldInterrupt = new EventEmitter<void>();

  /** Ctrl+<letter> pressed in a field — carries the 4GL keycode
   *  (CONTROL-A=1 … CONTROL-Z=26) for ON KEY blocks. */
  @Output() fieldKey = new EventEmitter<string>();

  labels: Array<{ text: string; posY: number; posX: number }> = [];
  fieldValues: Record<string, string> = {};
  gridWidth = 80;
  gridHeight = 24;
  rowHeight = 1.8; // em per 4GL character row

  constructor(private appService: ApplicationService) {}

  /** DBDATE-derived placeholder for date fields, e.g. "MM/DD/YYYY" */
  get datePattern(): string {
    return dbdatePattern(this.appService.dbDate);
  }

  /** Open a native date picker for a DateEdit field; convert ISO ↔ DBDATE so
   *  the stored/displayed value stays in the program's DBDATE format. */
  openDatePicker(field: FormField): void {
    const fmt = this.appService.dbDate;
    const picker = document.createElement('input');
    picker.type = 'date';
    picker.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    picker.value = dbdateToIso(this.getDisplayValue(field), fmt);
    document.body.appendChild(picker);
    picker.addEventListener('change', () => {
      const dbv = isoToDbdate(picker.value, fmt);
      if (dbv) {
        this.fieldValues[field.name] = dbv;
        (field as any)._currentValue = dbv;
        this.fieldValueChange.emit({ name: field.name, value: dbv });
      }
      picker.remove();
    });
    picker.addEventListener('blur', () => setTimeout(() => picker.remove(), 200));
    (picker as any).showPicker ? (picker as any).showPicker() : picker.click();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['formDefinition'] && this.formDefinition) {
      this.extractLabels();
      this.initFieldValues();
      const screen = this.formDefinition.screen;
      if (screen) {
        this.gridWidth = (screen as any).cols || (screen as any).width || 80;
        this.gridHeight = (screen as any).rows || (screen as any).height || 24;
      }
      console.log(`[DynamicFormComponent] Rendering '${this.formDefinition.name}': ${this.formDefinition.fields.length} fields, ${this.labels.length} labels`);
    }

    // When enabledFields changes, focus the first enabled field
    if (changes['enabledFields'] && this.enabledFields && this.enabledFields.length > 0) {
      setTimeout(() => this.focusFirstEnabledField(), 100);
    }
  }

  /**
   * Match a field against a name from the 4GL INPUT/CONSTRUCT Fields list.
   * The driver sends column names ('fname') while form definitions use
   * qualified names ('formonly.fname') — accept either (ExtJS matches by
   * colName). CONSTRUCT may also send table wildcards ('customer.*').
   */
  private fieldMatchesName(field: FormField, name: string): boolean {
    if (name.endsWith('.*')) {
      const prefix = name.slice(0, -1); // 'customer.'
      return field.name.startsWith(prefix) ||
             (field as any).sqlTabName === name.slice(0, -2);
    }
    return name === field.name ||
           name === (field as any).colName ||
           field.name.endsWith('.' + name);
  }

  private isInEnabledList(field: FormField): boolean {
    return !!this.enabledFields &&
           this.enabledFields.some(n => this.fieldMatchesName(field, n));
  }

  /** Check if a field should be readonly */
  isFieldReadonly(field: FormField): boolean {
    // Fields are editable ONLY while an INPUT/CONSTRUCT context is active and
    // has enabled them. With no active context the form is display-only — every
    // field is read-only (matches the TUI).
    if (!this.enabledFields) return true;
    return !this.isInEnabledList(field);
  }

  /** Check if a field is currently enabled for input */
  isFieldEnabled(field: FormField): boolean {
    // Editable only when an active INPUT/CONSTRUCT context has enabled it.
    if (!this.enabledFields) return false;
    return this.isInEnabledList(field);
  }

  /** Get current field values */
  getFieldValues(): Record<string, string> {
    return { ...this.fieldValues };
  }

  /**
   * Display value for a field. Reads through to the live form definition so
   * server-driven updates (DISPLAYTO/SETFIELDS via ApplicationService) render
   * without the component's local cache being re-initialised. Local typing
   * stays consistent because onInput→fieldValueChange writes _currentValue
   * on the same field object.
   */
  getDisplayValue(field: FormField): string {
    const cur = (field as any)._currentValue;
    if (cur !== undefined && cur !== null) return String(cur);
    if (field.value !== undefined && field.value !== null) return String(field.value);
    return this.fieldValues[field.name] || '';
  }

  private extractLabels(): void {
    this.labels = [];
    if (!this.formDefinition?.layout) return;
    for (const layoutItem of this.formDefinition.layout) {
      this.collectLabelsRecursive(layoutItem);
    }
  }

  /** Recursively walk layout tree to collect all Label items */
  private collectLabelsRecursive(node: any): void {
    if (!node) return;
    if (node.type === 'Label' && node.text) {
      this.labels.push({ text: node.text, posY: node.posY || 0, posX: node.posX || 0 });
      return;
    }
    if (node.items && Array.isArray(node.items)) {
      for (const child of node.items) {
        this.collectLabelsRecursive(child);
      }
    }
    if (node.children && Array.isArray(node.children)) {
      for (const child of node.children) {
        this.collectLabelsRecursive(child);
      }
    }
  }

  private initFieldValues(): void {
    this.fieldValues = {};
    for (const field of (this.formDefinition?.fields || [])) {
      this.fieldValues[field.name] = field.value || '';
    }
  }

  private focusFirstEnabledField(): void {
    if (!this.enabledFields || this.enabledFields.length === 0) return;
    // resolve through the form definition so short names ('fname') find
    // the element registered under the qualified name ('formonly.fname')
    const firstEnabled = this.enabledFields[0];
    const field = (this.formDefinition?.fields || [])
      .find(f => this.fieldMatchesName(f, firstEnabled));
    const el = document.getElementById('field-' + (field?.name || firstEnabled)) as HTMLInputElement;
    if (el) {
      el.focus();
    }
  }

  trackByFieldName(_index: number, field: FormField): string {
    return field.name;
  }

  onInput(fieldName: string, event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.fieldValues[fieldName] = value;
    this.fieldValueChange.emit({ name: fieldName, value });
  }

  /** 1-based row indices for a screen array's visible page */
  rowRange(n: number): number[] {
    return Array.from({ length: Math.max(1, n) }, (_, i) => i + 1);
  }

  /** 1-based row indices to render for a screen array: at least pageSize, more
   *  when DISPLAY ARRAY pushed extra rows (the grid scrolls). */
  arrayRows(tbl: any): number[] {
    const count = Math.max(tbl.pageSize || 1, tbl._rowCount || 0);
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  /** Value for a screen-array cell — local edits first, then values pushed
   *  by DISPLAYTO/SETFIELDS (stored on the formDefinition by the window) */
  getCellValue(name: string, row: number): string {
    const key = `${name}[${row}]`;
    if (key in this.fieldValues) return this.fieldValues[key];
    const arr = (this.formDefinition as any)?._arrayValues;
    return (arr && arr[key]) || '';
  }

  /** A cell is editable when an active INPUT context lists the subscripted
   *  name, the base name, or the bare column name */
  isCellReadonly(col: FormField, row: number): boolean {
    // DISPLAY ARRAY is a read-only view; cells are editable only during an
    // active INPUT ARRAY (enabledFields set). No context → read-only.
    if (!this.enabledFields) return true;
    const sub = `${col.name}[${row}]`;
    const colSub = `${(col as any).colName || ''}[${row}]`;
    return !this.enabledFields.some(n =>
      n === sub || n === colSub || this.fieldMatchesName(col, n));
  }

  onFieldFocus(fieldName: string): void {
    this.fieldFocused.emit(fieldName);
  }

  onFieldKeydown(event: KeyboardEvent): void {
    // ON KEY (CONTROL-x): 4GL keycodes are 1..26 for CONTROL-A..CONTROL-Z.
    // Emitted before Enter/Escape so Ctrl+combinations win.
    if (event.ctrlKey && !event.altKey && !event.metaKey && /^[a-zA-Z]$/.test(event.key)) {
      const code = event.key.toUpperCase().charCodeAt(0) - 64;
      event.preventDefault();
      this.fieldKey.emit(String(code));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      this.fieldAccept.emit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.fieldInterrupt.emit();
    }
  }

  getMaxLength(field: FormField): number | null {
    const m = field.type.match(/\((\d+)\)/);
    return m ? parseInt(m[1], 10) : field.size || null;
  }

  /**
   * Returns the widget type string from the form field definition.
   * The parser stores widget info on field.widget.type (from the layout item).
   * Defaults to 'Edit' when not present.
   *
   * Supported types (matching ExtJS form.js mapping):
   *   Edit         → text input  (default)
   *   TextEdit     → textarea
   *   DateEdit     → date input
   *   SpinEdit     → number input
   *   Button       → button element
   *   Label        → handled separately as label, not a field
   */
  getWidgetType(field: FormField): string {
    return (field as any).widget?.type || 'Edit';
  }

  /**
   * Returns the HTML input type based on widget type and SQL type.
   * Used for all non-TextEdit, non-Button fields.
   */
  /** A date field is either widget DateEdit or a DATE/DATETIME sql type. These
   *  render in the DateEdit branch (DBDATE-formatted text + picker button). */
  isDateField(field: FormField): boolean {
    if (this.getWidgetType(field) === 'DateEdit') return true;
    return (field.type || '').toUpperCase().startsWith('DATE');
  }

  getInputType(field: FormField): string {
    const widget = this.getWidgetType(field);
    if (widget === 'SpinEdit') return 'number';
    // Date fields are handled by the dedicated DateEdit branch, not here.
    const sqlType = field.type.toUpperCase();
    if (sqlType === 'INTEGER' || sqlType === 'SMALLINT' || sqlType === 'BIGINT' ||
        sqlType === 'DECIMAL' || sqlType === 'MONEY') return 'number';
    return 'text';
  }
}
