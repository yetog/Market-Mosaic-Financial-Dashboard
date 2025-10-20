import React, { useState, useEffect } from 'react';
import { PageLayout } from '@/components/layout/PageLayout';
import { systemMonitorService, SystemMetrics, ProcessInfo, ServiceStatus, SystemInfo, NetworkInterface, LogEntry, Alert } from '@/services/systemMonitorService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import {
  Monitor,
  Cpu,
  MemoryStick,
  HardDrive,
  Network,
  Activity,
  Users,
  Server,
  AlertTriangle,
  CheckCircle,
  XCircle,
  PlayCircle,
  StopCircle,
  RotateCcw,
  Trash2,
  Eye,
  EyeOff,
  Clock,
  Info,
  AlertCircle,
  Zap
} from 'lucide-react';

const SystemMonitor = () => {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [processes, setProcesses] = useState<ProcessInfo[]>([]);
  const [services, setServices] = useState<ServiceStatus[]>([]);
  const [systemInfo, setSystemInfo] = useState<SystemInfo | null>(null);
  const [networkInterfaces, setNetworkInterfaces] = useState<NetworkInterface[]>([]);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [metricsHistory, setMetricsHistory] = useState<SystemMetrics[]>([]);
  const [loading, setLoading] = useState(true);
  const [logLevel, setLogLevel] = useState<string>('all');
  const [processLimit, setProcessLimit] = useState(20);
  const [showOnlyAlerts, setShowOnlyAlerts] = useState(false);

  useEffect(() => {
    loadData();
    const interval = setInterval(() => {
      loadMetrics();
      loadProcesses();
      loadLogs();
      loadAlerts();
    }, 5000); // Update every 5 seconds

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadLogs();
  }, [logLevel]);

  useEffect(() => {
    loadProcesses();
  }, [processLimit]);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadMetrics(),
        loadProcesses(),
        loadServices(),
        loadSystemInfo(),
        loadNetworkInterfaces(),
        loadLogs(),
        loadAlerts()
      ]);
    } catch (error) {
      console.error('Error loading system data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMetrics = async () => {
    try {
      const metricsData = await systemMonitorService.getSystemMetrics();
      if (metricsData) {
        setMetrics(metricsData);
        setMetricsHistory(prev => {
          const newHistory = [...prev, metricsData].slice(-20); // Keep last 20 points
          return newHistory;
        });
      }
    } catch (error) {
      console.error('Error loading metrics:', error);
    }
  };

  const loadProcesses = async () => {
    try {
      const processesData = await systemMonitorService.getProcessList(processLimit);
      setProcesses(processesData);
    } catch (error) {
      console.error('Error loading processes:', error);
    }
  };

  const loadServices = async () => {
    try {
      const servicesData = await systemMonitorService.getServiceStatus();
      setServices(servicesData);
    } catch (error) {
      console.error('Error loading services:', error);
    }
  };

  const loadSystemInfo = async () => {
    try {
      const systemInfoData = await systemMonitorService.getSystemInfo();
      setSystemInfo(systemInfoData);
    } catch (error) {
      console.error('Error loading system info:', error);
    }
  };

  const loadNetworkInterfaces = async () => {
    try {
      const networkData = await systemMonitorService.getNetworkInterfaces();
      setNetworkInterfaces(networkData);
    } catch (error) {
      console.error('Error loading network interfaces:', error);
    }
  };

  const loadLogs = async () => {
    try {
      const level = logLevel === 'all' ? undefined : logLevel;
      const logsData = await systemMonitorService.getSystemLogs(100, level);
      setLogs(logsData);
    } catch (error) {
      console.error('Error loading logs:', error);
    }
  };

  const loadAlerts = async () => {
    try {
      const alertsData = await systemMonitorService.getAlerts(showOnlyAlerts);
      setAlerts(alertsData);
    } catch (error) {
      console.error('Error loading alerts:', error);
    }
  };

  const acknowledgeAlert = async (alertId: string) => {
    try {
      await systemMonitorService.acknowledgeAlert(alertId);
      loadAlerts();
    } catch (error) {
      console.error('Error acknowledging alert:', error);
    }
  };

  const resolveAlert = async (alertId: string) => {
    try {
      await systemMonitorService.resolveAlert(alertId);
      loadAlerts();
    } catch (error) {
      console.error('Error resolving alert:', error);
    }
  };

  const restartService = async (serviceName: string) => {
    try {
      await systemMonitorService.restartService(serviceName);
      loadServices();
    } catch (error) {
      console.error('Error restarting service:', error);
    }
  };

  const killProcess = async (pid: number) => {
    try {
      await systemMonitorService.killProcess(pid);
      loadProcesses();
    } catch (error) {
      console.error('Error killing process:', error);
    }
  };

  const getServiceStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'failed':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'inactive':
        return <StopCircle className="w-4 h-4 text-gray-500" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    }
  };

  const getLogLevelIcon = (level: string) => {
    switch (level) {
      case 'ERROR':
      case 'CRITICAL':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'WARNING':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'INFO':
        return <Info className="w-4 h-4 text-blue-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getAlertSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'destructive';
      case 'high':
        return 'default';
      case 'medium':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const formatBytes = (bytes: number) => {
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    if (bytes === 0) return '0 B';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${minutes}m`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  const chartData = metricsHistory.map((metric, index) => ({
    time: index,
    cpu: metric.cpu_usage,
    memory: metric.memory_usage,
    disk: metric.disk_usage
  }));

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  if (loading) {
    return (
      <PageLayout title="System Monitor">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Loading system data...</div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout title="System Monitor">
      <div className="space-y-6">
        {/* System Overview */}
        {metrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">CPU Usage</p>
                    <p className="text-2xl font-bold">{metrics.cpu_usage.toFixed(1)}%</p>
                  </div>
                  <Cpu className="w-8 h-8 text-blue-500" />
                </div>
                <Progress value={metrics.cpu_usage} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Memory Usage</p>
                    <p className="text-2xl font-bold">{metrics.memory_usage.toFixed(1)}%</p>
                  </div>
                  <MemoryStick className="w-8 h-8 text-green-500" />
                </div>
                <Progress value={metrics.memory_usage} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Disk Usage</p>
                    <p className="text-2xl font-bold">{metrics.disk_usage.toFixed(1)}%</p>
                  </div>
                  <HardDrive className="w-8 h-8 text-purple-500" />
                </div>
                <Progress value={metrics.disk_usage} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Processes</p>
                    <p className="text-2xl font-bold">{metrics.process_count}</p>
                  </div>
                  <Activity className="w-8 h-8 text-orange-500" />
                </div>
                <div className="text-xs text-muted-foreground mt-2">
                  Load: {metrics.load_average.map(l => l.toFixed(1)).join(', ')}
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Alerts Section */}
        {alerts.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Active Alerts ({alerts.filter(a => !a.resolved).length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {alerts.filter(a => !a.resolved).slice(0, 5).map((alert) => (
                  <div key={alert.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <Badge variant={getAlertSeverityColor(alert.severity) as any}>
                        {alert.severity}
                      </Badge>
                      <div>
                        <div className="font-medium">{alert.title}</div>
                        <div className="text-sm text-muted-foreground">{alert.message}</div>
                        <div className="text-xs text-muted-foreground">{formatDate(alert.timestamp)}</div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {!alert.acknowledged && (
                        <Button size="sm" variant="outline" onClick={() => acknowledgeAlert(alert.id)}>
                          <Eye className="w-3 h-3 mr-1" />
                          Ack
                        </Button>
                      )}
                      <Button size="sm" onClick={() => resolveAlert(alert.id)}>
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Resolve
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="processes">Processes</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="network">Network</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Metrics Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>System Metrics (Real-time)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" />
                        <YAxis domain={[0, 100]} />
                        <Tooltip formatter={(value) => [`${Number(value).toFixed(1)}%`, '']} />
                        <Legend />
                        <Line type="monotone" dataKey="cpu" stroke="#8884d8" name="CPU" strokeWidth={2} />
                        <Line type="monotone" dataKey="memory" stroke="#82ca9d" name="Memory" strokeWidth={2} />
                        <Line type="monotone" dataKey="disk" stroke="#ffc658" name="Disk" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* System Information */}
              {systemInfo && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Server className="w-5 h-5" />
                      System Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <div className="text-muted-foreground">Hostname</div>
                        <div className="font-medium">{systemInfo.hostname}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Platform</div>
                        <div className="font-medium">{systemInfo.platform}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Architecture</div>
                        <div className="font-medium">{systemInfo.architecture}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">CPU Cores</div>
                        <div className="font-medium">{systemInfo.cpu_count}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">CPU Frequency</div>
                        <div className="font-medium">{systemInfo.cpu_freq} MHz</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Total Memory</div>
                        <div className="font-medium">{formatBytes(systemInfo.total_memory)}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Total Disk</div>
                        <div className="font-medium">{formatBytes(systemInfo.total_disk)}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Uptime</div>
                        <div className="font-medium">{formatUptime((Date.now() - systemInfo.boot_time) / 1000)}</div>
                      </div>
                    </div>

                    {systemInfo.users.length > 0 && (
                      <div className="border-t pt-3">
                        <div className="text-sm font-medium mb-2">Active Users</div>
                        {systemInfo.users.map((user, index) => (
                          <div key={index} className="flex items-center gap-2 text-sm">
                            <Users className="w-4 h-4 text-muted-foreground" />
                            <span>{user.name}</span>
                            {user.terminal && <span className="text-muted-foreground">({user.terminal})</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="processes" className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex gap-2 items-center">
                <Label htmlFor="process-limit">Show top</Label>
                <Select value={processLimit.toString()} onValueChange={(value) => setProcessLimit(Number(value))}>
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
                <span className="text-sm text-muted-foreground">processes</span>
              </div>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b">
                      <tr>
                        <th className="text-left p-4">PID</th>
                        <th className="text-left p-4">Name</th>
                        <th className="text-left p-4">User</th>
                        <th className="text-right p-4">CPU %</th>
                        <th className="text-right p-4">Memory %</th>
                        <th className="text-left p-4">Status</th>
                        <th className="text-left p-4">Command</th>
                        <th className="text-left p-4 w-24">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {processes.map((process) => (
                        <tr key={process.pid} className="border-b hover:bg-muted/50">
                          <td className="p-4 font-mono">{process.pid}</td>
                          <td className="p-4 font-medium">{process.name}</td>
                          <td className="p-4">{process.username || '-'}</td>
                          <td className="p-4 text-right">{process.cpu_percent.toFixed(1)}%</td>
                          <td className="p-4 text-right">{process.memory_percent.toFixed(1)}%</td>
                          <td className="p-4">
                            <Badge variant={process.status === 'running' ? 'default' : 'secondary'}>
                              {process.status}
                            </Badge>
                          </td>
                          <td className="p-4 text-sm text-muted-foreground max-w-xs truncate">
                            {process.cmdline || '-'}
                          </td>
                          <td className="p-4">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button size="sm" variant="destructive">
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Kill Process</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to kill process {process.name} (PID: {process.pid})? This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => killProcess(process.pid)}>Kill</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="services" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>System Services</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {services.map((service) => (
                    <div key={service.name} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {getServiceStatusIcon(service.status)}
                          <span className="font-medium">{service.name}</span>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => restartService(service.name)}>
                            <RotateCcw className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                      {service.description && (
                        <p className="text-sm text-muted-foreground mb-2">{service.description}</p>
                      )}

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        {service.memory_usage && (
                          <div>
                            <div className="text-muted-foreground">Memory</div>
                            <div className="font-medium">{service.memory_usage.toFixed(1)} MB</div>
                          </div>
                        )}
                        {service.cpu_usage && (
                          <div>
                            <div className="text-muted-foreground">CPU</div>
                            <div className="font-medium">{service.cpu_usage.toFixed(1)}%</div>
                          </div>
                        )}
                        {service.uptime && (
                          <div>
                            <div className="text-muted-foreground">Uptime</div>
                            <div className="font-medium">{formatUptime(service.uptime)}</div>
                          </div>
                        )}
                        <div>
                          <div className="text-muted-foreground">Enabled</div>
                          <div className="font-medium">{service.enabled ? 'Yes' : 'No'}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="network" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Network className="w-5 h-5" />
                  Network Interfaces
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {networkInterfaces.map((iface) => (
                    <div key={iface.name} className="p-4 border rounded-lg">
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{iface.name}</span>
                          <Badge variant={iface.is_up ? 'default' : 'secondary'}>
                            {iface.is_up ? 'Up' : 'Down'}
                          </Badge>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <div className="text-sm font-medium mb-2">Addresses</div>
                          {iface.addresses.map((addr, index) => (
                            <div key={index} className="text-sm">
                              <span className="font-mono">{addr.address}</span>
                              {addr.netmask && (
                                <span className="text-muted-foreground"> / {addr.netmask}</span>
                              )}
                            </div>
                          ))}
                        </div>

                        <div>
                          <div className="text-sm font-medium mb-2">Statistics</div>
                          <div className="grid grid-cols-2 gap-2 text-sm">
                            <div>
                              <div className="text-muted-foreground">Sent</div>
                              <div>{formatBytes(iface.stats.bytes_sent)}</div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Received</div>
                              <div>{formatBytes(iface.stats.bytes_recv)}</div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Packets Sent</div>
                              <div>{iface.stats.packets_sent.toLocaleString()}</div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Packets Recv</div>
                              <div>{iface.stats.packets_recv.toLocaleString()}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="logs" className="space-y-4">
            <div className="flex gap-2 items-center">
              <Label htmlFor="log-level">Filter by level:</Label>
              <Select value={logLevel} onValueChange={setLogLevel}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Levels</SelectItem>
                  <SelectItem value="DEBUG">Debug</SelectItem>
                  <SelectItem value="INFO">Info</SelectItem>
                  <SelectItem value="WARNING">Warning</SelectItem>
                  <SelectItem value="ERROR">Error</SelectItem>
                  <SelectItem value="CRITICAL">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="max-h-96 overflow-y-auto">
                  {logs.map((log, index) => (
                    <div key={index} className="p-4 border-b last:border-b-0 hover:bg-muted/50">
                      <div className="flex items-start gap-3">
                        {getLogLevelIcon(log.level)}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant={
                              log.level === 'ERROR' || log.level === 'CRITICAL' ? 'destructive' :
                              log.level === 'WARNING' ? 'secondary' : 'outline'
                            }>
                              {log.level}
                            </Badge>
                            <span className="text-sm text-muted-foreground">{log.source}</span>
                            <span className="text-xs text-muted-foreground">{formatDate(log.timestamp)}</span>
                          </div>
                          <div className="text-sm">{log.message}</div>
                          {log.details && (
                            <pre className="text-xs text-muted-foreground mt-2 bg-muted p-2 rounded">
                              {JSON.stringify(log.details, null, 2)}
                            </pre>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="alerts" className="space-y-4">
            <div className="flex gap-2 items-center">
              <Label htmlFor="show-only-alerts">Show only unacknowledged:</Label>
              <input
                type="checkbox"
                id="show-only-alerts"
                checked={showOnlyAlerts}
                onChange={(e) => setShowOnlyAlerts(e.target.checked)}
                className="rounded"
              />
            </div>

            <Card>
              <CardContent className="p-0">
                <div className="divide-y">
                  {alerts.map((alert) => (
                    <div key={alert.id} className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <Badge variant={getAlertSeverityColor(alert.severity) as any}>
                              {alert.severity}
                            </Badge>
                            <Badge variant="outline">{alert.type}</Badge>
                            {alert.acknowledged && <Badge variant="secondary">Acknowledged</Badge>}
                            {alert.resolved && <Badge variant="default">Resolved</Badge>}
                          </div>

                          <h3 className="font-medium mb-1">{alert.title}</h3>
                          <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>

                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span>{formatDate(alert.timestamp)}</span>
                            {alert.source && <span>Source: {alert.source}</span>}
                          </div>

                          {alert.metadata && (
                            <pre className="text-xs text-muted-foreground mt-2 bg-muted p-2 rounded">
                              {JSON.stringify(alert.metadata, null, 2)}
                            </pre>
                          )}
                        </div>

                        <div className="flex gap-2 ml-4">
                          {!alert.acknowledged && (
                            <Button size="sm" variant="outline" onClick={() => acknowledgeAlert(alert.id)}>
                              <Eye className="w-3 h-3 mr-1" />
                              Acknowledge
                            </Button>
                          )}
                          {!alert.resolved && (
                            <Button size="sm" onClick={() => resolveAlert(alert.id)}>
                              <CheckCircle className="w-3 h-3 mr-1" />
                              Resolve
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </PageLayout>
  );
};

export default SystemMonitor;