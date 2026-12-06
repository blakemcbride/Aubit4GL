import { Component, Input, OnChanges, SimpleChanges, EventEmitter, Output, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WindowState, MenuItem } from '../../shared/models';
import { DynamicFormComponent } from '../forms/dynamic-form.component';

/**
 * WindowComponent
 *
 * Mirrors the ExtJS window model from Helpers/window.js.
 * A window is a single container with regions:
 *  - menuLine / toolbarLine: for menus and INPUT/CONSTRUCT toolbar buttons
 *  - formArea: positioned at windowState.formLine row, contains <app-dynamic-form>
 *  - messageLine: bottom of window
 *  - errorLine: bottom of window, hidden when empty
 */
@Component({
  selector: 'app-window',
  standalone: true,
  template: `
    <div class="window-container"
      [class.has-border]="windowState?.border || (isScreen && windowState?.formDefinition)"
      [class.is-screen]="isScreen"
      [style.left.ch]="isScreen ? 0 : (windowState?.x || 0)"
      [style.top.em]="isScreen ? 0 : ((windowState?.y || 0) * rowHeight)"
      [style.width.ch]="windowState?.width || 80"
      [style.min-height.em]="(windowState?.height || 24) * rowHeight"
      [style.z-index]="windowState?.zIndex || 100">

      <!-- Slim title bar (only when window has a title) -->
      <div class="window-titlebar" *ngIf="windowState?.title">
        <span class="window-title-text">{{ windowState!.title }}</span>
      </div>

      <!-- Menu / toolbar line -->
      <div class="menu-line"
        *ngIf="(windowState?.menuItems && windowState!.menuItems!.length > 0) || windowState?.menuTitle || (windowState?.toolbarItems && windowState!.toolbarItems!.length > 0)"
        [style.top.em]="((windowState?.menuLine || 1) - 1) * rowHeight">

        <span *ngIf="windowState?.menuTitle" class="menu-title-label">
          {{ windowState!.menuTitle }}
        </span>

        <!-- Menu items — keep class="menu-item" and onMenuClick handler.
             Focusable + Enter/Space selects, mirroring the TUI ring menu
             where the highlighted option is chosen with Enter. -->
        <span *ngFor="let item of windowState?.menuItems || []"
          class="menu-item"
          [class.menu-title]="item.isTitle"
          [class.menu-highlight]="item.label === windowState?.menuHighlight"
          [attr.tabindex]="item.isTitle ? null : 0"
          [attr.data-menu-option]="item.label"
          (click)="onMenuClick(item)"
          (keydown.enter)="onMenuClick(item)"
          (keydown.space)="onMenuClick(item); $event.preventDefault()">
          {{ item.label }}
        </span>

        <!-- Toolbar items — keep class="toolbar-item" and onToolbarClick handler -->
        <span *ngFor="let item of windowState?.toolbarItems || []"
          class="toolbar-item"
          (click)="onToolbarClick(item)">
          {{ item.label }}
        </span>
      </div>

      <!-- Form area -->
      <div class="form-area"
        [style.top.em]="((windowState?.formLine || 3) - 1) * rowHeight">
        <app-dynamic-form
          *ngIf="windowState?.formDefinition"
          #dynamicForm
          [formDefinition]="windowState!.formDefinition!"
          [enabledFields]="windowState?.enabledFields || null"
          (fieldValueChange)="onFieldValueChange($event)"
          (fieldFocused)="onFieldFocused($event)"
          (fieldAccept)="onFieldAccept()"
          (fieldInterrupt)="onFieldInterrupt()"
          (fieldKey)="onFieldKey($event)">
        </app-dynamic-form>
      </div>

      <!-- Message line (bottom) -->
      <div class="message-line" *ngIf="windowState?.messageText">
        {{ windowState!.messageText }}
      </div>

      <!-- Error line (bottom) -->
      <div class="error-line" *ngIf="windowState?.errorText">
        {{ windowState!.errorText }}
      </div>
    </div>
  `,
  styles: [`
    /* Window card — white, elevated, rounded */
    .window-container {
      position: absolute;
      background-color: #ffffff;
      color: #1f2933;
      font-family: 'Courier New', Consolas, monospace;
      font-size: 14px;
      border-radius: 8px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.06);
      overflow: hidden;
    }

    .window-container.is-screen {
      position: relative;
      width: 100%;
      min-height: 100%;
      border-radius: 0;
      box-shadow: none;
    }

    .window-container.has-border {
      box-shadow: 0 4px 12px rgba(0,0,0,0.12), 0 2px 4px rgba(0,0,0,0.08);
    }

    /* Slim title bar */
    .window-titlebar {
      background-color: #1976d2;
      color: #fff;
      padding: 4px 12px;
      font-family: Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 13px;
      font-weight: 500;
      letter-spacing: 0.2px;
      user-select: none;
    }

    .window-title-text {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    /* Menu / toolbar line */
    .menu-line {
      position: absolute;
      left: 0;
      width: 100%;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      background-color: #f8f9fa;
      border-bottom: 1px solid #e0e4e8;
      z-index: 10;
      padding: 2px 4px;
      gap: 2px;
      font-family: Roboto, 'Helvetica Neue', Arial, sans-serif;
    }

    /* Menu title label (bold category name) */
    .menu-title-label {
      padding: 4px 10px;
      white-space: nowrap;
      color: #1f2933;
      font-weight: 600;
      font-size: 13px;
      cursor: default;
      margin-right: 4px;
    }

    /* Menu items — styled as tonal buttons, class name PRESERVED */
    .menu-item {
      display: inline-flex;
      align-items: center;
      padding: 4px 12px;
      cursor: pointer;
      white-space: nowrap;
      color: #1976d2;
      font-size: 13px;
      font-weight: 500;
      border-radius: 4px;
      border: 1px solid transparent;
      transition: background-color 0.15s, border-color 0.15s;
      user-select: none;
    }

    .menu-item:hover {
      background-color: #e3f2fd;
      border-color: #90caf9;
    }

    .menu-item:active {
      background-color: #bbdefb;
    }

    /* keyboard focus + the NEXTOPTION-highlighted item */
    .menu-item:focus {
      outline: none;
      background-color: #bbdefb;
      border-color: #1976d2;
    }

    .menu-item.menu-highlight {
      background-color: #1976d2;
      color: #fff;
      border-color: #1565c0;
    }

    .menu-item.menu-title {
      font-weight: 600;
      color: #1f2933;
      cursor: default;
    }

    .menu-item.menu-title:hover {
      background-color: transparent;
      border-color: transparent;
    }

    /* Toolbar items (OK/Cancel) — primary raised style, class name PRESERVED */
    .toolbar-item {
      display: inline-flex;
      align-items: center;
      padding: 4px 14px;
      cursor: pointer;
      white-space: nowrap;
      font-size: 13px;
      font-weight: 500;
      border-radius: 4px;
      color: #1976d2;
      background-color: #ffffff;
      border: 1px solid #90caf9;
      transition: background-color 0.15s, box-shadow 0.15s;
      user-select: none;
      box-shadow: 0 1px 2px rgba(0,0,0,0.08);
    }

    .toolbar-item:hover {
      background-color: #e3f2fd;
      box-shadow: 0 2px 4px rgba(0,0,0,0.12);
    }

    .toolbar-item:active {
      background-color: #bbdefb;
      box-shadow: none;
    }

    /* Form area */
    .form-area {
      position: absolute;
      left: 0;
      width: 100%;
    }

    /* Message line */
    .message-line {
      position: absolute;
      bottom: 1.8em;
      left: 0;
      width: 100%;
      padding: 2px 10px;
      color: #1976d2;
      background-color: #f0f7ff;
      font-family: Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 12px;
      border-top: 1px solid #e3f2fd;
    }

    /* Error line */
    .error-line {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      padding: 2px 10px;
      color: #d32f2f;
      background-color: #fff5f5;
      font-family: Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 12px;
      border-top: 1px solid #ffcdd2;
    }
  `],
  imports: [CommonModule, DynamicFormComponent]
})
export class WindowComponent implements OnChanges {
  @Input() windowState: WindowState | null = null;
  @Output() menuAction = new EventEmitter<MenuItem>();
  @Output() toolbarAction = new EventEmitter<MenuItem>();

