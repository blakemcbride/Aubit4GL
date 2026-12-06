import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { SocketService } from './socket.service';
import { ApplicationService } from './application.service';
import { HttpClient } from '@angular/common/http';
import { log } from '../shared/utils/log';

/**
 * Authentication state
 */
export interface AuthState {
  isAuthenticated: boolean;
  username: string | null;
  sessionId: string | null;
}

/**
 * Available 4GL application from applications.json
 */
export interface AvailableApplication {
  name: string;
  description?: string;
  path?: string;
  ssh?: {
    host?: string;
    username?: string;
    password?: string;
    privateKey?: string;
    path?: string;
  };
}

/**
 * AuthService
 * 
 * Handles user authentication and session management.
 * 
 * Authentication flow:
 * 1. Load available applications from /api/applications
 * 2. User selects application and enters credentials
 * 3. Connect to Socket.IO server
 * 4. Perform PAM authentication handshake with server
 * 5. Server spawns 4GL program with user's credentials
 * 6. Client receives initial ENVELOPE and begins application
 * 
 * This matches the existing ExtJS authentication flow.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private authStateSubject = new BehaviorSubject<AuthState>({
    isAuthenticated: false,
    username: null,
    sessionId: null
  });

  constructor(
    private socketService: SocketService,
    private applicationService: ApplicationService,
    private http: HttpClient
  ) {
    log.debug('[AuthService] Service initialized');
  }

  /**
   * Load available applications from server
   * Matches ExtJS endpoint: /services/applications
   */
  async loadAvailableApplications(): Promise<AvailableApplication[]> {
    try {
      log.debug('[AuthService] Loading available applications...');
      const apps = await firstValueFrom(
        this.http.get<any[]>('/services/applications')
      );
      log.debug('[AuthService] Loaded applications:', apps);
      
      // Transform to include description (name is always present)
      return apps.map(app => ({
        name: app.name,
        description: app.description || app.name,
        path: app.path || undefined,
        ssh: app.ssh || undefined
      }));
    } catch (error) {
      console.error('[AuthService] Failed to load applications:', error);
      // Return empty array - let user see the error
      throw error;
    }
  }

 /**
   * Is the server a developer server (server-dev.js), which an editor may sign in to by itself?
   * A normal server has no such endpoint, so any failure means "no".
   */
  async isDevMode(): Promise<boolean> {
    try {
      const r = await firstValueFrom(this.http.get<{ devMode?: boolean }>('/services/dev-mode'));
      return r?.devMode === true;
    } catch {
      return false;
    }
  }

  /**
   * Perform login
   * 
   * @param username PAM username
   * @param password PAM password
   * @param programName 4GL program to run
   * @returns Promise<boolean> true if login successful
   */
  async login(username: string, password: string, programName: string, devSecret?: string): Promise<boolean> {
    try {
      log.debug('[AuthService] Logging in:', { username, programName });

      // Step 1: Connect to Socket.IO server
      const connected = await firstValueFrom(this.socketService.connect());
      if (!connected) {
        throw new Error('Failed to connect to server');
      }

      // Step 2: Send authentication request
      // NOTE: This should match the authentication protocol expected by server.js
      // The exact handshake may need adjustment based on actual server implementation
      const authResult = await this.performAuthHandshake(username, password, programName, devSecret);

      if (authResult.success) {
        // Update auth state
        this.authStateSubject.next({
          isAuthenticated: true,
          username: username,
          sessionId: authResult.sessionId || null
        });

        log.debug('[AuthService] Login successful, starting program...');
        
        // Step 3: Tell server to start the 4GL program
        // Server derives user/program from the one-time token issued at login
        this.socketService.emit('startProgram', {
          token: authResult.startToken
        });
        
        return true;
      } else {
        console.error('[AuthService] Login failed:', authResult.error);
        this.socketService.disconnect();
        return false;
      }

    } catch (error) {
      console.error('[AuthService] Login error:', error);
      this.socketService.disconnect();
      return false;
    }
  }

  /**
   * Perform authentication handshake with server
   * Uses PAM authentication via /auth/login endpoint (matches ExtJS)
   */
  private async performAuthHandshake(
    username: string, 
    password: string, 
    programName: string,
    devSecret?: string
  ): Promise<{ success: boolean; sessionId?: string; startToken?: string; error?: string }> {
    try {
      // POST to /auth/login with credentials
      const authResponse = await firstValueFrom(
        this.http.post<any>('/auth/login', {
          username,
          password,
          program: programName,
          ...(devSecret ? { devSecret } : {})
        })
      );

      if (authResponse.success) {
        log.debug('[AuthService] Authentication successful');
        return {
          success: true,
          sessionId: authResponse.sessionId,
          startToken: authResponse.startToken
        };
      } else {
        return {
          success: false,
          error: authResponse.error || 'Authentication failed'
        };
      }

    } catch (error: any) {
      console.error('[AuthService] Auth handshake error:', error);
      
      // Extract error message from HTTP error response
      let errorMessage = 'Authentication failed';
      if (error.error?.error) {
        errorMessage = error.error.error;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return {
        success: false,
        error: errorMessage
      };
    }
  }

  /**
   * Logout and cleanup
   */
  logout(): void {
    log.debug('[AuthService] Logging out...');

    // Disconnect socket
    this.socketService.disconnect();

    // Cleanup all applications
    this.applicationService.cleanup();

    // Clear auth state
    this.authStateSubject.next({
      isAuthenticated: false,
      username: null,
      sessionId: null
    });

    log.debug('[AuthService] Logout complete');
  }

  /**
   * Observable of authentication state
   */
  getAuthState$(): Observable<AuthState> {
    return this.authStateSubject.asObservable();
  }

  /**
   * Check if currently authenticated (synchronous)
   */
  isAuthenticated(): boolean {
    return this.authStateSubject.value.isAuthenticated;
  }

  /**
   * Get current username (synchronous)
   */
  getUsername(): string | null {
    return this.authStateSubject.value.username;
  }

  /**
   * Get current session ID (synchronous)
   */
  getSessionId(): string | null {
    return this.authStateSubject.value.sessionId;
  }
}
