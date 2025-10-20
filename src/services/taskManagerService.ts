import { mcpClient } from './mcpClient';

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  category: string;
  created_at: string;
  updated_at: string;
  started_at?: string;
  completed_at?: string;
  progress?: number;
  estimated_duration?: number;
  actual_duration?: number;
  dependencies?: string[];
  assigned_to?: string;
  tags?: string[];
  output?: string;
  error_message?: string;
}

export interface TaskTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  default_priority: 'low' | 'medium' | 'high' | 'urgent';
  estimated_duration: number;
  parameters: TaskParameter[];
}

export interface TaskParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'select';
  required: boolean;
  default_value?: any;
  options?: string[];
  description?: string;
}

export interface TaskStats {
  total_tasks: number;
  completed_tasks: number;
  running_tasks: number;
  failed_tasks: number;
  pending_tasks: number;
  avg_completion_time: number;
  success_rate: number;
  tasks_by_category: Record<string, number>;
  tasks_by_priority: Record<string, number>;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  status: 'active' | 'paused' | 'completed' | 'failed';
  created_at: string;
  updated_at: string;
}

export interface WorkflowStep {
  id: string;
  name: string;
  task_template_id: string;
  parameters: Record<string, any>;
  depends_on?: string[];
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
}

class TaskManagerService {
  async getTasks(filter?: { status?: string; category?: string; priority?: string }): Promise<Task[]> {
    try {
      const response = await mcpClient.call('task_manager', 'get_tasks', {
        filter
      }, { cache: true, ttl: 5000 });

      if (!response.success || !response.data) {
        console.error('Failed to get tasks:', response.error);
        return this.getMockTasks();
      }

      return response.data.map((task: any): Task => ({
        id: task.id,
        title: task.title,
        description: task.description,
        status: task.status,
        priority: task.priority,
        category: task.category,
        created_at: task.created_at,
        updated_at: task.updated_at,
        started_at: task.started_at,
        completed_at: task.completed_at,
        progress: task.progress,
        estimated_duration: task.estimated_duration,
        actual_duration: task.actual_duration,
        dependencies: task.dependencies,
        assigned_to: task.assigned_to,
        tags: task.tags,
        output: task.output,
        error_message: task.error_message
      }));
    } catch (error) {
      console.error('Error getting tasks:', error);
      return this.getMockTasks();
    }
  }

  async createTask(taskData: Partial<Task>): Promise<Task | null> {
    try {
      const response = await mcpClient.call('task_manager', 'create_task', {
        task_data: taskData
      });

      if (!response.success || !response.data) {
        console.error('Failed to create task:', response.error);
        return null;
      }

      return response.data;
    } catch (error) {
      console.error('Error creating task:', error);
      return null;
    }
  }

  async updateTask(taskId: string, updates: Partial<Task>): Promise<boolean> {
    try {
      const response = await mcpClient.call('task_manager', 'update_task', {
        task_id: taskId,
        updates
      });

      return response.success;
    } catch (error) {
      console.error('Error updating task:', error);
      return false;
    }
  }

