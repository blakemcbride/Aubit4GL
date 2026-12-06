/**
 * Integration Test Harness for Aubit4GL Angular Migration
 * 
 * Simulates the full command pipeline:
 * Server → ENVELOPE packet → CommandDispatcher → Handlers → TRIGGERED packet → Server
 */

import { TestBed, ComponentFixture } from '@angular/core/testing';
import { ApplicationService } from './core/application.service';
import { CommandDispatcherService } from './core/command-dispatcher.service';
import { SocketService } from './core/socket.service';
import { Envelope, Application } from './shared/models';

describe('E2E: Aubit4GL Command Pipeline', () => {
  let appService: ApplicationService;
  let commandDispatcher: CommandDispatcherService;
  let socketService: SocketService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        ApplicationService,
        CommandDispatcherService,
        {
          provide: SocketService,
          useValue: {
            sendTriggered: jasmine.createSpy('sendTriggered').and.returnValue(undefined),
            connect: () => Promise.resolve(),
            isConnected: () => true,
            getConnectionStatus$: () => ({
              subscribe: (cb: any) => {
                cb(true);
                return { unsubscribe: () => {} };
              }
            }),
            getCommands$: () => ({
              subscribe: () => ({ unsubscribe: () => {} })
            }),
            getErrors$: () => ({
              subscribe: () => ({ unsubscribe: () => {} })
            })
          }
        }
      ]
    });

    appService = TestBed.inject(ApplicationService);
    commandDispatcher = TestBed.inject(CommandDispatcherService);
    socketService = TestBed.inject(SocketService);
  });

  describe('Scenario 1: Program Startup → Menu → User Selection → TRIGGERED', () => {
    it('should handle complete menu workflow', async () => {
      // Step 1: Server sends PROGRAMSTARTUP envelope
      const programStartupEnvelope: Envelope = {
        ID: 100,
        PID: 5000,
        CONNUID: 'conn-test-001',
        EXECUID: 'exec-test-001',
        commands: [
          {
            type: 'PROGRAMSTARTUP',
            attributes: {
              PROGRAMNAME: 'inventory.4gl'
            }
          }
        ]
      };

      await commandDispatcher.dispatchEnvelope(programStartupEnvelope);

      // Verify application was created
      const app = appService.getApplication('exec-test-001');
      expect(app).toBeTruthy();
      expect(app?.programName).toBe('inventory.4gl');
      expect(app?.windows.has('_screen')).toBe(true);

      // Step 2: Server sends MENU envelope
      const menuEnvelope: Envelope = {
        ID: 101,
        PID: 5000,
        CONNUID: 'conn-test-001',
        EXECUID: 'exec-test-001',
        commands: [
          {
            type: 'MENU',
            attributes: {
              title: 'MAIN'
            },
            menucommands: [
              {
                menucommand: [
                  { text: 'View Items', id: 'view' },
                  { text: 'Add Item', id: 'add' },
                  { text: 'Exit', id: 'exit' }
                ]
              }
            ]
          }
        ]
      };

      // In a real scenario, user would click "View Items"
      // For testing, we simulate the response
      await commandDispatcher.dispatchEnvelope(menuEnvelope);

      // Verify menu was captured in app state
      expect(app?.currentMenu).toBeTruthy();
      expect(app?.currentMenu?.options.length).toBe(3);

      // Step 3: Verify TRIGGERED packet would be sent
      // (In real usage, handler sends TRIGGERED when user clicks menu option)
      // This is tested in handlers.spec.ts
    });
  });

  describe('Scenario 2: Application Lifecycle', () => {
    it('should handle multi-application scenario', async () => {
      // User starts two programs simultaneously
      const env1: Envelope = {
        ID: 200,
        PID: 5001,
        CONNUID: 'conn-test-001',
        EXECUID: 'exec-app-001',
        commands: [
          {
            type: 'PROGRAMSTARTUP',
            attributes: { PROGRAMNAME: 'app1.4gl' }
          }
        ]
      };

      const env2: Envelope = {
        ID: 201,
        PID: 5002,
        CONNUID: 'conn-test-001',
        EXECUID: 'exec-app-002',
        commands: [
          {
            type: 'PROGRAMSTARTUP',
            attributes: { PROGRAMNAME: 'app2.4gl' }
          }
        ]
      };

      await commandDispatcher.dispatchEnvelope(env1);
      await commandDispatcher.dispatchEnvelope(env2);

      // Verify both applications exist
      const app1 = appService.getApplication('exec-app-001');
      const app2 = appService.getApplication('exec-app-002');
      
      expect(app1).toBeTruthy();
      expect(app2).toBeTruthy();
      expect(app1?.programName).toBe('app1.4gl');
      expect(app2?.programName).toBe('app2.4gl');

      // Verify application list
      const allApps = appService.getAllApplications();
      expect(allApps.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Scenario 3: Error Handling', () => {
    it('should handle unknown command gracefully', async () => {
      const envelope: Envelope = {
        ID: 300,
        PID: 5003,
        CONNUID: 'conn-test-001',
        EXECUID: 'exec-test-003',
        commands: [
          {
            type: 'UNKNOWN_COMMAND',
            attributes: {}
          }
        ]
      };

      // Should not throw
      await expect(commandDispatcher.dispatchEnvelope(envelope))
        .resolves
        .toBeDefined();

      const stats = commandDispatcher.getStats();
      expect(stats.commandsProcessed).toBeGreaterThan(0);
    });

    it('should handle envelope with no commands', async () => {
      const envelope: Envelope = {
        ID: 301,
        PID: 5004,
        CONNUID: 'conn-test-001',
        EXECUID: 'exec-test-004',
        commands: []
      };

      await expect(commandDispatcher.dispatchEnvelope(envelope))
        .resolves
        .toBeDefined();
    });
  });

  describe('Envelope ID Tracking', () => {
    it('should attach envelope ID to all commands', async () => {
      let capturedEnvelopeId: number | undefined;

      // Register a test handler
      commandDispatcher.registerHandler('TEST_TRACKER', {
        handle: async (app: Application, cmd: any) => {
          capturedEnvelopeId = cmd._envelopeID;
        }
      });

      const envelope: Envelope = {
        ID: 42,
        PID: 5005,
        CONNUID: 'conn-test-001',
        EXECUID: 'exec-test-005',
        commands: [
          {
            type: 'TEST_TRACKER',
            attributes: {}
          }
        ]
      };

      await commandDispatcher.dispatchEnvelope(envelope);
      expect(capturedEnvelopeId).toBe(42);
    });
  });

  describe('Statistics & Monitoring', () => {
    it('should track command processing statistics', async () => {
      const initialStats = commandDispatcher.getStats();

      const envelope: Envelope = {
        ID: 400,
        PID: 5006,
        CONNUID: 'conn-test-001',
        EXECUID: 'exec-test-006',
        commands: [
          {
            type: 'PROGRAMSTARTUP',
            attributes: { PROGRAMNAME: 'stats.4gl' }
          }
        ]
      };

      await commandDispatcher.dispatchEnvelope(envelope);

      const finalStats = commandDispatcher.getStats();
      expect(finalStats.commandsProcessed).toBeGreaterThan(
        initialStats.commandsProcessed
      );
    });

    it('should report handler cache status', () => {
      const stats = commandDispatcher.getStats();
      expect(stats).toHaveProperty('handlersLoaded');
      expect(stats).toHaveProperty('handlersCached');
      expect(stats).toHaveProperty('currentlyLoading');
    });
  });
});
