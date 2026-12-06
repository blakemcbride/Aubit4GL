import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil, startWith } from 'rxjs';

import { AuthService } from '../../core/auth.service';
import { ApplicationService } from '../../core/application.service';
import { SocketService } from '../../core/socket.service';
import { Application, WindowState, MenuItem } from '../../shared/models';
import { WindowComponent } from '../window/window.component';
import { log } from '../../shared/utils/log';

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

        <!-- Render all windows reactively. scale-box shrinks the whole character grid
             to fit a narrow viewport (phones); 1 on anything wide enough. -->
        <div class="scale-box" [style.zoom]="scale">
          <app-window
            *ngFor="let win of windowList; trackBy: trackByWindowName"
            [windowState]="win"
            (menuAction)="onMenuAction($event)"
            (toolbarAction)="onToolbarAction($event)">
          </app-window>
        </div>
      </div>

      <!-- Program output (plain DISPLAY statements) -->
      <div class="console-drawer" *ngIf="consoleOpen" role="log" aria-live="polite" aria-label="Program output">
        <div class="console-line" *ngFor="let l of outputLines">{{ l }}</div>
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
          <button class="status-item output-toggle" *ngIf="outputLines.length"
            [attr.aria-expanded]="consoleOpen" (click)="consoleOpen = !consoleOpen">
            Output ({{ outputLines.length }})
          </button>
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
      white-space: nowrap;
      font-weight: 600;
      font-size: 18px;
      color: #ffffff;
      letter-spacing: 0.3px;
    }

    .app-divider {
      color: rgba(255,255,255,0.5);
      font-weight: 300;
    }

    .app-bar-left { min-width: 0; }
    .app-info {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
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
    .scale-box {
      position: relative;
      width: 100%;
      height: 100%;
    }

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

    .console-drawer {
      flex-shrink: 0;
      max-height: 160px;
      overflow-y: auto;
      display: flex;
      flex-direction: column-reverse;   /* stays scrolled to the newest line */
      background: #1f2933;
      color: #e4e7eb;
      font-family: 'Courier New', monospace;
      font-size: 13px;
      padding: 6px 14px;
    }
    .console-line { white-space: pre-wrap; }
    .output-toggle {
      background: none;
      border: 1px solid #1976d2;
      border-radius: 3px;
      color: #1976d2;
      cursor: pointer;
      margin-right: 12px;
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
  consoleOpen = false;

  /** Zoom that makes the widest window fit the viewport (1 when it already does) */
  scale = 1;

  /** Flat list of windows for template iteration */
  windowList: WindowState[] = [];

  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private applicationService: ApplicationService,
    private socketService: SocketService,
    private router: Router
  ) { }

  /** Plain DISPLAY output captured for the current application */
  get outputLines(): string[] {
    return (this.currentApp?.stdoutBuffer || []).map(l => l.content);
  }

  get currentFormName(): string | null {
    for (const win of this.windowList) {
      if (win.formDefinition) return win.formDefinition.name;
    }
    return null;
  }

  ngOnInit(): void {
    log.debug('[WorkspaceComponent] Initializing...');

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
    this.updateScale();
  }

  @HostListener('window:resize')
  onResize(): void {
    this.updateScale();
  }

  /**
   * Window geometry is in character cells (ch/em units of a 14px monospace font, ~8.4px per
   * column). Work out how wide the widest window needs to be and shrink to fit.
   */
  private updateScale(): void {
    const CHAR_PX = 14 * 0.6;
    const PADDING_PX = 32;
    const cols = this.windowList.reduce((m, w) => Math.max(m, (w.isMainScreen ? 0 : (w.x || 0)) + (w.width || 80)), 80);
    const needed = cols * CHAR_PX + PADDING_PX;
    const s = Math.min(1, window.innerWidth / needed);
    this.scale = Math.round(Math.max(0.4, s) * 100) / 100;
  }

  trackByWindowName(index: number, win: WindowState): string {
    return win.name;
  }

  /** Handle menu item clicks from WindowComponent */
  onMenuAction(item: MenuItem): void {
    log.debug('[WorkspaceComponent] Menu action:', item.label, item.code);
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
    log.debug('[WorkspaceComponent] Toolbar action:', item.label, item.code);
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
