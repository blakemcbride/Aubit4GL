import { inheritedLineOptions } from '../shared/utils/line-options';
import { CommandHandler } from '../core/command-dispatcher.service';
import { Application, Command, WindowState } from '../shared/models';
import { Injector } from '@angular/core';
import { ApplicationService } from '../core/application.service';
import { log } from '../shared/utils/log';

/**
 * ProgramStartupHandler - Creates main screen window via ApplicationService.
 * No DOM manipulation — the WindowComponent handles rendering.
 */
export class ProgramstartupHandler implements CommandHandler {
  private applicationService?: ApplicationService;

  init(injector: Injector): void {
    try {
      this.applicationService = injector.get(ApplicationService);
    } catch (e) {
      console.warn('[ProgramstartupHandler] ApplicationService not available:', e);
    }
  }

  async handle(app: Application, command: Command): Promise<void> {
    const programName = command.attributes?.['PROGRAMNAME'] || command.attributes?.['programname'] || 'Aubit 4GL Application';
    app.programName = programName;

    // Capture DBDATE from the startup environment — the authoritative DATE
    // display format (e.g. "MDY4/" = MM/DD/YYYY).
    const cmd = command as any;
    const env: any[] = cmd.EnvironmentVariables ?? cmd.env ?? command.attributes?.['EnvironmentVariables'] ?? [];
    for (const e of env) {
      if (e && (e.name === 'DBDATE' || e.NAME === 'DBDATE')) {
        app.dbDate = String(e.value ?? e.VALUE ?? '');
        if (this.applicationService) this.applicationService.dbDate = app.dbDate;
        log.debug('[ProgramStartupHandler] DBDATE =', app.dbDate);
      }
    }

    const screenWindow: WindowState = {
      name: '_screen',
      title: this.formatProgramName(programName),
      x: 0, y: 0, width: 80, height: 24,
      visible: true, border: false, isMainScreen: true,
      formLine: app.options?.formLine || 3,
      lineOptions: inheritedLineOptions(app),
      menuLine: app.options?.menuLine || 1,
      messageLine: 23, promptLine: 0
    };

    if (this.applicationService) {
      this.applicationService.setWindow(app, '_screen', screenWindow);
    } else {
      app.windows.set('_screen', screenWindow);
      app.windowStack.push('_screen');
    }
    app.currentWindow = '_screen';

    log.debug('[ProgramStartupHandler] Created _screen window for:', programName);
  }

  private formatProgramName(name: string): string {
    const basename = name.split('/').pop() || name;
    return basename.charAt(0).toUpperCase() + basename.slice(1);
  }
}
