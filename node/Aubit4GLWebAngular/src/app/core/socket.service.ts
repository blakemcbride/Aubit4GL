import { Injectable } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Observable, Subject, BehaviorSubject } from 'rxjs';
import { Envelope, TriggeredPacket } from '../shared/models';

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
@Injectable({
  providedIn: 'root'
})
export class SocketService {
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
      
      console.log('[SocketService] Connecting to:', serverUrl);

      this.socket = io(serverUrl, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5
      });

      // Connection established
      this.socket.on('connect', () => {
        console.log('[SocketService] Connected! Socket ID:', this.socket?.id);
        this.connectionStatusSubject.next(true);
        observer.next(true);
        observer.complete();
      });

      // Receive ENVELOPE commands from server
      this.socket.on('command', (data: any) => {
        console.log('[SocketService] Received command envelope:', data);
        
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
        console.log('[SocketService] Disconnected:', reason);
        this.connectionStatusSubject.next(false);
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

    console.log('[BROWSER] ===== SENDING TRIGGERED RESPONSE =====');
    console.log('[BROWSER] Envelope ID:', packet.ENVELOPEID);
    console.log('[BROWSER] Full Packet:', JSON.stringify(packet, null, 2));
    if (packet.ID) {
      console.log('[BROWSER] MENU Response - ID:', packet.ID);
    } else if (packet.INFIELD) {
      console.log('[BROWSER] INPUT Response - Field:', packet.INFIELD, 'LastKey:', packet.LASTKEY);
      console.log('[BROWSER] SVS Array:', packet.SVS);
    }
    console.log('[BROWSER] ==========================================');
    
    // Send to server - matches existing server.js 'trigger' event handler
    this.socket.emit('trigger', packet);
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
      console.log('[SocketService] Disconnecting...');
      this.socket.disconnect();
      this.socket = null;
      this.connectionStatusSubject.next(false);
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
