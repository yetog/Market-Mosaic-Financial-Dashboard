import { toast } from '@/components/ui/use-toast';

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  persistent?: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
  metadata?: Record<string, any>;
}

export interface NotificationOptions {
  type?: 'success' | 'error' | 'warning' | 'info';
  persistent?: boolean;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
  metadata?: Record<string, any>;
}

class NotificationService {
  private notifications: Notification[] = [];
  private maxNotifications = 100;
  private subscribers: Set<(notifications: Notification[]) => void> = new Set();

  // Show a toast notification
  showToast(
    title: string,
    message: string,
    options: NotificationOptions = {}
  ): string {
    const notification = this.createNotification(title, message, options);

    toast({
      variant: this.getToastVariant(options.type || 'info'),
      title,
      description: message,
      duration: options.duration || this.getDefaultDuration(options.type || 'info'),
      action: options.action ? {
        altText: options.action.label,
        onClick: options.action.onClick,
        children: options.action.label
      } : undefined
    });

    this.addNotification(notification);
    return notification.id;
  }

  // Show success notification
  success(title: string, message: string, options?: Omit<NotificationOptions, 'type'>): string {
    return this.showToast(title, message, { ...options, type: 'success' });
  }

  // Show error notification
  error(title: string, message: string, options?: Omit<NotificationOptions, 'type'>): string {
    return this.showToast(title, message, { ...options, type: 'error' });
  }

  // Show warning notification
  warning(title: string, message: string, options?: Omit<NotificationOptions, 'type'>): string {
    return this.showToast(title, message, { ...options, type: 'warning' });
  }

  // Show info notification
  info(title: string, message: string, options?: Omit<NotificationOptions, 'type'>): string {
    return this.showToast(title, message, { ...options, type: 'info' });
  }

  // Portfolio-specific notifications
  portfolioUpdated(portfolioName: string, changePercent: number): string {
    const isPositive = changePercent >= 0;
    return this.showToast(
      'Portfolio Updated',
      `${portfolioName} ${isPositive ? 'gained' : 'lost'} ${Math.abs(changePercent).toFixed(2)}%`,
      {
        type: isPositive ? 'success' : 'warning',
        metadata: { portfolio: portfolioName, change: changePercent }
      }
    );
  }

  // Dividend notifications
  dividendReceived(stock: string, amount: number): string {
    return this.showToast(
      'Dividend Received',
      `You received $${amount.toFixed(2)} dividend from ${stock}`,
      {
        type: 'success',
        metadata: { stock, amount }
      }
    );
  }

  dividendAnnouncement(stock: string, amount: number, exDate: string): string {
    return this.showToast(
      'Dividend Announced',
      `${stock} declared $${amount.toFixed(2)} dividend (Ex-date: ${exDate})`,
      {
        type: 'info',
        persistent: true,
        metadata: { stock, amount, exDate }
      }
    );
  }

  // Task notifications
  taskCompleted(taskName: string, duration?: number): string {
    const durationText = duration ? ` in ${this.formatDuration(duration)}` : '';
    return this.showToast(
      'Task Completed',
      `${taskName} completed successfully${durationText}`,
      {
        type: 'success',
        metadata: { task: taskName, duration }
      }
    );
  }

  taskFailed(taskName: string, error: string): string {
    return this.showToast(
      'Task Failed',
      `${taskName} failed: ${error}`,
      {
        type: 'error',
        persistent: true,
        metadata: { task: taskName, error }
      }
    );
  }

  // System notifications
  systemAlert(alertType: string, message: string, severity: 'low' | 'medium' | 'high' | 'critical'): string {
    const notificationType = severity === 'critical' ? 'error' :
                           severity === 'high' ? 'warning' : 'info';

    return this.showToast(
      `System Alert (${severity.toUpperCase()})`,
      `${alertType}: ${message}`,
      {
        type: notificationType,
        persistent: severity === 'critical' || severity === 'high',
        metadata: { alertType, severity }
      }
    );
  }

  dataSync(service: string, status: 'started' | 'completed' | 'failed', details?: string): string {
    const getType = () => {
      switch (status) {
        case 'completed': return 'success';
        case 'failed': return 'error';
        default: return 'info';
      }
    };

    const getMessage = () => {
      switch (status) {
        case 'started': return `Started syncing data from ${service}`;
        case 'completed': return `Successfully synced data from ${service}`;
        case 'failed': return `Failed to sync data from ${service}${details ? `: ${details}` : ''}`;
      }
    };

    return this.showToast(
      'Data Sync',
      getMessage(),
      {
        type: getType(),
        metadata: { service, status, details }
      }
    );
  }

  // Market notifications
  marketAlert(symbol: string, currentPrice: number, trigger: 'price_target' | 'stop_loss' | 'volume'): string {
    return this.showToast(
      'Market Alert',
      `${symbol} triggered ${trigger.replace('_', ' ')} alert at $${currentPrice.toFixed(2)}`,
      {
        type: 'warning',
        persistent: true,
        action: {
          label: 'View Details',
          onClick: () => window.open(`/stocks?symbol=${symbol}`, '_blank')
        },
        metadata: { symbol, currentPrice, trigger }
      }
    );
  }