  async deleteTask(taskId: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('task_manager', 'delete_task', {
        task_id: taskId
      });

      return response.success;
    } catch (error) {
      console.error('Error deleting task:', error);
      return false;
    }
  }

  async startTask(taskId: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('task_manager', 'start_task', {
        task_id: taskId
      });

      return response.success;
    } catch (error) {
      console.error('Error starting task:', error);
      return false;
    }
  }

  async stopTask(taskId: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('task_manager', 'stop_task', {
        task_id: taskId
      });

      return response.success;
    } catch (error) {
      console.error('Error stopping task:', error);
      return false;
    }
  }

  async getTaskTemplates(): Promise<TaskTemplate[]> {
    try {
      const response = await mcpClient.call('task_manager', 'get_task_templates', {}, {
        cache: true,
        ttl: 60000
      });

      if (!response.success || !response.data) {
        console.error('Failed to get task templates:', response.error);
        return this.getMockTaskTemplates();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting task templates:', error);
      return this.getMockTaskTemplates();
    }
  }

  async getTaskStats(): Promise<TaskStats | null> {
    try {
      const response = await mcpClient.call('task_manager', 'get_task_stats', {}, {
        cache: true,
        ttl: 10000
      });

      if (!response.success || !response.data) {
        console.error('Failed to get task stats:', response.error);
        return this.getMockTaskStats();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting task stats:', error);
      return this.getMockTaskStats();
    }
  }

  async getWorkflows(): Promise<Workflow[]> {
    try {
      const response = await mcpClient.call('task_manager', 'get_workflows', {}, {
        cache: true,
        ttl: 10000
      });

      if (!response.success || !response.data) {
        console.error('Failed to get workflows:', response.error);
        return this.getMockWorkflows();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting workflows:', error);
      return this.getMockWorkflows();
    }
  }

  async createWorkflow(workflowData: Partial<Workflow>): Promise<Workflow | null> {
    try {
      const response = await mcpClient.call('task_manager', 'create_workflow', {
        workflow_data: workflowData
      });

      if (!response.success || !response.data) {
        console.error('Failed to create workflow:', response.error);
        return null;
      }

      return response.data;
    } catch (error) {
      console.error('Error creating workflow:', error);
      return null;
    }
  }

  async executeWorkflow(workflowId: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('task_manager', 'execute_workflow', {
        workflow_id: workflowId
      });

      return response.success;
    } catch (error) {
      console.error('Error executing workflow:', error);
      return false;
    }
  }

  private getMockTasks(): Task[] {
    return [
      {
        id: '1',
        title: 'Daily Portfolio Sync',
        description: 'Synchronize portfolio data from all connected accounts',
        status: 'completed',
        priority: 'high',
        category: 'Data Sync',
        created_at: '2024-01-15T08:00:00Z',
        updated_at: '2024-01-15T08:15:00Z',
        started_at: '2024-01-15T08:01:00Z',
        completed_at: '2024-01-15T08:15:00Z',
        progress: 100,
        estimated_duration: 900,
        actual_duration: 840,
        tags: ['automated', 'daily']
      },
      {
        id: '2',
        title: 'Generate Monthly Report',
        description: 'Create comprehensive monthly financial report',
        status: 'running',
        priority: 'medium',
        category: 'Reporting',
        created_at: '2024-01-15T09:00:00Z',
        updated_at: '2024-01-15T09:30:00Z',
        started_at: '2024-01-15T09:15:00Z',
        progress: 65,
        estimated_duration: 1800,
        tags: ['report', 'monthly']
      },
      {
        id: '3',
        title: 'Dividend Analysis Update',
        description: 'Update dividend aristocrats and yield analysis',
        status: 'pending',
        priority: 'medium',
        category: 'Analysis',
        created_at: '2024-01-15T10:00:00Z',
        updated_at: '2024-01-15T10:00:00Z',
        estimated_duration: 600,
        dependencies: ['1'],
        tags: ['dividends', 'analysis']
      },
      {
        id: '4',
        title: 'System Backup',
        description: 'Backup all financial data and configurations',
        status: 'failed',
        priority: 'high',
        category: 'Maintenance',
        created_at: '2024-01-15T07:00:00Z',
        updated_at: '2024-01-15T07:30:00Z',
        started_at: '2024-01-15T07:15:00Z',
        progress: 25,
        estimated_duration: 1200,
        actual_duration: 900,
        error_message: 'Backup location not accessible',
        tags: ['backup', 'maintenance']
      }
    ];
  }

  private getMockTaskTemplates(): TaskTemplate[] {
    return [
      {
        id: '1',
        name: 'Portfolio Sync',
        description: 'Synchronize portfolio data from external sources',
        category: 'Data Sync',
        default_priority: 'high',
        estimated_duration: 900,
        parameters: [
          {
            name: 'account_ids',
            type: 'string',
            required: false,
            description: 'Comma-separated list of account IDs to sync'
          },
          {
            name: 'force_refresh',
            type: 'boolean',
            required: false,
            default_value: false,
            description: 'Force refresh of all data'
          }
        ]
      },
      {
        id: '2',
        name: 'Financial Report',
        description: 'Generate financial reports',
        category: 'Reporting',
        default_priority: 'medium',
        estimated_duration: 1800,
        parameters: [
          {
            name: 'report_type',
            type: 'select',
            required: true,
            options: ['daily', 'weekly', 'monthly', 'quarterly'],
            description: 'Type of report to generate'
          },
          {
            name: 'include_charts',
            type: 'boolean',
            required: false,
            default_value: true,
            description: 'Include charts in the report'
          }
        ]
      }
    ];
  }

  private getMockTaskStats(): TaskStats {
    return {
      total_tasks: 156,
      completed_tasks: 142,
      running_tasks: 3,
      failed_tasks: 8,
      pending_tasks: 3,
      avg_completion_time: 450, // seconds
      success_rate: 91.0,
      tasks_by_category: {
        'Data Sync': 45,
        'Reporting': 32,
        'Analysis': 28,
        'Maintenance': 25,
        'Monitoring': 18,
        'Other': 8
      },
      tasks_by_priority: {
        'urgent': 5,
        'high': 42,
        'medium': 78,
        'low': 31
      }
    };
  }

  private getMockWorkflows(): Workflow[] {
    return [
      {
        id: '1',
        name: 'Daily Financial Pipeline',
        description: 'Complete daily data synchronization and analysis',
        status: 'active',
        created_at: '2024-01-10T00:00:00Z',
        updated_at: '2024-01-15T08:00:00Z',
        steps: [
          {
            id: 'step1',
            name: 'Sync Portfolio Data',
            task_template_id: '1',
            parameters: { force_refresh: false },
            status: 'completed'
          },
          {
            id: 'step2',
            name: 'Update Market Data',
            task_template_id: '1',
            parameters: { account_ids: 'market_data' },
            depends_on: ['step1'],
            status: 'running'
          },
          {
            id: 'step3',
            name: 'Generate Daily Report',
            task_template_id: '2',
            parameters: { report_type: 'daily', include_charts: true },
            depends_on: ['step1', 'step2'],
            status: 'pending'
          }
        ]
      }
    ];
  }
}

export const taskManagerService = new TaskManagerService();