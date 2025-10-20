import { mcpClient } from './mcpClient';

export interface SystemMetrics {
  timestamp: string;
  cpu_usage: number;
  memory_usage: number;
  disk_usage: number;
  network_io: {
    bytes_sent: number;
    bytes_received: number;
  };
  process_count: number;
  load_average: number[];
  uptime: number;
}

export interface ProcessInfo {
  pid: number;
  name: string;
  cpu_percent: number;
  memory_percent: number;
  status: string;
  create_time: number;
  cmdline?: string;
  username?: string;
}

export interface ServiceStatus {
  name: string;
  status: 'active' | 'inactive' | 'failed' | 'unknown';
  description?: string;
  memory_usage?: number;
  cpu_usage?: number;
  uptime?: number;
  enabled: boolean;
}

export interface SystemInfo {
  hostname: string;
  platform: string;
  architecture: string;
  cpu_count: number;
  cpu_freq: number;
  total_memory: number;
  total_disk: number;
  boot_time: number;
  users: Array<{
    name: string;
    terminal?: string;
    host?: string;
    started: number;
  }>;
}

export interface NetworkInterface {
  name: string;
  addresses: Array<{
    family: string;
    address: string;
    netmask?: string;
    broadcast?: string;
  }>;
  stats: {
    bytes_sent: number;
    bytes_recv: number;
    packets_sent: number;
    packets_recv: number;
    errin: number;
    errout: number;
    dropin: number;
    dropout: number;
  };
  is_up: boolean;
}

export interface LogEntry {
  timestamp: string;
  level: 'DEBUG' | 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';
  source: string;
  message: string;
  details?: Record<string, any>;
}

export interface Alert {
  id: string;
  type: 'cpu' | 'memory' | 'disk' | 'service' | 'network' | 'custom';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  message: string;
  timestamp: string;
  acknowledged: boolean;
  resolved: boolean;
  source?: string;
  metadata?: Record<string, any>;
}

