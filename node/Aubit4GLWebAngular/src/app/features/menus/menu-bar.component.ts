import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { log } from '../../shared/utils/log';

/**
 * MenuBarComponent
 *
 * Scaffolding component for menu bar at top of screen.
 *
 * Responsible for:
 * - Displaying menu bar with main menu items
 * - Handling menu item selection
 * - Supporting dropdown menus
 *
 * TODO: Implement dropdown menu functionality
 */
@Component({
  standalone: true,
  selector: 'app-menu-bar',
  template: `
    <div class="menu-bar">
      <div *ngFor="let menuItem of items; let i = index" 
           class="menu-bar-item"
           (click)="selectItem(menuItem)"
           [class.active]="activeIndex === i">
        {{ menuItem.label }}
      </div>
    </div>
  `,
  styles: [`
    .menu-bar {
      background-color: #f8f9fa;
      color: #1f2933;
      font-family: Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 13px;
      display: flex;
      border-bottom: 1px solid #e0e4e8;
      padding: 2px 4px;
      gap: 2px;
    }

    .menu-bar-item {
      padding: 5px 14px;
      cursor: pointer;
      user-select: none;
      font-weight: 500;
      color: #1976d2;
      border-radius: 4px;
      border: 1px solid transparent;
      transition: background-color 0.15s, border-color 0.15s;
    }

    .menu-bar-item:hover {
      background-color: #e3f2fd;
      border-color: #90caf9;
    }

    .menu-bar-item.active {
      background-color: #1976d2;
      color: #fff;
      border-color: #1976d2;
    }
  `],
  imports: [CommonModule]
})
export class MenuBarComponent implements OnInit {
  @Input() items: any[] = [];
  @Output() selectionEvent = new EventEmitter<any>();

  activeIndex: number = -1;

  ngOnInit(): void {
    log.debug('[MenuBarComponent] Initialized with', this.items.length, 'menu items');
  }

  selectItem(item: any): void {
    log.debug('[MenuBarComponent] Selected menu item:', item);
    this.selectionEvent.emit(item);
  }
}
