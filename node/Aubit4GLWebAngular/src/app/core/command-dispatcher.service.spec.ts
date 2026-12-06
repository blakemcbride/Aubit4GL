import { TestBed } from '@angular/core/testing';
import { Injector } from '@angular/core';
import { CommandDispatcherService } from './command-dispatcher.service';
import { ApplicationService } from './application.service';
import { SocketService } from './socket.service';
import { Application, Envelope } from '../shared/models';

describe('CommandDispatcherService', () => {
  let service: CommandDispatcherService;
  let appService: ApplicationService;
  let socketService: SocketService;
  let injector: Injector;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        CommandDispatcherService,
        ApplicationService,
        {
          provide: SocketService,
          useValue: {
            sendTriggered: jasmine.createSpy('sendTriggered'),
            connect: () => Promise.resolve(),
            isConnected: () => true
          }
        }
      ]
    });

    service = TestBed.inject(CommandDispatcherService);
    appService = TestBed.inject(ApplicationService);
    socketService = TestBed.inject(SocketService);
    injector = TestBed.inject(Injector);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should dispatch envelope and create application', async () => {
    const envelope: Envelope = {
      ID: 1,
      PID: 12345,
      CONNUID: 'conn-001',
      EXECUID: 'exec-001',
      commands: [
        {
          type: 'PROGRAMSTARTUP',
          attributes: { PROGRAMNAME: 'test.4gl' }
        }
      ]
    };

    await service.dispatchEnvelope(envelope);

    const app = appService.getApplication('exec-001');
    expect(app).toBeTruthy();
    expect(app?.programName).toBe('test.4gl');
  });

  it('should attach envelope ID to commands', async () => {
    let capturedCommand: any;
    service.registerHandler('TEST', {
      handle: async (app: Application, cmd: any) => {
        capturedCommand = cmd;
      }
    });

    const envelope: Envelope = {
      ID: 999,
      PID: 12345,
      CONNUID: 'conn-001',
      EXECUID: 'exec-002',
      commands: [
        {
          type: 'TEST',
          attributes: { test: 'value' }
        }
      ]
    };

    await service.dispatchEnvelope(envelope);
    expect(capturedCommand._envelopeID).toBe(999);
  });

  it('should call handler.init(injector) if available', async () => {
    let initCalled = false;
    service.registerHandler('MENU', {
      init: (inj: Injector) => {
        initCalled = true;
      },
      handle: async () => {}
    });

    const envelope: Envelope = {
      ID: 1,
      PID: 12345,
      CONNUID: 'conn-001',
      EXECUID: 'exec-003',
      commands: [
        {
          type: 'MENU',
          attributes: {}
        }
      ]
    };

    await service.dispatchEnvelope(envelope);
    expect(initCalled).toBe(true);
  });

  it('should handle command errors gracefully', async () => {
    service.registerHandler('FATAL', {
      handle: async () => {
        throw new Error('Test error');
      }
    });

    const envelope: Envelope = {
      ID: 1,
      PID: 12345,
      CONNUID: 'conn-001',
      EXECUID: 'exec-004',
      commands: [
        {
          type: 'FATAL',
          attributes: {}
        }
      ]
    };

    // Should not throw - error is caught
    await service.dispatchEnvelope(envelope);
    expect(service.getStats().commandsErrored).toBeGreaterThan(0);
  });

  it('should provide dispatcher statistics', () => {
    const stats = service.getStats();
    expect(stats.commandsProcessed).toBeDefined();
    expect(stats.commandsErrored).toBeDefined();
    expect(stats.handlersCached).toBeDefined();
    expect(stats.handlersLoaded).toBeDefined();
    expect(stats.currentlyLoading).toBeDefined();
  });
});
