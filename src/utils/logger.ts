export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

class Logger {
  private level: LogLevel = "info";

  setLevel(level: LogLevel): void {
    this.level = level;
  }

  private shouldLog(level: LogLevel): boolean {
    return LEVEL_PRIORITY[level] >= LEVEL_PRIORITY[this.level];
  }

  debug(message: string, data?: unknown): void {
    if (this.shouldLog("debug")) {
      // eslint-disable-next-line no-console
      console.debug(`[PAA:debug] ${message}`, data ?? "");
    }
  }

  info(message: string, data?: unknown): void {
    if (this.shouldLog("info")) {
      // eslint-disable-next-line no-console
      console.info(`[PAA:info] ${message}`, data ?? "");
    }
  }

  warn(message: string, data?: unknown): void {
    if (this.shouldLog("warn")) {
      // eslint-disable-next-line no-console
      console.warn(`[PAA:warn] ${message}`, data ?? "");
    }
  }

  error(message: string, data?: unknown): void {
    if (this.shouldLog("error")) {
      // eslint-disable-next-line no-console
      console.error(`[PAA:error] ${message}`, data ?? "");
    }
  }
}

export const logger = new Logger();