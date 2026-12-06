import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil, startWith } from 'rxjs';

import { AuthService } from '../../core/auth.service';
import { ApplicationService } from '../../core/application.service';
import { SocketService } from '../../core/socket.service';
import { Application, WindowState, MenuItem } from '../../shared/models';
import { WindowComponent } from '../window/window.component';

/**
 * WorkspaceComponent
 * 
 * Main workspace where 4GL applications run.
 * Renders WindowComponents reactively from ApplicationService state.
 * Each window contains its own menu, form, and status lines.
 */
@Component({
  selector: 'app-workspace',
  standalone: true,
  imports: [CommonModule, WindowComponent],
  template: `
    <div class="workspace-container">

      <!-- App Bar -->
      <div class="app-bar">
        <div class="app-bar-left">
          <span class="app-title">Aubit 4GL</span>
          <span class="app-divider" *ngIf="currentApp">|</span>
          <span class="app-info" *ngIf="currentApp">
            {{ currentApp.appTitle || currentApp.programName || 'Application' }}
          </span>
        </div>
        <div class="app-bar-right">
          <span class="username">{{ username }}</span>
          <button class="logout-btn" (click)="logout()">Logout</button>
        </div>
      </div>

      <!-- Main Canvas Area -->
      <div class="canvas-area" #canvasArea>
        <div class="placeholder" *ngIf="!currentApp">
          <div class="placeholder-inner">
            <div class="placeholder-spinner"></div>
            <p class="placeholder-text">Connecting to application...</p>
          </div>
        </div>

        <!-- Render all windows reactively -->
        <app-window
          *ngFor="let win of windowList; trackBy: trackByWindowName"
          [windowState]="win"
          (menuAction)="onMenuAction($event)"
          (toolbarAction)="onToolbarAction($event)">
        </app-window>
      </div>

      <!-- Status Bar -->
      <div class="status-bar">
        <div class="status-left">
          <span class="status-item">
            Apps: {{ applicationCount }}
          </span>
          <span class="status-item" *ngIf="currentApp">
            Windows: {{ currentApp.windows.size }}
          </span>
          <span class="status-item" *ngIf="currentFormName">
            Form: {{ currentFormName }}
          </span>
        </div>
        <div class="status-right">
          <span class="status-item">Ready</span>
        </div>
      </div>

    </div>
  `,
  styles: [`
    .workspace-container {
      display: flex;
      flex-direction: column;
      height: 100vh;
      background-color: #f0f2f5;
      color: #1f2933;
    }

    /* App bar — white with bottom shadow */
    .app-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      height: 56px;
      background-color: #1976d2;
      box-shadow: 0 2px 4px rgba(0,0,0,0.18);
      padding: 0 20px;
      flex-shrink: 0;
      z-index: 100;
    }

    .app-bar-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .app-title {
      font-weight: 600;
      font-size: 18px;
      color: #ffffff;
      letter-spacing: 0.3px;
    }

    .app-divider {
      color: rgba(255,255,255,0.5);
      font-weight: 300;
    }

    .app-info {
      color: rgba(255,255,255,0.85);
      font-size: 14px;
    }

    .app-bar-right {
      display: flex;
      align-items: center;
      gap: 14px;
    }

    .username {
      color: rgba(255,255,255,0.85);
      font-size: 14px;
    }

    .logout-btn {
      background: rgba(255,255,255,0.15);
      color: #fff;
      border: 1px solid rgba(255,255,255,0.35);
      padding: 5px 14px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 13px;
      font-weight: 500;
      transition: background 0.15s;
    }

    .logout-btn:hover {
      background: rgba(255,255,255,0.25);
    }

    /* Canvas */
    .canvas-area {
      flex: 1;
      position: relative;
      overflow: auto;
      background-color: #f0f2f5;
      padding: 16px;
    }

    /* Placeholder shown before app connects */
    .placeholder {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 100%;
    }

    .placeholder-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      color: #52606d;
    }

    .placeholder-spinner {
      width: 40px;
      height: 40px;
      border: 3px solid rgba(25, 118, 210, 0.2);
      border-radius: 50%;
      border-top-color: #1976d2;
      animation: spin 1s linear infinite;
    }

    .placeholder-text {
      font-size: 15px;
      color: #52606d;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    /* Status bar — subtle light gray */
    .status-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      height: 26px;
      background-color: #e8eaed;
      border-top: 1px solid #c4c8ce;
      color: #52606d;
      font-size: 12px;
      padding: 0 14px;
      flex-shrink: 0;
    }

    .status-left,
    .status-right {
      display: flex;
      gap: 16px;
    }

    .status-item {
      display: flex;
      align-items: center;
    }
  `]
})
export class WorkspaceComponent implements OnInit, OnDestroy {
  currentApp: Application | null = null;
  username: string | null = null;
  applicationCount = 0;

  /** Flat list of windows for template iteration */
  windowList: WindowState[] = [];

  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private applicationService: ApplicationService,
    private socketService: SocketService,
    private router: Router
  ) { }

  get currentFormName(): string | null {
    for (const win of this.windowList) {
      if (win.formDefinition) return win.formDefinition.name;
    }
    return null;
  }

  ngOnInit(): void {
    console.log('[WorkspaceComponent] Initializing...');

    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    this.username = this.authService.getUsername();

    this.applicationService.getCurrentApplication$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(app => {
        this.currentApp = app;
        this.refreshWindowList();
      });

    this.applicationService.getApplicationsList$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(apps => {
        this.applicationCount = apps.length;
      });

    // React to window state changes (form set, menu set, etc.)
    this.applicationService.getWindowsChanged$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        this.refreshWindowList();
      });
  }

  /** Build the windowList array from the current app's windows map */
  private refreshWindowList(): void {
    if (!this.currentApp) {
      this.windowList = [];
      return;
    }

    // Convert Map to array, ordered by window stack (z-order)
    const windows: WindowState[] = [];
    for (const winName of this.currentApp.windowStack) {
      const win = this.currentApp.windows.get(winName);
      if (win && win.visible !== false) {
        windows.push(win);
      }
    }

    // Also add any windows not in the stack (shouldn't happen, but be safe)
    for (const [name, win] of this.currentApp.windows) {
      if (!this.currentApp.windowStack.includes(name) && win.visible !== false) {
        windows.push(win);
      }
    }

    this.windowList = windows;
  }

  trackByWindowName(index: number, win: WindowState): string {
    return win.name;
  }

  /** Handle menu item clicks from WindowComponent */
  onMenuAction(item: MenuItem): void {
    console.log('[WorkspaceComponent] Menu action:', item.label, item.code);
    const menuItem = item as any;
    if (menuItem._envelopeID) {
      this.socketService.sendTriggered({
        ENVELOPEID: menuItem._envelopeID,
        ID: item.code
      } as any);
    }
  }

  /** Handle toolbar action clicks (OK/Cancel from INPUT/CONSTRUCT) */
  onToolbarAction(item: MenuItem): void {
    console.log('[WorkspaceComponent] Toolbar action:', item.label, item.code);
    // Toolbar actions are routed through the active context in WindowComponent
    // This handler is a fallback for any unhandled toolbar actions
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
