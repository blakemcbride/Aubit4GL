import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';

/**
 * WindowComponent
 *
 * Scaffolding component for window rendering with title bar and close button.
 *
 * Responsible for:
 * - Rendering window frame with title bar
 * - Managing window position and size
 * - Handling close button
 * - Content projection for window body
 *
 * TODO: Implement drag/resize functionality
 */
@Component({
  standalone: true,
  selector: 'app-window',
  template: `
    <div class="window" [style]="getWindowStyle()">
      <div class="window-titlebar">
        <span class="window-title">{{ title }}</span>
        <button class="window-close-btn" (click)="onClose()" title="Close">×</button>
      </div>
      <div class="window-body">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [`
    .window {
      position: absolute;
      background-color: #ffffff;
      color: #1f2933;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.12);
      font-family: Roboto, 'Helvetica Neue', Arial, sans-serif;
      font-size: 13px;
      display: flex;
      flex-direction: column;
      min-width: 200px;
      min-height: 100px;
      z-index: 1000;
      overflow: hidden;
    }

    .window-titlebar {
      background-color: #1976d2;
      color: #fff;
      padding: 6px 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 500;
      cursor: move;
      user-select: none;
    }

    .window-title {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-size: 13px;
    }

    .window-close-btn {
      background: none;
      border: none;
      color: rgba(255,255,255,0.8);
      font-size: 18px;
      cursor: pointer;
      padding: 0 4px;
      line-height: 1;
      border-radius: 3px;
      transition: background-color 0.15s;
    }

    .window-close-btn:hover {
      background-color: rgba(255,255,255,0.2);
      color: #fff;
    }

    .window-body {
      flex: 1;
      overflow: auto;
      padding: 12px;
    }
  `],
  imports: [CommonModule]
})
export class WindowComponent implements OnInit {
  @Input() title: string = 'Window';
  @Input() x: number = 50;
  @Input() y: number = 50;
  @Input() width: number = 400;
  @Input() height: number = 300;
  @Output() closeEvent = new EventEmitter<void>();

  ngOnInit(): void {
    console.log('[WindowComponent] Initialized window:', this.title);
  }

  onClose(): void {
    console.log('[WindowComponent] Close button clicked');
    this.closeEvent.emit();
  }

  getWindowStyle(): string {
    return `
      left: ${this.x * 10}px;
      top: ${this.y * 36}px;
      width: ${this.width * 10}px;
      height: ${this.height * 36}px;
    `;
  }
}
