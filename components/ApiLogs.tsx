import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { 
  ArrowLeft, 
  Download, 
  Trash2, 
  Clock, 
  AlertCircle, 
  CheckCircle2,
  Activity,
  RefreshCw
} from 'lucide-react';
import { apiLogger } from '../services/logger';
import type { Screen } from '../App';

interface ApiLogsProps {
  onNavigate: (screen: Screen) => void;
}

export function ApiLogs({ onNavigate }: ApiLogsProps) {
  const [logs, setLogs] = useState(apiLogger.getLogs());
  const [stats, setStats] = useState(apiLogger.getStats());
  const [activeTab, setActiveTab] = useState<'all' | 'errors' | 'stats'>('all');
  const [selectedLog, setSelectedLog] = useState<any>(null);

  useEffect(() => {
    refreshLogs();
  }, []);

  const refreshLogs = () => {
    setLogs(apiLogger.getLogs());
    setStats(apiLogger.getStats());
  };

  const handleClearLogs = () => {
    if (confirm('Are you sure you want to clear all logs?')) {
      apiLogger.clearLogs();
      refreshLogs();
    }
  };

  const handleExportJSON = () => {
    const data = apiLogger.exportLogs();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `api-logs-${new Date().toISOString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCSV = () => {
    const data = apiLogger.exportLogsAsCSV();
    const blob = new Blob([data], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `api-logs-${new Date().toISOString()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatDuration = (ms?: number) => {
    if (!ms) return '-';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const getStatusColor = (status?: number) => {
    if (!status) return 'bg-muted';
    if (status < 300) return 'bg-green-500';
    if (status < 400) return 'bg-blue-500';
    if (status < 500) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  if (selectedLog) {
    return (
      <div className="min-h-screen bg-background">
        <div className="px-6 py-8 border-b border-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedLog(null)}
            className="mb-4 -ml-2"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Logs
          </Button>
          <h1 className="text-xl font-medium">Log Details</h1>
        </div>

        <div className="px-6 py-8 space-y-6">
          <Card className="border border-border">
            <CardHeader>
              <CardTitle>Request Info</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 font-mono text-sm">
              <div>
                <div className="text-muted-foreground">Method</div>
                <div className="font-medium">{selectedLog.method}</div>
              </div>
              <div>
                <div className="text-muted-foreground">URL</div>
                <div className="font-medium break-all">{selectedLog.url}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Timestamp</div>
                <div className="font-medium">{new Date(selectedLog.timestamp).toLocaleString()}</div>
              </div>
              {selectedLog.status && (
                <div>
                  <div className="text-muted-foreground">Status</div>
                  <div className="font-medium">{selectedLog.status}</div>
                </div>
              )}
              {selectedLog.duration && (
                <div>
                  <div className="text-muted-foreground">Duration</div>
                  <div className="font-medium">{formatDuration(selectedLog.duration)}</div>
                </div>
              )}
            </CardContent>
          </Card>

          {selectedLog.requestHeaders && (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Request Headers</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-xs overflow-auto p-4 bg-muted rounded">
                  {JSON.stringify(selectedLog.requestHeaders, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}

          {selectedLog.requestBody && (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Request Body</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-xs overflow-auto p-4 bg-muted rounded">
                  {JSON.stringify(selectedLog.requestBody, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}

          {selectedLog.responseData && (
            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Response Data</CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-xs overflow-auto p-4 bg-muted rounded">
                  {JSON.stringify(selectedLog.responseData, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}

          {selectedLog.errorMessage && (
            <Card className="border border-red-500">
              <CardHeader>
                <CardTitle className="text-red-500">Error</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="text-muted-foreground">Message</div>
                  <div className="font-medium text-red-500">{selectedLog.errorMessage}</div>
                </div>
                {selectedLog.stackTrace && (
                  <div>
                    <div className="text-muted-foreground">Stack Trace</div>
                    <pre className="text-xs overflow-auto p-4 bg-muted rounded mt-2">
                      {selectedLog.stackTrace}
                    </pre>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="px-6 py-8 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onNavigate('settings')}
              className="p-2 -ml-2"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-medium">API Logs</h1>
          </div>
          <Button variant="ghost" size="sm" onClick={refreshLogs}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex space-x-2">
          <Button variant="outline" size="sm" onClick={handleExportJSON}>
            <Download className="w-4 h-4 mr-2" />
            JSON
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCSV}>
            <Download className="w-4 h-4 mr-2" />
            CSV
          </Button>
          <Button variant="destructive" size="sm" onClick={handleClearLogs}>
            <Trash2 className="w-4 h-4 mr-2" />
            Clear
          </Button>
        </div>
      </div>

      <div className="px-6 py-8">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as any)}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="all">
              All ({logs.length})
            </TabsTrigger>
            <TabsTrigger value="errors">
              Errors ({stats.errors})
            </TabsTrigger>
            <TabsTrigger value="stats">
              Stats
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-3 mt-6">
            {logs.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No logs available
              </div>
            ) : (
              logs.map((log) => (
                <Card
                  key={log.id}
                  className="border border-border cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setSelectedLog(log)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <Badge variant={log.type === 'error' ? 'destructive' : 'default'}>
                          {log.method || 'GET'}
                        </Badge>
                        {log.status && (
                          <div className={`w-2 h-2 rounded-full ${getStatusColor(log.status)}`} />
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatTime(log.timestamp)}
                      </div>
                    </div>
                    <div className="text-sm font-medium mb-1 break-all">
                      {log.url.replace(apiLogger.getLogs()[0]?.url.split('/api')[0] || '', '')}
                    </div>
                    <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                      {log.status && <span>Status: {log.status}</span>}
                      {log.duration && <span>⏱ {formatDuration(log.duration)}</span>}
                      {log.errorMessage && (
                        <span className="text-red-500 flex items-center">
                          <AlertCircle className="w-3 h-3 mr-1" />
                          Error
                        </span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="errors" className="space-y-3 mt-6">
            {apiLogger.getErrorLogs().length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No errors logged
              </div>
            ) : (
              apiLogger.getErrorLogs().map((log) => (
                <Card
                  key={log.id}
                  className="border border-red-500 cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setSelectedLog(log)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <Badge variant="destructive">{log.method || 'GET'}</Badge>
                      <div className="text-xs text-muted-foreground">
                        {formatTime(log.timestamp)}
                      </div>
                    </div>
                    <div className="text-sm font-medium mb-1 break-all">
                      {log.url}
                    </div>
                    {log.errorMessage && (
                      <div className="text-xs text-red-500 mt-2">
                        {log.errorMessage}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          <TabsContent value="stats" className="space-y-6 mt-6">
            <div className="grid grid-cols-2 gap-4">
              <Card className="border border-border">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-medium">{stats.total}</div>
                  <div className="text-sm text-muted-foreground">Total Requests</div>
                </CardContent>
              </Card>

              <Card className="border border-border">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-medium">{stats.errors}</div>
                  <div className="text-sm text-muted-foreground">Errors</div>
                </CardContent>
              </Card>

              <Card className="border border-border">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-medium">{stats.successful}</div>
                  <div className="text-sm text-muted-foreground">Successful</div>
                </CardContent>
              </Card>

              <Card className="border border-border">
                <CardContent className="p-4 text-center">
                  <div className="text-2xl font-medium">{stats.errorRate.toFixed(1)}%</div>
                  <div className="text-sm text-muted-foreground">Error Rate</div>
                </CardContent>
              </Card>
            </div>

            <Card className="border border-border">
              <CardHeader>
                <CardTitle>Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Average Response Time</span>
                  <span className="font-medium">{formatDuration(stats.averageDuration)}</span>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
