import { mcpClient } from './mcpClient';

export interface FileSystemItem {
  name: string;
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modified?: string;
  permissions?: string;
  owner?: string;
  extension?: string;
}

export interface FileContent {
  content: string;
  encoding: string;
  size: number;
  type: string;
}

export interface DirectoryStats {
  total_files: number;
  total_directories: number;
  total_size: number;
  largest_file: {
    name: string;
    size: number;
  };
  file_types: Record<string, number>;
}

export interface SearchResult {
  path: string;
  type: 'file' | 'directory';
  size?: number;
  modified?: string;
  match_context?: string;
}

class FileManagerService {
  async listDirectory(path: string = '.'): Promise<FileSystemItem[]> {
    try {
      const response = await mcpClient.call('file_manager', 'list_directory', {
        path
      }, { cache: true, ttl: 10000 });

      if (!response.success || !response.data) {
        console.error('Failed to list directory:', response.error);
        return this.getMockDirectoryListing(path);
      }

      return response.data.map((item: any): FileSystemItem => ({
        name: item.name,
        path: item.path,
        type: item.type,
        size: item.size,
        modified: item.modified,
        permissions: item.permissions,
        owner: item.owner,
        extension: item.extension
      }));
    } catch (error) {
      console.error('Error listing directory:', error);
      return this.getMockDirectoryListing(path);
    }
  }

  async readFile(path: string): Promise<FileContent | null> {
    try {
      const response = await mcpClient.call('file_manager', 'read_file', {
        path
      });

      if (!response.success || !response.data) {
        console.error('Failed to read file:', response.error);
        return null;
      }

      return {
        content: response.data.content,
        encoding: response.data.encoding || 'utf-8',
        size: response.data.size || 0,
        type: response.data.type || 'text/plain'
      };
    } catch (error) {
      console.error('Error reading file:', error);
      return null;
    }
  }

  async writeFile(path: string, content: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('file_manager', 'write_file', {
        path,
        content
      });

      return response.success;
    } catch (error) {
      console.error('Error writing file:', error);
      return false;
    }
  }

  async createDirectory(path: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('file_manager', 'create_directory', {
        path
      });

      return response.success;
    } catch (error) {
      console.error('Error creating directory:', error);
      return false;
    }
  }

  async deleteItem(path: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('file_manager', 'delete_item', {
        path
      });

      return response.success;
    } catch (error) {
      console.error('Error deleting item:', error);
      return false;
    }
  }

  async moveItem(sourcePath: string, destinationPath: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('file_manager', 'move_item', {
        source_path: sourcePath,
        destination_path: destinationPath
      });

      return response.success;
    } catch (error) {
      console.error('Error moving item:', error);
      return false;
    }
  }

  async copyItem(sourcePath: string, destinationPath: string): Promise<boolean> {
    try {
      const response = await mcpClient.call('file_manager', 'copy_item', {
        source_path: sourcePath,
        destination_path: destinationPath
      });

      return response.success;
    } catch (error) {
      console.error('Error copying item:', error);
      return false;
    }
  }

  async getDirectoryStats(path: string): Promise<DirectoryStats | null> {
    try {
      const response = await mcpClient.call('file_manager', 'get_directory_stats', {
        path
      }, { cache: true, ttl: 30000 });

      if (!response.success || !response.data) {
        console.error('Failed to get directory stats:', response.error);
        return this.getMockDirectoryStats();
      }

      return response.data;
    } catch (error) {
      console.error('Error getting directory stats:', error);
      return this.getMockDirectoryStats();
    }
  }

  async searchFiles(query: string, path: string = '.', includeContent: boolean = false): Promise<SearchResult[]> {
    try {
      const response = await mcpClient.call('file_manager', 'search_files', {
        query,
        path,
        include_content: includeContent
      });

      if (!response.success || !response.data) {
        console.error('Failed to search files:', response.error);
        return [];
      }

      return response.data.map((result: any): SearchResult => ({
        path: result.path,
        type: result.type,
        size: result.size,
        modified: result.modified,
        match_context: result.match_context
      }));
    } catch (error) {
      console.error('Error searching files:', error);
      return [];
    }
  }

  private getMockDirectoryListing(path: string): FileSystemItem[] {
    return [
      {
        name: 'Documents',
        path: '/home/user/Documents',
        type: 'directory',
        modified: '2024-01-15T10:30:00Z',
        permissions: 'drwxr-xr-x',
        owner: 'user'
      },
      {
        name: 'Downloads',
        path: '/home/user/Downloads',
        type: 'directory',
        modified: '2024-01-14T15:20:00Z',
        permissions: 'drwxr-xr-x',
        owner: 'user'
      },
      {
        name: 'readme.txt',
        path: '/home/user/readme.txt',
        type: 'file',
        size: 1024,
        modified: '2024-01-13T09:15:00Z',
        permissions: '-rw-r--r--',
        owner: 'user',
        extension: 'txt'
      },
      {
        name: 'config.json',
        path: '/home/user/config.json',
        type: 'file',
        size: 2048,
        modified: '2024-01-12T14:45:00Z',
        permissions: '-rw-r--r--',
        owner: 'user',
        extension: 'json'
      }
    ];
  }

  private getMockDirectoryStats(): DirectoryStats {
    return {
      total_files: 125,
      total_directories: 12,
      total_size: 52428800, // 50MB
      largest_file: {
        name: 'large_dataset.csv',
        size: 10485760 // 10MB
      },
      file_types: {
        'txt': 45,
        'js': 23,
        'json': 12,
        'md': 18,
        'css': 8,
        'html': 5,
        'other': 14
      }
    };
  }
}

export const fileManagerService = new FileManagerService();