  @ViewChild('dynamicForm') dynamicForm?: DynamicFormComponent;

  /** Row height multiplier in em units */
  readonly rowHeight = 1.8;

  constructor(private host: ElementRef<HTMLElement>) {}

  get isScreen(): boolean {
    return this.windowState?.name === 'screen' || this.windowState?.name === '_screen';
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['windowState']) {
      console.log('[WindowComponent] Window state changed:',
        this.windowState?.name,
        'form:', this.windowState?.formDefinition?.name,
        'menu:', this.windowState?.menuItems?.length, 'items',
        'toolbar:', this.windowState?.toolbarItems?.length, 'items',
        'enabled:', this.windowState?.enabledFields?.length, 'fields'
      );
      // Focus the NEXTOPTION-highlighted menu item so Enter selects it
      // (mirrors the TUI ring menu's current option). Defer to let the
      // *ngFor render the items first.
      const opt = this.windowState?.menuHighlight;
      if (opt && this.windowState?.menuItems?.length) {
        setTimeout(() => {
          const el = this.host.nativeElement.querySelector(
            `.menu-item[data-menu-option="${CSS.escape(opt)}"]`) as HTMLElement | null;
          el?.focus();
        }, 0);
      }
    }
  }

  onMenuClick(item: MenuItem): void {
    if (item.isTitle) return;
    console.log('[WindowComponent] Menu clicked:', item.label, item.code);
    // Route ONLY through the active menu context (active-check + exactly one
    // trigger per WAITFOREVENT). Between a selection and the next
    // WAITFOREVENT the context is deactivated — clicks during that window
    // must be dropped, exactly like keyboard input in the TUI.
    const ctx = this.windowState?.activeContext;
    if (ctx?.selectItem) {
      ctx.selectItem(item.code);
    } else {
      console.log('[WindowComponent] Menu not active — click ignored');
    }
  }

  onToolbarClick(item: MenuItem): void {
    console.log('[WindowComponent] Toolbar clicked:', item.label, item.code);
    // Route through activeContext if available
    if (this.windowState?.activeContext?.action) {
      this.windowState.activeContext.action(item.code, item.code);
    } else {
      this.toolbarAction.emit(item);
    }
  }

  onFieldValueChange(event: { name: string; value: string }): void {
    // Store value back on the form field for getSyncValues
    if (this.windowState?.formDefinition) {
      const field = this.windowState.formDefinition.fields.find(f => f.name === event.name);
      if (field) {
        (field as any)._currentValue = event.value;
        field.value = event.value;
      } else if (/\[\d+\]$/.test(event.name)) {
        // screen-array cell ('formonly.col[2]') — keep on a side map the
        // form component and getFormFieldValues read from
        const def = this.windowState.formDefinition as any;
        def._arrayValues = def._arrayValues || {};
        def._arrayValues[event.name] = event.value;
      }
    }
  }

  onFieldFocused(fieldName: string): void {
    // Update last focus field on active context
    if (this.windowState?.activeContext) {
      this.windowState.activeContext.lastFocusField = fieldName;
    }
  }

  onFieldAccept(): void {
    // Enter key in field - trigger ACCEPT
    if (this.windowState?.activeContext?.action) {
      this.windowState.activeContext.action('ACCEPT', 'ACCEPT');
    }
  }

  onFieldInterrupt(): void {
    // Escape key in field - trigger INTERRUPT
    if (this.windowState?.activeContext?.action) {
      this.windowState.activeContext.action('INTERRUPT', 'INTERRUPT');
    }
  }

  /** Ctrl+<letter> in a field — fires the context's ON KEY block if it has one
   *  (INPUT ARRAY: fgldemo CONTROL-B stock scan). Ignored otherwise. */
  onFieldKey(keycode: string): void {
    const ctx = this.windowState?.activeContext;
    if (ctx?.onKey) ctx.onKey(keycode);
  }

  /** Get current field values from the form */
  getFieldValues(): Record<string, string> {
    return this.dynamicForm?.getFieldValues() || {};
  }
}
