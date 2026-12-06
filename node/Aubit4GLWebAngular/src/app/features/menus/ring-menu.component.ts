import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { log } from '../../shared/utils/log';

/**
 * RingMenuComponent
 *
 * Scaffolding component for ring menu display.
 *
 * Responsible for:
 * - Displaying menu options in a ring/circular arrangement
 * - Handling menu item selection
 * - Supporting keyboard navigation
 *
 * TODO: Implement circular layout for menu options
 */
@Component({
  standalone: true,
  selector: 'app-ring-menu',
  template: `
    <div class="ring-menu">
      <div class="ring-menu-header">
        <h3>{{ title }}</h3>
      </div>
      <div class="ring-menu-items">
        <div *ngFor="let item of items; let i = index" 
             class="ring-menu-item" 
             (click)="selectItem(item)"
             [class.selected]="selectedIndex === i">
          <span class="menu-command">{{ item.command }}</span>
          <span class="menu-comment">{{ item.comment }}</span>
        </div>
      </div>
      <div class="ring-menu-footer">
        <p>Use arrows to navigate, Enter to select</p>
      </div>
    </div>
  `,
  styles: [`
    .ring-menu {
      background-color: #ffffff;
      color: #1f2933;
      border: 1px solid #e0e4e8;
      border-radius: 8px;
      font-family: Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 13px;
      padding: 12px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.07);
    }

    .ring-menu-header {
      border-bottom: 1px solid #e0e4e8;
      padding-bottom: 10px;
      margin-bottom: 10px;
    }

    .ring-menu-header h3 {
      margin: 0;
      font-size: 15px;
      font-weight: 600;
      color: #1f2933;
    }

    .ring-menu-items {
      display: flex;
      flex-direction: column;
      gap: 2px;
      margin-bottom: 10px;
    }

    .ring-menu-item {
      padding: 6px 10px;
      cursor: pointer;
      border-left: 3px solid transparent;
      border-radius: 4px;
      display: flex;
      justify-content: space-between;
      gap: 10px;
      transition: background-color 0.15s;
    }

    .ring-menu-item:hover {
      background-color: #e3f2fd;
      border-left-color: #1976d2;
    }

    .ring-menu-item.selected {
      background-color: #1976d2;
      color: #fff;
      border-left-color: #0d47a1;
    }

    .menu-command {
      font-weight: 600;
      flex: 0 0 auto;
      color: #1976d2;
    }

    .ring-menu-item.selected .menu-command {
      color: #fff;
    }

    .menu-comment {
      flex: 1;
      font-size: 12px;
      color: #52606d;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .ring-menu-item.selected .menu-comment {
      color: rgba(255,255,255,0.85);
    }

    .ring-menu-footer {
      border-top: 1px solid #e0e4e8;
      padding-top: 8px;
      font-size: 11px;
      text-align: center;
      color: #9aa5b4;
    }

    .ring-menu-footer p {
      margin: 0;
    }
  `],
  imports: [CommonModule]
})
export class RingMenuComponent implements OnInit {
  @Input() title: string = 'Menu';
  @Input() items: any[] = [];
  @Output() selectionEvent = new EventEmitter<any>();

  selectedIndex: number = 0;

  ngOnInit(): void {
    log.debug('[RingMenuComponent] Initialized with', this.items.length, 'items');
  }

  selectItem(item: any): void {
    log.debug('[RingMenuComponent] Selected item:', item);
    this.selectionEvent.emit(item);
  }
}
