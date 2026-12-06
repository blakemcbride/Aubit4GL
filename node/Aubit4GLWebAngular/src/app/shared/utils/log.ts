/**
 * Levelled logger. Replaces bare console.log so the production console is quiet and
 * large payloads aren't serialised on every envelope.
 *
 * Level (read on every call, so it can be changed at runtime without a rebuild):
 *   localStorage.a4glLog = 'debug' | 'info' | 'warn' | 'error' | 'silent'   (default 'info')
 *   or open the app with ?log=debug
 * `debug` is the old firehose (every envelope, every handler). Warnings and errors always
 * go to console.warn / console.error.
 */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

const ORDER: Record<LogLevel, number> = { debug: 0, info: 1, warn: 2, error: 3, silent: 4 };

function currentLevel(): LogLevel {
  try {
    const fromUrl = new URLSearchParams(window.location.search).get('log');
    const v = (fromUrl || window.localStorage.getItem('a4glLog') || 'info') as LogLevel;
    return v in ORDER ? v : 'info';
  } catch (e) {
    return 'info';   // storage blocked (private window etc.)
  }
}

function enabled(level: LogLevel): boolean {
  return ORDER[level] >= ORDER[currentLevel()];
}

export const log = {
  /** True when debug logging is on - guard expensive argument building with this */
  get debugOn(): boolean { return enabled('debug'); },
  debug: (...args: unknown[]): void => { if (enabled('debug')) console.log(...args); },
  info: (...args: unknown[]): void => { if (enabled('info')) console.log(...args); },
  warn: (...args: unknown[]): void => { if (enabled('warn')) console.warn(...args); },
  error: (...args: unknown[]): void => { if (enabled('error')) console.error(...args); },
};
