import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { SocketService } from './core/socket.service';
import { AuthService, AuthState } from './core/auth.service';
import { ApplicationService } from './core/application.service';
import { CommandDispatcherService } from './core/command-dispatcher.service';
import { Envelope } from './shared/models';

/**
 * AppComponent
 * 
 * Root component of the Angular application.
 * 
 * Responsibilities:
 * - Initialize core services
 * - Listen for ENVELOPE commands from server
 * - Dispatch commands to appropriate handlers
 * - Manage application lifecycle
 * - Handle global errors and disconnections
 */
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet],
  template: `
    <div class="aubit-app" [class.authenticated]="authState.isAuthenticated">
      
      <!-- Loading/Connection Status -->
      <div class="connection-status" *ngIf="!socketConnected && authState.isAuthenticated">
        <div class="status-indicator warning">
          <span class="icon">⚠</span>
          <span class="message">Connecting to server...</span>
        </div>
      </div>

      <!-- Error Display -->
      <div class="error-container" *ngIf="errorMessage">
        <div class="error-message">
          <span class="icon">✗</span>
          <span class="message">{{ errorMessage }}</span>
          <button (click)="clearError()" class="close-btn">×</button>
        </div>
      </div>

      <!-- Main Application Area -->
      <router-outlet></router-outlet>

      <!-- Debug Info (only in development) -->
      <div class="debug-info" *ngIf="showDebug">
        <h4>Debug Information</h4>
        <div class="debug-row">
          <span class="label">Socket:</span>
          <span class="value" [class.connected]="socketConnected">
            {{ socketConnected ? 'Connected' : 'Disconnected' }}
          </span>
        </div>
        <div class="debug-row">
          <span class="label">User:</span>
          <span class="value">{{ authState.username || 'Not logged in' }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Applications:</span>
          <span class="value">{{ applicationCount }}</span>
        </div>
        <div class="debug-row">
          <span class="label">Commands:</span>
          <span class="value">{{ commandsProcessed }}</span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .aubit-app {
      width: 100%;
      height: 100vh;
      overflow: hidden;
      background-color: #000;
      color: #0f0;
      font-family: 'Courier New', monospace;
    }

    .connection-status {
      position: fixed;
      top: 10px;
      right: 10px;
      z-index: 10000;
    }

    .status-indicator {
      padding: 10px 15px;
      border-radius: 4px;
      display: flex;
      align-items: center;
      gap: 8px;
      background-color: rgba(255, 255, 255, 0.1);
      backdrop-filter: blur(10px);
    }

    .status-indicator.warning {
      border: 1px solid #ff9800;
      color: #ff9800;
    }

    .error-container {
      position: fixed;
      top: 10px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 10001;
      max-width: 600px;
    }

    .error-message {
      padding: 15px 20px;
      background-color: rgba(244, 67, 54, 0.95);
      color: white;
      border-radius: 4px;
      display: flex;
      align-items: center;
      gap: 10px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }

    .error-message .icon {
      font-size: 20px;
      font-weight: bold;
    }

    .error-message .message {
      flex: 1;
    }

    .error-message .close-btn {
      background: none;
      border: none;
      color: white;
      font-size: 24px;
      cursor: pointer;
      padding: 0;
      width: 24px;
      height: 24px;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .error-message .close-btn:hover {
      opacity: 0.8;
    }

    .debug-info {
      position: fixed;
      bottom: 10px;
      right: 10px;
      background-color: rgba(0, 0, 0, 0.9);
      border: 1px solid #0f0;
      padding: 10px;
      border-radius: 4px;
      font-size: 12px;
      min-width: 200px;
      z-index: 9999;
    }

    .debug-info h4 {
      margin: 0 0 8px 0;
      color: #0f0;
      font-size: 14px;
    }

    .debug-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
    }

    .debug-row .label {
      color: #888;
    }

    .debug-row .value {
      color: #0f0;
    }

    .debug-row .value.connected {
      color: #4caf50;
    }
  `]
})
export class AppComponent implements OnInit, OnDestroy {
  title = 'Aubit 4GL Web Interface (Angular)';
  
  authState: AuthState = {
    isAuthenticated: false,
    username: null,
    sessionId: null
  };
  
  socketConnected = false;
  errorMessage = '';
  showDebug = false;
  applicationCount = 0;
  commandsProcessed = 0;

  private destroy$ = new Subject<void>();

  constructor(
    private socketService: SocketService,
    private authService: AuthService,
    private applicationService: ApplicationService,
    private commandDispatcher: CommandDispatcherService
  ) {
    console.log('[AppComponent] Initializing...');
    
    // Enable debug mode if URL contains ?debug=true
    const urlParams = new URLSearchParams(window.location.search);
    this.showDebug = urlParams.get('debug') === 'true';
  }

  ngOnInit(): void {
    console.log('[AppComponent] Component initialized');

    // Subscribe to authentication state
    this.authService.getAuthState$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(state => {
        console.log('[AppComponent] Auth state changed:', state);
        this.authState = state;
      });

    // Subscribe to socket connection status
    this.socketService.getConnectionStatus$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(connected => {
        console.log('[AppComponent] Socket connection status:', connected);
        this.socketConnected = connected;
        
        if (!connected && this.authState.isAuthenticated) {
          this.showError('Connection lost. Please refresh the page.');
        }
      });

    // Subscribe to socket errors
    this.socketService.getErrors$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(error => {
        console.error('[AppComponent] Socket error:', error);
        this.showError(`Connection error: ${error.message}`);
      });

    // Subscribe to incoming commands
    this.socketService.getCommands$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(async (envelope: Envelope) => {
        console.log('[AppComponent] Received envelope:', envelope);
        
        try {
          await this.commandDispatcher.dispatchEnvelope(envelope);
          this.commandsProcessed++;
        } catch (error: any) {
          console.error('[AppComponent] Error dispatching envelope:', error);
          this.showError(`Command error: ${error.message}`);
        }
      });

    // Subscribe to applications list (for debug info)
    this.applicationService.getApplicationsList$()
      .pipe(takeUntil(this.destroy$))
      .subscribe(apps => {
        this.applicationCount = apps.length;
      });

    // Handle window close/refresh
    window.addEventListener('beforeunload', this.handleBeforeUnload.bind(this));
  }

  ngOnDestroy(): void {
    console.log('[AppComponent] Component destroying');
    
    this.destroy$.next();
    this.destroy$.complete();
    
    // Cleanup
    this.authService.logout();
    window.removeEventListener('beforeunload', this.handleBeforeUnload.bind(this));
  }

  /**
   * Show error message
   */
  private showError(message: string): void {
    this.errorMessage = message;
    
    // Auto-clear after 10 seconds
    setTimeout(() => {
      if (this.errorMessage === message) {
        this.clearError();
      }
    }, 10000);
  }

  /**
   * Clear error message
   */
  clearError(): void {
    this.errorMessage = '';
  }

  /**
   * Handle browser window close/refresh
   */
  private handleBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.authState.isAuthenticated) {
      // Prompt user before leaving
      event.preventDefault();
      event.returnValue = '';
    }
  }
}
