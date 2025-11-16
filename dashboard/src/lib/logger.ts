type LogLevel = 'info' | 'warn' | 'error' | 'debug'

interface LogEntry {
  level: LogLevel
  message: string
  timestamp: string
  userId?: string
  sessionId?: string
  metadata?: Record<string, any>
}

class Logger {
  private logs: LogEntry[] = []
  private maxLogs = 1000

  private log(level: LogLevel, message: string, metadata?: Record<string, any>) {
    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date().toISOString(),
      metadata
    }

    // Add to in-memory logs
    this.logs.push(entry)

    // Keep only recent logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs)
    }

    // Console output in development
    if (process.env.NODE_ENV === 'development') {
      console[level](`[${entry.timestamp}] ${message}`, metadata || '')
    }

    // In production, you would send to monitoring service
    if (process.env.NODE_ENV === 'production') {
      this.sendToMonitoring(entry)
    }
  }

  info(message: string, metadata?: Record<string, any>) {
    this.log('info', message, metadata)
  }

  warn(message: string, metadata?: Record<string, any>) {
    this.log('warn', message, metadata)
  }

  error(message: string, metadata?: Record<string, any>) {
    this.log('error', message, metadata)
  }

  debug(message: string, metadata?: Record<string, any>) {
    this.log('debug', message, metadata)
  }

  getLogs(level?: LogLevel): LogEntry[] {
    if (level) {
      return this.logs.filter(log => log.level === level)
    }
    return [...this.logs]
  }

  private async sendToMonitoring(entry: LogEntry) {
    try {
      // In production, send to your monitoring service
      // For now, just log to console
      console.log('Monitoring:', entry)

      // Example: Send to Sentry, LogRocket, etc.
      // if (process.env.SENTRY_DSN) {
      //   // Send to Sentry
      // }

    } catch (error) {
      console.error('Failed to send to monitoring:', error)
    }
  }

  // Export logs for admin panel
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2)
  }
}

export const logger = new Logger()