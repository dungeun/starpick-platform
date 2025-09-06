/**
 * Production-ready Structured Logger with Security and Performance
 */

import { randomUUID } from "crypto";

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  CRITICAL = 4,
}

export interface LogContext {
  userId?: string;
  requestId?: string;
  service?: string;
  action?: string;
  duration?: number;
  metadata?: Record<string, unknown>;
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: LogContext;
  error?: {
    message: string;
    stack?: string;
    code?: string;
  };
}

class StructuredLogger {
  private readonly isDevelopment = process.env.NODE_ENV === "development";
  private readonly logLevel: LogLevel;
  private readonly service: string;
  private readonly sanitizePatterns = [
    /password["\s]*[:=]["\s]*["']?[^"'\s,}]+/gi,
    /token["\s]*[:=]["\s]*["']?[^"'\s,}]+/gi,
    /api[_-]?key["\s]*[:=]["\s]*["']?[^"'\s,}]+/gi,
    /secret["\s]*[:=]["\s]*["']?[^"'\s,}]+/gi,
    /authorization["\s]*[:=]["\s]*["']?[^"'\s,}]+/gi,
  ];

  constructor() {
    this.logLevel = this.getLogLevel();
    this.service = process.env.SERVICE_NAME || "revu-platform";
  }

  private getLogLevel(): LogLevel {
    const level = process.env.LOG_LEVEL?.toUpperCase();
    switch (level) {
      case "DEBUG":
        return LogLevel.DEBUG;
      case "INFO":
        return LogLevel.INFO;
      case "WARN":
        return LogLevel.WARN;
      case "ERROR":
        return LogLevel.ERROR;
      case "CRITICAL":
        return LogLevel.CRITICAL;
      default:
        return this.isDevelopment ? LogLevel.DEBUG : LogLevel.INFO;
    }
  }

  private sanitize(data: unknown): unknown {
    const str = JSON.stringify(data);
    let sanitized = str;

    for (const pattern of this.sanitizePatterns) {
      sanitized = sanitized.replace(pattern, (match) => {
        const [key] = match.split(/[:=]/);
        return `${key}:[REDACTED]`;
      });
    }

    try {
      return JSON.parse(sanitized);
    } catch {
      return sanitized;
    }
  }

  private formatEntry(
    level: LogLevel,
    message: string,
    context?: LogContext,
    error?: Error,
  ): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message: this.sanitize(message) as string,
      context: context ? (this.sanitize(context) as LogContext) : undefined,
    };

    if (error) {
      entry.error = {
        message: error.message,
        code: (error as unknown).code,
        stack: this.isDevelopment ? error.stack : undefined,
      };
    }

    return entry;
  }

  private shouldLog(level: LogLevel): boolean {
    return level >= this.logLevel;
  }

  private output(entry: LogEntry): void {
    if (this.isDevelopment) {
      // Development: Human-readable format
      const levelName = LogLevel[entry.level];
      const prefix = `[${levelName}] ${entry.timestamp}`;

      switch (entry.level) {
        case LogLevel.ERROR:
        case LogLevel.CRITICAL:
          console.error(prefix, entry.message, entry.context, entry.error);
          break;
        case LogLevel.WARN:
          console.warn(prefix, entry.message, entry.context);
          break;
        case LogLevel.INFO:
          console.info(prefix, entry.message, entry.context);
          break;
        default:
          console.log(prefix, entry.message, entry.context);
      }
    } else {
      // Production: Structured JSON for log aggregation
      console.log(JSON.stringify(entry));
    }
  }

  debug(message: string, context?: LogContext): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      this.output(this.formatEntry(LogLevel.DEBUG, message, context));
    }
  }

  info(message: string, context?: LogContext): void {
    if (this.shouldLog(LogLevel.INFO)) {
      this.output(this.formatEntry(LogLevel.INFO, message, context));
    }
  }

  warn(message: string, context?: LogContext): void {
    if (this.shouldLog(LogLevel.WARN)) {
      this.output(this.formatEntry(LogLevel.WARN, message, context));
    }
  }

  error(message: string, error?: Error, context?: LogContext): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      this.output(this.formatEntry(LogLevel.ERROR, message, context, error));
    }
  }

  critical(message: string, error?: Error, context?: LogContext): void {
    // Critical always logs regardless of level
    this.output(this.formatEntry(LogLevel.CRITICAL, message, context, error));

    // Send to monitoring service in production
    if (!this.isDevelopment && process.env.MONITORING_ENDPOINT) {
      this.sendToMonitoring(message, error, context);
    }
  }

  private async sendToMonitoring(
    message: string,
    error?: Error,
    context?: LogContext,
  ): Promise<void> {
    try {
      await fetch(process.env.MONITORING_ENDPOINT!, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          service: this.service,
          level: "CRITICAL",
          message,
          error: error
            ? { message: error.message, stack: error.stack }
            : undefined,
          context,
          timestamp: new Date().toISOString(),
        }),
      });
    } catch {
      // Silently fail to avoid recursive errors
    }
  }

  // Performance monitoring
  measure(label: string, context?: LogContext): { end: () => number } {
    const start = performance.now();
    const requestId = context?.requestId || randomUUID();

    return {
      end: () => {
        const duration = Math.round(performance.now() - start);

        if (duration > 3000) {
          this.warn(`Slow operation detected: ${label}`, {
            ...context,
            requestId,
            duration,
            action: label,
          });
        } else if (this.shouldLog(LogLevel.DEBUG)) {
          this.debug(`Operation completed: ${label}`, {
            ...context,
            requestId,
            duration,
            action: label,
          });
        }

        return duration;
      },
    };
  }

  // API-specific logging
  api(
    method: string,
    path: string,
    statusCode: number,
    duration: number,
    context?: LogContext,
  ): void {
    const level =
      statusCode >= 500
        ? LogLevel.ERROR
        : statusCode >= 400
          ? LogLevel.WARN
          : LogLevel.INFO;

    if (this.shouldLog(level)) {
      const message = `${method} ${path} ${statusCode}`;
      this.output(
        this.formatEntry(level, message, {
          ...context,
          action: "api_request",
          metadata: {
            method,
            path,
            statusCode,
            duration,
          },
        }),
      );
    }
  }

  // Database query logging
  query(query: string, duration: number, context?: LogContext): void {
    // Sanitize query to remove sensitive data
    const sanitizedQuery = query.replace(
      /VALUES\s*\([^)]+\)/gi,
      "VALUES ([REDACTED])",
    );

    if (duration > 1000) {
      this.warn("Slow query detected", {
        ...context,
        action: "database_query",
        duration,
        metadata: { query: sanitizedQuery },
      });
    } else if (this.shouldLog(LogLevel.DEBUG)) {
      this.debug("Query executed", {
        ...context,
        action: "database_query",
        duration,
        metadata: { query: sanitizedQuery },
      });
    }
  }
}

// Export singleton instance
export const logger = new StructuredLogger();

// Backward compatibility wrapper
export const productionLogger = {
  log: (message: string, ...args: unknown[]) =>
    logger.info(message, args.length > 0 ? { metadata: { args } } : undefined),
  error: (message: string, error?: Error) => logger.error(message, error),
  warn: (message: string, ...args: unknown[]) =>
    logger.warn(message, args.length > 0 ? { metadata: { args } } : undefined),
  debug: (message: string, ...args: unknown[]) =>
    logger.debug(message, args.length > 0 ? { metadata: { args } } : undefined),
  critical: (message: string, error?: Error) => logger.critical(message, error),
  info: (message: string, ...args: unknown[]) =>
    logger.info(message, args.length > 0 ? { metadata: { args } } : undefined),
};
