import { Injectable, NgZone } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject, BehaviorSubject, of, timer } from 'rxjs';
import { switchMap, map, distinctUntilChanged } from 'rxjs/operators';
import { Envelope, TriggeredPacket } from '../shared/models';
import { log } from '../shared/utils/log';

/**
 * SocketService
 * 
 * Manages WebSocket connection to the Node.js server using Socket.IO.
 * Handles bidirectional communication:
 * - Receives ENVELOPE packets from server (commands)
 * - Sends TRIGGERED packets to server (user interactions)
 * 
 * This service maintains compatibility with the existing server.js Socket.IO implementation.
 */
/**
 * Connection lifecycle as the user should see it:
 * - idle:         not logged in / deliberately closed
 * - connected:    live
 * - reconnecting: transport dropped; the server keeps the 4GL program for a grace period
 * - lost:         gave up reconnecting
 * - expired:      reconnected, but the server had already ended the program
 */
export type ConnectionState = 'idle' | 'connected' | 'reconnecting' | 'lost' | 'expired';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private resumeToken: string | null = null;
  private hasConnectedBefore = false;
  private connectionStateSubject = new BehaviorSubject<ConnectionState>('idle');

  /** true from sending a TRIGGERED reply until the program's next envelope arrives */
  private busySubject = new BehaviorSubject<boolean>(false);

  /**
   * UI-facing busy flag: only reports busy after BUSY_DELAY_MS, so fast round trips
   * don't flicker an indicator; the program blocking (SLEEP, slow query) does show it.
   */
  readonly busy$: Observable<boolean> = this.busySubject.pipe(
    switchMap(b => b ? timer(SocketService.BUSY_DELAY_MS).pipe(map(() => true)) : of(false)),
    distinctUntilChanged()
  );
  private static readonly BUSY_DELAY_MS = 400;

  constructor(private zone: NgZone) {}

  private setBusy(busy: boolean): void {
    this.zone.run(() => this.busySubject.next(busy));
  }

  /** Emit a state change inside Angular's zone so the banner re-renders */
  private setState(state: ConnectionState): void {
    this.zone.run(() => this.connectionStateSubject.next(state));
  }
  private socket: Socket | null = null;
  private commandSubject = new Subject<Envelope>();
  private connectionStatusSubject = new BehaviorSubject<boolean>(false);
  private errorSubject = new Subject<Error>();

  /**
   * Connect to Socket.IO server
   * @param url Server URL (default: window.location.origin)
   * @returns Observable that emits true when connected
   */
  connect(url?: string): Observable<boolean> {
    return new Observable(observer => {
      const serverUrl = url || window.location.origin;
      
      log.debug('[SocketService] Connecting to:', serverUrl);

      this.socket = this.zone.run(() => io(serverUrl, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 20   // ~100 s at the 5 s cap; covers the server's 60 s resume grace
      }));

      // Test hook (tools/browser-e2e.js reconnect): simulate a network drop without a
      // deliberate disconnect, so socket.io auto-reconnect and session resume run.
      (window as any).__a4glTest = {
        dropTransport: () => (this.socket as any)?.io?.engine?.close()
      };

      // Connection established
      this.socket.on('connect', () => {
        log.info('[SocketService] Connected! Socket ID:', this.socket?.id);
        this.connectionStatusSubject.next(true);
        if (this.hasConnectedBefore && this.resumeToken) {
          // Reconnected after a drop: ask the server to re-attach us to our program
          log.info('[SocketService] Reconnected - requesting session resume');
          this.socket?.emit('resumeProgram', { resumeToken: this.resumeToken });
        } else {
          this.setState('connected');
        }
        this.hasConnectedBefore = true;
        observer.next(true);
        observer.complete();
      });

      // Server hands us the token that lets us resume after a dropped connection
      this.socket.on('session', (data: { resumeToken: string; resumed?: boolean }) => {
        this.resumeToken = data.resumeToken;
        if (data.resumed) {
          log.info('[SocketService] Session resumed');
          this.setState('connected');
        }
      });

      this.socket.io.on('reconnect_failed', () => {
        console.error('[SocketService] Gave up reconnecting');
        this.setState('lost');
      });

      // Receive ENVELOPE commands from server
      this.socket.on('command', (data: any) => {
        log.debug('[SocketService] Received command envelope:', data);
        this.setBusy(false);
        
        try {
          const envelope = this.parseEnvelope(data);
          this.commandSubject.next(envelope);
        } catch (error) {
          console.error('[SocketService] Error parsing envelope:', error);
          this.errorSubject.next(error as Error);
        }
      });

      // Handle disconnection
      this.socket.on('disconnect', (reason: string) => {
        log.debug('[SocketService] Disconnected:', reason);
        this.connectionStatusSubject.next(false);
        this.setBusy(false);
        // 'io client disconnect' = we closed it ourselves; anything else is a drop
        if (reason !== 'io client disconnect' && this.resumeToken) {
          this.setState('reconnecting');
        }
      });

      // Handle connection errors
      this.socket.on('connect_error', (error: Error) => {
        console.error('[SocketService] Connection error:', error);
        this.errorSubject.next(error);
        observer.error(error);
      });

      // Handle server errors
      this.socket.on('error', (error: Error) => {
        console.error('[SocketService] Socket error:', error);
        if ((error as any)?.code === 'RESUME_FAILED') {
          this.resumeToken = null;
          this.setState('expired');
        }
        this.errorSubject.next(error);
      });
    });
  }

  /**
   * Send TRIGGERED packet to server
   * This is called after user interactions (key press, field exit, etc.)
   * 
   * @param packet TRIGGERED packet matching server expectations
   */
  sendTriggered(packet: TriggeredPacket): void {
    if (!this.socket || !this.socket.connected) {
      console.error('[SocketService] Cannot send - socket not connected');
      throw new Error('Socket not connected');
    }

    log.debug('[BROWSER] ===== SENDING TRIGGERED RESPONSE =====');
    log.debug('[BROWSER] Envelope ID:', packet.ENVELOPEID);
    if (log.debugOn) log.debug('[BROWSER] Full Packet:', JSON.stringify(packet, null, 2));
    if (packet.ID) {
      log.debug('[BROWSER] MENU Response - ID:', packet.ID);
    } else if (packet.INFIELD) {
      log.debug('[BROWSER] INPUT Response - Field:', packet.INFIELD, 'LastKey:', packet.LASTKEY);
      log.debug('[BROWSER] SVS Array:', packet.SVS);
    }
    log.debug('[BROWSER] ==========================================');
    
    // Send to server - matches existing server.js 'trigger' event handler
    this.socket.emit('trigger', packet);
    this.setBusy(true);
  }

  /**
   * Send raw event to server (for special cases)
   */
  emit(eventName: string, data: any): void {
    if (!this.socket || !this.socket.connected) {
      throw new Error('Socket not connected');
    }
    this.socket.emit(eventName, data);
  }

  /**
   * Observable stream of ENVELOPE commands from server
   */
  getCommands$(): Observable<Envelope> {
    return this.commandSubject.asObservable();
  }

  /**
   * Observable stream of connection status
   */
  getConnectionStatus$(): Observable<boolean> {
    return this.connectionStatusSubject.asObservable();
  }

  /**
   * Observable stream of errors
   */
  getErrors$(): Observable<Error> {
    return this.errorSubject.asObservable();
  }

  /**
   * Observable stream of the user-facing connection state
   */
  getConnectionState$(): Observable<ConnectionState> {
    return this.connectionStateSubject.asObservable();
  }

  /**
   * Tell the server to end our program now (tab closing), instead of holding it
   * for the resume grace period. Best effort.
   */
  endSession(): void {
    if (this.socket?.connected) {
      this.socket.emit('endSession', {});
    }
  }

  /**
   * Check if currently connected
   */
  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  /**
   * Disconnect from server
   */
  disconnect(): void {
    if (this.socket) {
      log.debug('[SocketService] Disconnecting...');
      this.socket.disconnect();
      this.socket = null;
      this.resumeToken = null;
      this.hasConnectedBefore = false;
      this.connectionStatusSubject.next(false);
      this.setState('idle');
    }
  }

  /**
   * Parse ENVELOPE from server data
   * Handles both XML and JSON formats
   */
  private parseEnvelope(data: any): Envelope {
    // If data is already parsed JSON object
    if (typeof data === 'object' && data.ID !== undefined) {
      return this.normalizeEnvelope(data);
    }

    // If data is XML string
    if (typeof data === 'string' && data.trim().startsWith('<')) {
      return this.parseXMLEnvelope(data);
    }

    // If data is JSON string
    if (typeof data === 'string') {
      try {
        const parsed = JSON.parse(data);
        return this.normalizeEnvelope(parsed);
      } catch (error) {
        throw new Error('Failed to parse envelope data');
      }
    }

    throw new Error('Unknown envelope format');
  }

  /**
   * Parse XML ENVELOPE to TypeScript object
   */
  private parseXMLEnvelope(xmlString: string): Envelope {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, 'text/xml');
    
    const envelopeEl = xmlDoc.querySelector('ENVELOPE');
    if (!envelopeEl) {
      throw new Error('Invalid XML: missing ENVELOPE tag');
    }

    const envelope: Envelope = {
      ID: envelopeEl.getAttribute('ID') || '0',
      PID: parseInt(envelopeEl.getAttribute('PID') || '0', 10),
      CONNUID: envelopeEl.getAttribute('CONNUID') || '',
      EXECUID: envelopeEl.getAttribute('EXECUID') || '',
      commands: []
    };

    // Parse child command elements
    const commandEls = Array.from(envelopeEl.children);
    for (const cmdEl of commandEls) {
      const command: any = {
        type: cmdEl.tagName,
        attributes: {}
      };

      // Extract attributes
      for (const attr of Array.from(cmdEl.attributes)) {
        command.attributes[attr.name] = attr.value;
      }

      // Extract child elements (for complex commands like OPENFORM)
      if (cmdEl.children.length > 0) {
        command.children = Array.from(cmdEl.children).map(child => ({
          type: child.tagName,
          attributes: this.getElementAttributes(child),
          textContent: child.textContent
        }));
      }

      envelope.commands.push(command);
    }

    return envelope;
  }

  /**
   * Extract all attributes from an XML element
   */
  private getElementAttributes(element: Element): Record<string, string> {
    const attrs: Record<string, string> = {};
    for (const attr of Array.from(element.attributes)) {
      attrs[attr.name] = attr.value;
    }
    return attrs;
  }

  /**
   * Normalize envelope structure (ensure consistent format)
   */
  private normalizeEnvelope(data: any): Envelope {
    return {
      ID: String(data.ID ?? data.id ?? '0'),
      PID: data.PID || data.pid || 0,
      CONNUID: data.CONNUID || data.connGuid || '',
      EXECUID: data.EXECUID || data.execGuid || '',
      commands: Array.isArray(data.commands) ? data.commands : []
    };
  }
}
