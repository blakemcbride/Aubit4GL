import { TestBed } from '@angular/core/testing';
import { Injector } from '@angular/core';
import { MenuHandler } from './menu.handler';
import { PromptHandler } from './prompt.handler';
import { SocketService } from '../../core/socket.service';
import { Application, Command } from '../../shared/models';

describe('MenuHandler', () => {
  let handler: MenuHandler;
  let socketService: SocketService;
  let mockApp: Application;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SocketService,
          useValue: {
            sendTriggered: jasmine.createSpy('sendTriggered'),
            isConnected: () => true
          }
        }
      ]
    });

    socketService = TestBed.inject(SocketService);
    handler = new MenuHandler();

    mockApp = {
      pid: 12345,
      connGuid: 'conn-001',
      execGuid: 'exec-001',
      windows: new Map(),
      windowStack: [],
      currentWindow: null,
      forms: new Map(),
      contexts: new Map(),
      options: { formLine: 3, menuLine: 1 },
      lastFocusField: null
    };
  });

  it('should initialize with SocketService', () => {
    const injector = TestBed.inject(Injector);
    handler.init(injector);
    expect(handler['socketService']).toBeTruthy();
  });

  it('should parse menu options from command', async () => {
    const command: Command = {
      type: 'MENU',
      attributes: { title: 'MAIN' },
      menucommands: [
        {
          menucommand: [
            { text: 'Option 1', id: 'opt1' },
            { text: 'Option 2', id: 'opt2' }
          ]
        }
      ]
    };

    // Minimal test: just verify no crash
    // Full integration test would mock DOM and check menu rendering
    await handler.handle(mockApp, command);
    expect(mockApp.currentMenu).toBeTruthy();
  });
});

describe('PromptHandler', () => {
  let handler: PromptHandler;
  let socketService: SocketService;
  let mockApp: Application;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SocketService,
          useValue: {
            sendTriggered: jasmine.createSpy('sendTriggered'),
            isConnected: () => true
          }
        }
      ]
    });

    socketService = TestBed.inject(SocketService);
    handler = new PromptHandler();

    mockApp = {
      pid: 12345,
      connGuid: 'conn-001',
      execGuid: 'exec-001',
      windows: new Map(),
      windowStack: [],
      currentWindow: null,
      forms: new Map(),
      contexts: new Map(),
      options: { formLine: 3, menuLine: 1 },
      lastFocusField: null
    };
  });

  it('should initialize with SocketService', () => {
    const injector = TestBed.inject(Injector);
    handler.init(injector);
    expect(handler['socketService']).toBeTruthy();
  });

  it('should extract message from command attributes', async () => {
    const command: Command = {
      type: 'PROMPT',
      attributes: { message: 'Enter value: ', fieldname: 'user_input' }
    };

    // Minimal test - full integration would mock user input
    await handler.handle(mockApp, command);
  });
});