class SystemMonitorService {
  async getSystemMetrics(): Promise<SystemMetrics | null> {
    try {
      const response = await mcpClient.call('system_monitor', 'get_system_metrics', {}, {
        cache: true,
        ttl: 5000
      });

      if (!response.success || !response.data) {
        console.error('Failed to get system metrics:', response.error);
        return this.getMockSystemMetrics();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting system metrics:', error);
      return this.getMockSystemMetrics();
    }
  }

  async getProcessList(limit?: number): Promise<ProcessInfo[]> {
    try {
      const response = await mcpClient.call('system_monitor', 'get_process_list', {
        limit
      }, { cache: true, ttl: 3000 });

      if (!response.success || !response.data) {
        console.error('Failed to get process list:', response.error);
        return this.getMockProcessList();
      }

      return response.data.map((proc: any): ProcessInfo => ({
        pid: proc.pid,
        name: proc.name,
        cpu_percent: proc.cpu_percent,
        memory_percent: proc.memory_percent,
        status: proc.status,
        create_time: proc.create_time,
        cmdline: proc.cmdline,
        username: proc.username
      }));
    } catch (error) {
      console.error('Error getting process list:', error);
      return this.getMockProcessList();
    }
  }

  async getServiceStatus(): Promise<ServiceStatus[]> {
    try {
      const response = await mcpClient.call('system_monitor', 'get_service_status', {}, {
        cache: true,
        ttl: 10000
      });

      if (!response.success || !response.data) {
        console.error('Failed to get service status:', response.error);
        return this.getMockServiceStatus();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting service status:', error);
      return this.getMockServiceStatus();
    }
  }

  async getSystemInfo(): Promise<SystemInfo | null> {
    try {
      const response = await mcpClient.call('system_monitor', 'get_system_info', {}, {
        cache: true,
        ttl: 60000
      });

      if (!response.success || !response.data) {
        console.error('Failed to get system info:', response.error);
        return this.getMockSystemInfo();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting system info:', error);
      return this.getMockSystemInfo();
    }
  }

  async getNetworkInterfaces(): Promise<NetworkInterface[]> {
    try {
      const response = await mcpClient.call('system_monitor', 'get_network_interfaces', {}, {
        cache: true,
        ttl: 15000
      });

      if (!response.success || !response.data) {
        console.error('Failed to get network interfaces:', response.error);
        return this.getMockNetworkInterfaces();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting network interfaces:', error);
      return this.getMockNetworkInterfaces();
    }
  }

  async getSystemLogs(limit?: number, level?: string): Promise<LogEntry[]> {
    try {
      const response = await mcpClient.call('system_monitor', 'get_system_logs', {
        limit,
        level
      }, { cache: true, ttl: 5000 });

      if (!response.success || !response.data) {
        console.error('Failed to get system logs:', response.error);
        return this.getMockSystemLogs();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting system logs:', error);
      return this.getMockSystemLogs();
    }
  }

  async getAlerts(unacknowledged_only?: boolean): Promise<Alert[]> {
    try {
      const response = await mcpClient.call('system_monitor', 'get_alerts', {
        unacknowledged_only
      }, { cache: true, ttl: 5000 });

      if (!response.success || !response.data) {
        console.error('Failed to get alerts:', response.error);
        return this.getMockAlerts();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting alerts:', error);
      return this.getMockAlerts();
    }
  }

  async acknowledgeAlert(alertId: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('system_monitor', 'acknowledge_alert', {
        alert_id: alertId
      });

      return response.success;
    } catch (error) {
      console.error('Error acknowledging alert:', error);
      return false;
    }
  }

  async resolveAlert(alertId: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('system_monitor', 'resolve_alert', {
        alert_id: alertId
      });

      return response.success;
    } catch (error) {
      console.error('Error resolving alert:', error);
      return false;
    }
  }

  async restartService(serviceName: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('system_monitor', 'restart_service', {
        service_name: serviceName
      });

      return response.success;
    } catch (error) {
      console.error('Error restarting service:', error);
      return false;
    }
  }

  async killProcess(pid: number): Promise<boolean> {
    try {
      const response = await mcpClient.call('system_monitor', 'kill_process', {
        pid
      });

      return response.success;
    } catch (error) {
      console.error('Error killing process:', error);
      return false;
    }
  }

  private getMockSystemMetrics(): SystemMetrics {
    return {
      timestamp: new Date().toISOString(),
      cpu_usage: 35.2,
      memory_usage: 68.5,
      disk_usage: 42.1,
      network_io: {
        bytes_sent: 1024 * 1024 * 150, // 150MB
        bytes_received: 1024 * 1024 * 300 // 300MB
      },
      process_count: 127,
      load_average: [1.2, 1.5, 1.3],
      uptime: 86400 * 5 // 5 days
    };
  }

  private getMockProcessList(): ProcessInfo[] {
    return [
      {
        pid: 1234,
        name: 'node',
        cpu_percent: 15.2,
        memory_percent: 8.5,
        status: 'running',
        create_time: Date.now() - 3600000,
        cmdline: 'node server.js',
        username: 'user'
      },
      {
        pid: 5678,
        name: 'python3',
        cpu_percent: 8.1,
        memory_percent: 12.3,
        status: 'running',
        create_time: Date.now() - 7200000,
        cmdline: 'python3 app.py',
        username: 'user'
      },
      {
        pid: 9012,
        name: 'systemd',
        cpu_percent: 0.1,
        memory_percent: 0.5,
        status: 'sleeping',
        create_time: Date.now() - 86400000,
        username: 'root'
      }
    ];
  }

  private getMockServiceStatus(): ServiceStatus[] {
    return [
      {
        name: 'portfolio-tracker',
        status: 'active',
        description: 'Portfolio tracking service',
        memory_usage: 45.2,
        cpu_usage: 2.1,
        uptime: 86400,
        enabled: true
      },
      {
        name: 'financial-scraper',
        status: 'active',
        description: 'Financial data scraping service',
        memory_usage: 32.8,
        cpu_usage: 1.5,
        uptime: 86300,
        enabled: true
      },
      {
        name: 'dividend-analyzer',
        status: 'inactive',
        description: 'Dividend analysis service',
        enabled: false
      },
      {
        name: 'task-manager',
        status: 'failed',
        description: 'Task management service',
        enabled: true
      }
    ];
  }

  private getMockSystemInfo(): SystemInfo {
    return {
      hostname: 'financial-server',
      platform: 'Linux',
      architecture: 'x86_64',
      cpu_count: 8,
      cpu_freq: 3200,
      total_memory: 16 * 1024 * 1024 * 1024, // 16GB
      total_disk: 500 * 1024 * 1024 * 1024, // 500GB
      boot_time: Date.now() - 86400000 * 5, // 5 days ago
      users: [
        {
          name: 'user',
          terminal: 'pts/0',
          host: 'localhost',
          started: Date.now() - 3600000
        }
      ]
    };
  }

  private getMockNetworkInterfaces(): NetworkInterface[] {
    return [
      {
        name: 'eth0',
        addresses: [
          {
            family: 'AF_INET',
            address: '192.168.1.100',
            netmask: '255.255.255.0',
            broadcast: '192.168.1.255'
          }
        ],
        stats: {
          bytes_sent: 1024 * 1024 * 500,
          bytes_recv: 1024 * 1024 * 800,
          packets_sent: 15000,
          packets_recv: 25000,
          errin: 0,
          errout: 0,
          dropin: 0,
          dropout: 0
        },
        is_up: true
      },
      {
        name: 'lo',
        addresses: [
          {
            family: 'AF_INET',
            address: '127.0.0.1',
            netmask: '255.0.0.0'
          }
        ],
        stats: {
          bytes_sent: 1024 * 100,
          bytes_recv: 1024 * 100,
          packets_sent: 500,
          packets_recv: 500,
          errin: 0,
          errout: 0,
          dropin: 0,
          dropout: 0
        },
        is_up: true
      }
    ];
  }

  private getMockSystemLogs(): LogEntry[] {
    return [
      {
        timestamp: new Date(Date.now() - 300000).toISOString(),
        level: 'INFO',
        source: 'portfolio-tracker',
        message: 'Successfully synced portfolio data'
      },
      {
        timestamp: new Date(Date.now() - 600000).toISOString(),
        level: 'WARNING',
        source: 'financial-scraper',
        message: 'Rate limit reached for API endpoint'
      },
      {
        timestamp: new Date(Date.now() - 900000).toISOString(),
        level: 'ERROR',
        source: 'task-manager',
        message: 'Failed to connect to database',
        details: { error_code: 'CONN_TIMEOUT' }
      },
      {
        timestamp: new Date(Date.now() - 1200000).toISOString(),
        level: 'INFO',
        source: 'system',
        message: 'System startup complete'
      }
    ];
  }

  private getMockAlerts(): Alert[] {
    return [
      {
        id: '1',
        type: 'memory',
        severity: 'high',
        title: 'High Memory Usage',
        message: 'Memory usage has exceeded 80% threshold',
        timestamp: new Date(Date.now() - 300000).toISOString(),
        acknowledged: false,
        resolved: false,
        source: 'system-monitor',
        metadata: { current_usage: 85.2, threshold: 80 }
      },
      {
        id: '2',
        type: 'service',
        severity: 'critical',
        title: 'Service Down',
        message: 'Task manager service has stopped responding',
        timestamp: new Date(Date.now() - 900000).toISOString(),
        acknowledged: true,
        resolved: false,
        source: 'task-manager'
      },
      {
        id: '3',
        type: 'disk',
        severity: 'medium',
        title: 'Disk Space Warning',
        message: 'Disk usage approaching 70% capacity',
        timestamp: new Date(Date.now() - 1800000).toISOString(),
        acknowledged: false,
        resolved: true,
        source: 'system-monitor',
        metadata: { current_usage: 68.5, threshold: 70 }
      }
    ];
  }
}

export const systemMonitorService = new SystemMonitorService();