  priceMovement(symbol: string, changePercent: number, timeframe: string): string {
    const isPositive = changePercent >= 0;
    const magnitude = Math.abs(changePercent);

    if (magnitude < 5) return ''; // Don't notify for small movements

    return this.showToast(
      'Significant Price Movement',
      `${symbol} ${isPositive ? 'gained' : 'dropped'} ${magnitude.toFixed(2)}% in ${timeframe}`,
      {
        type: magnitude > 10 ? 'warning' : 'info',
        metadata: { symbol, changePercent, timeframe }
      }
    );
  }

  // Utility methods
  private createNotification(
    title: string,
    message: string,
    options: NotificationOptions
  ): Notification {
    return {
      id: this.generateId(),
      type: options.type || 'info',
      title,
      message,
      timestamp: new Date(),
      persistent: options.persistent || false,
      action: options.action,
      metadata: options.metadata
    };
  }

  private addNotification(notification: Notification): void {
    this.notifications.unshift(notification);

    // Keep only recent notifications
    if (this.notifications.length > this.maxNotifications) {
      this.notifications = this.notifications.slice(0, this.maxNotifications);
    }

    // Notify subscribers
    this.notifySubscribers();
  }

  private generateId(): string {
    return `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getToastVariant(type: string): 'default' | 'destructive' {
    return type === 'error' ? 'destructive' : 'default';
  }

  private getDefaultDuration(type: string): number {
    switch (type) {
      case 'error': return 5000;
      case 'warning': return 4000;
      case 'success': return 3000;
      default: return 3000;
    }
  }

  private formatDuration(ms: number): string {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else if (minutes > 0) {
      return `${minutes}m ${seconds % 60}s`;
    } else {
      return `${seconds}s`;
    }
  }

  // Subscription management for notification history
  subscribe(callback: (notifications: Notification[]) => void): () => void {
    this.subscribers.add(callback);

    // Immediately call with current notifications
    callback([...this.notifications]);

    // Return unsubscribe function
    return () => {
      this.subscribers.delete(callback);
    };
  }

  private notifySubscribers(): void {
    const notifications = [...this.notifications];
    this.subscribers.forEach(callback => callback(notifications));
  }

  // Get notification history
  getNotifications(filters?: {
    type?: string;
    since?: Date;
    limit?: number;
  }): Notification[] {
    let notifications = [...this.notifications];

    if (filters) {
      if (filters.type) {
        notifications = notifications.filter(n => n.type === filters.type);
      }
      if (filters.since) {
        notifications = notifications.filter(n => n.timestamp >= filters.since!);
      }
      if (filters.limit) {
        notifications = notifications.slice(0, filters.limit);
      }
    }

    return notifications;
  }

  // Get notification statistics
  getStats(): {
    total: number;
    byType: Record<string, number>;
    recent: number; // Last hour
    persistent: number;
  } {
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);

    const byType = this.notifications.reduce((acc, n) => {
      acc[n.type] = (acc[n.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const recent = this.notifications.filter(n => n.timestamp >= hourAgo).length;
    const persistent = this.notifications.filter(n => n.persistent).length;

    return {
      total: this.notifications.length,
      byType,
      recent,
      persistent
    };
  }

  // Clear notifications
  clear(): void {
    this.notifications = [];
    this.notifySubscribers();
  }

  // Remove specific notification
  remove(id: string): boolean {
    const index = this.notifications.findIndex(n => n.id === id);
    if (index !== -1) {
      this.notifications.splice(index, 1);
      this.notifySubscribers();
      return true;
    }
    return false;
  }

  // Mark notification as read (for future use)
  markAsRead(id: string): boolean {
    const notification = this.notifications.find(n => n.id === id);
    if (notification) {
      notification.metadata = { ...notification.metadata, read: true };
      this.notifySubscribers();
      return true;
    }
    return false;
  }
}

// Create singleton instance
export const notificationService = new NotificationService();

// React hook for notification history
import React from 'react';

export function useNotifications(filters?: {
  type?: string;
  since?: Date;
  limit?: number;
}): [Notification[], () => void] {
  const [notifications, setNotifications] = React.useState<Notification[]>([]);

  React.useEffect(() => {
    const unsubscribe = notificationService.subscribe((allNotifications) => {
      let filtered = allNotifications;

      if (filters) {
        if (filters.type) {
          filtered = filtered.filter(n => n.type === filters.type);
        }
        if (filters.since) {
          filtered = filtered.filter(n => n.timestamp >= filters.since!);
        }
        if (filters.limit) {
          filtered = filtered.slice(0, filters.limit);
        }
      }

      setNotifications(filtered);
    });

    return unsubscribe;
  }, [filters?.type, filters?.since, filters?.limit]);

  const clearNotifications = React.useCallback(() => {
    notificationService.clear();
  }, []);

  return [notifications, clearNotifications];
}