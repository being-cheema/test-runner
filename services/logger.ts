// API Request/Response Logger
interface LogEntry {
  id: string;
  timestamp: string;
  type: 'request' | 'response' | 'error';
  method?: string;
  url: string;
  status?: number;
  duration?: number;
  requestHeaders?: Record<string, string>;
  requestBody?: any;
  responseData?: any;
  errorMessage?: string;
  stackTrace?: string;
}

class ApiLogger {
  private logs: LogEntry[] = [];
  private maxLogs = 500; // Keep last 500 logs
  private storageKey = 'api_logs';
  private enabled = true;

  constructor() {
    this.loadLogs();
  }

  // Enable/disable logging
  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    localStorage.setItem('api_logger_enabled', String(enabled));
  }

  isEnabled(): boolean {
    const stored = localStorage.getItem('api_logger_enabled');
    return stored !== null ? stored === 'true' : this.enabled;
  }

  // Log API request
  logRequest(
    method: string,
    url: string,
    headers?: Record<string, string>,
    body?: any
  ): string {
    if (!this.isEnabled()) return '';

    const logId = this.generateId();
    const log: LogEntry = {
      id: logId,
      timestamp: new Date().toISOString(),
      type: 'request',
      method: method.toUpperCase(),
      url,
      requestHeaders: this.sanitizeHeaders(headers),
      requestBody: this.sanitizeBody(body),
    };

    this.addLog(log);
    return logId;
  }

  // Log API response
  logResponse(
    logId: string,
    status: number,
    responseData: any,
    duration: number
  ) {
    if (!this.isEnabled()) return;

    const requestLog = this.logs.find((l) => l.id === logId);
    if (requestLog) {
      requestLog.status = status;
      requestLog.responseData = this.sanitizeBody(responseData);
      requestLog.duration = duration;
      requestLog.type = 'response';
      this.saveLogs();
    }
  }

  // Log API error
  logError(
    logId: string,
    error: Error | string,
    status?: number
  ) {
    if (!this.isEnabled()) return;

    const requestLog = this.logs.find((l) => l.id === logId);
    if (requestLog) {
      requestLog.type = 'error';
      requestLog.status = status;
      requestLog.errorMessage = typeof error === 'string' ? error : error.message;
      requestLog.stackTrace = typeof error === 'string' ? undefined : error.stack;
      this.saveLogs();
    }
  }

  // Get all logs
  getLogs(): LogEntry[] {
    return [...this.logs].reverse(); // Most recent first
  }

  // Get logs filtered by type
  getLogsByType(type: 'request' | 'response' | 'error'): LogEntry[] {
    return this.logs.filter((log) => log.type === type).reverse();
  }

  // Get logs for specific endpoint
  getLogsByEndpoint(endpoint: string): LogEntry[] {
    return this.logs.filter((log) => log.url.includes(endpoint)).reverse();
  }

  // Get error logs only
  getErrorLogs(): LogEntry[] {
    return this.getLogsByType('error');
  }

  // Get recent logs (last N)
  getRecentLogs(count: number = 50): LogEntry[] {
    return this.logs.slice(-count).reverse();
  }

  // Get logs within time range
  getLogsByTimeRange(startDate: Date, endDate: Date): LogEntry[] {
    return this.logs
      .filter((log) => {
        const logDate = new Date(log.timestamp);
        return logDate >= startDate && logDate <= endDate;
      })
      .reverse();
  }

  // Clear all logs
  clearLogs() {
    this.logs = [];
    this.saveLogs();
  }

  // Export logs as JSON
  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }

  // Export logs as CSV
  exportLogsAsCSV(): string {
    const headers = [
      'Timestamp',
      'Type',
      'Method',
      'URL',
      'Status',
      'Duration (ms)',
      'Error',
    ];
    const rows = this.logs.map((log) => [
      log.timestamp,
      log.type,
      log.method || '',
      log.url,
      log.status || '',
      log.duration || '',
      log.errorMessage || '',
    ]);

    return [headers, ...rows].map((row) => row.join(',')).join('\n');
  }

  // Get statistics
  getStats() {
    const total = this.logs.length;
    const errors = this.logs.filter((l) => l.type === 'error').length;
    const successful = this.logs.filter(
      (l) => l.type === 'response' && l.status && l.status < 400
    ).length;
    const avgDuration =
      this.logs
        .filter((l) => l.duration)
        .reduce((sum, l) => sum + (l.duration || 0), 0) /
      this.logs.filter((l) => l.duration).length || 0;

    return {
      total,
      errors,
      successful,
      errorRate: total > 0 ? (errors / total) * 100 : 0,
      averageDuration: Math.round(avgDuration),
    };
  }

  // Private methods
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private sanitizeHeaders(headers?: Record<string, string>): Record<string, string> | undefined {
    if (!headers) return undefined;
    const sanitized = { ...headers };
    // Remove sensitive headers
    if (sanitized['Authorization']) {
      sanitized['Authorization'] = 'Bearer [REDACTED]';
    }
    return sanitized;
  }

  private sanitizeBody(body: any): any {
    if (!body) return undefined;
    
    // If it's a string, try to parse it
    let parsed = body;
    if (typeof body === 'string') {
      try {
        parsed = JSON.parse(body);
      } catch {
        return body;
      }
    }

    // Deep clone and sanitize sensitive fields
    const sanitized = JSON.parse(JSON.stringify(parsed));
    const sensitiveFields = ['password', 'token', 'secret', 'api_key', 'apiKey'];
    
    const sanitizeObject = (obj: any) => {
      if (typeof obj !== 'object' || obj === null) return;
      
      for (const key in obj) {
        if (sensitiveFields.some((field) => key.toLowerCase().includes(field))) {
          obj[key] = '[REDACTED]';
        } else if (typeof obj[key] === 'object') {
          sanitizeObject(obj[key]);
        }
      }
    };

    sanitizeObject(sanitized);
    return sanitized;
  }

  private addLog(log: LogEntry) {
    this.logs.push(log);
    
    // Keep only last maxLogs entries
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    this.saveLogs();
  }

  private saveLogs() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(this.logs));
    } catch (error) {
      console.error('Failed to save logs to localStorage:', error);
      // If storage is full, remove oldest logs and try again
      this.logs = this.logs.slice(-Math.floor(this.maxLogs / 2));
      try {
        localStorage.setItem(this.storageKey, JSON.stringify(this.logs));
      } catch {
        console.error('Still failed to save logs, clearing all logs');
        this.logs = [];
      }
    }
  }

  private loadLogs() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      if (stored) {
        this.logs = JSON.parse(stored);
      }
    } catch (error) {
      console.error('Failed to load logs from localStorage:', error);
      this.logs = [];
    }

    // Check enabled state
    const enabled = localStorage.getItem('api_logger_enabled');
    if (enabled !== null) {
      this.enabled = enabled === 'true';
    }
  }
}

// Export singleton instance
export const apiLogger = new ApiLogger();
