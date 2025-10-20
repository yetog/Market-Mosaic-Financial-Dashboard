import React, { useState, useEffect } from 'react';
import { PageLayout } from '@/components/layout/PageLayout';
import { fileManagerService, FileSystemItem, FileContent, DirectoryStats, SearchResult } from '@/services/fileManagerService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Textarea } from '@/components/ui/textarea';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import {
  Folder,
  File,
  Search,
  Upload,
  Download,
  Edit,
  Trash2,
  Copy,
  Move,
  Plus,
  Home,
  ChevronRight,
  FileText,
  Image,
  Music,
  Video,
  Archive,
  Code,
  HardDrive
} from 'lucide-react';

const FileManager = () => {
  const [currentPath, setCurrentPath] = useState('/');
  const [items, setItems] = useState<FileSystemItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [directoryStats, setDirectoryStats] = useState<DirectoryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [fileContent, setFileContent] = useState<FileContent | null>(null);
  const [editingFile, setEditingFile] = useState<string | null>(null);
  const [newFileName, setNewFileName] = useState('');
  const [newDirName, setNewDirName] = useState('');
  const [fileFilter, setFileFilter] = useState<string>('all');

  useEffect(() => {
    loadDirectory(currentPath);
    loadDirectoryStats(currentPath);
  }, [currentPath]);

  const loadDirectory = async (path: string) => {
    try {
      setLoading(true);
      const directoryItems = await fileManagerService.listDirectory(path);
      setItems(directoryItems);
      setSelectedItems(new Set());
    } catch (error) {
      console.error('Error loading directory:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDirectoryStats = async (path: string) => {
    try {
      const stats = await fileManagerService.getDirectoryStats(path);
      setDirectoryStats(stats);
    } catch (error) {
      console.error('Error loading directory stats:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      const results = await fileManagerService.searchFiles(searchQuery, currentPath, true);
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching files:', error);
    }
  };

  const handleItemClick = async (item: FileSystemItem) => {
    if (item.type === 'directory') {
      setCurrentPath(item.path);
    } else {
      await openFile(item.path);
    }
  };

  const openFile = async (path: string) => {
    try {
      const content = await fileManagerService.readFile(path);
      setFileContent(content);
    } catch (error) {
      console.error('Error opening file:', error);
    }
  };

  const saveFile = async (path: string, content: string) => {
    try {
      const success = await fileManagerService.writeFile(path, content);
      if (success) {
        setEditingFile(null);
        loadDirectory(currentPath);
      }
    } catch (error) {
      console.error('Error saving file:', error);
    }
  };

  const createDirectory = async () => {
    if (!newDirName.trim()) return;

    try {
      const newPath = `${currentPath}/${newDirName}`;
      const success = await fileManagerService.createDirectory(newPath);
      if (success) {
        setNewDirName('');
        loadDirectory(currentPath);
      }
    } catch (error) {
      console.error('Error creating directory:', error);
    }
  };

  const deleteSelectedItems = async () => {
    try {
      const promises = Array.from(selectedItems).map(path =>
        fileManagerService.deleteItem(path)
      );
      await Promise.all(promises);
      loadDirectory(currentPath);
      setSelectedItems(new Set());
    } catch (error) {
      console.error('Error deleting items:', error);
    }
  };

  const navigateUp = () => {
    const parts = currentPath.split('/').filter(Boolean);
    if (parts.length > 0) {
      parts.pop();
      setCurrentPath('/' + parts.join('/'));
    }
  };

  const getFileIcon = (item: FileSystemItem) => {
    if (item.type === 'directory') {
      return <Folder className="w-4 h-4 text-blue-500" />;
    }

    const ext = item.extension?.toLowerCase() || '';
    if (['txt', 'md', 'doc', 'docx'].includes(ext)) {
      return <FileText className="w-4 h-4 text-gray-600" />;
    }
    if (['jpg', 'jpeg', 'png', 'gif', 'svg'].includes(ext)) {
      return <Image className="w-4 h-4 text-green-500" />;
    }
    if (['mp3', 'wav', 'flac'].includes(ext)) {
      return <Music className="w-4 h-4 text-purple-500" />;
    }
    if (['mp4', 'avi', 'mkv'].includes(ext)) {
      return <Video className="w-4 h-4 text-red-500" />;
    }
    if (['zip', 'rar', 'tar', 'gz'].includes(ext)) {
      return <Archive className="w-4 h-4 text-orange-500" />;
    }
    if (['js', 'ts', 'jsx', 'tsx', 'py', 'java', 'cpp'].includes(ext)) {
      return <Code className="w-4 h-4 text-blue-600" />;
    }
    return <File className="w-4 h-4 text-gray-500" />;
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '-';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    let i = 0;
    let size = bytes;
    while (size >= 1024 && i < sizes.length - 1) {
      size /= 1024;
      i++;
    }
    return `${size.toFixed(1)} ${sizes[i]}`;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString();
  };

  const filteredItems = items.filter(item => {
    if (fileFilter === 'all') return true;
    if (fileFilter === 'directories') return item.type === 'directory';
    if (fileFilter === 'files') return item.type === 'file';
    return item.extension === fileFilter;
  });

  const fileTypeData = directoryStats ? Object.entries(directoryStats.file_types).map(([type, count]) => ({
    name: type,
    value: count
  })) : [];

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

  const pathSegments = currentPath.split('/').filter(Boolean);

  return (
    <PageLayout title="File Manager">
      <div className="space-y-6">
        {/* Header with Navigation and Actions */}
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <nav className="flex items-center space-x-2 text-sm">
            <Button variant="ghost" size="sm" onClick={() => setCurrentPath('/')}>
              <Home className="w-4 h-4" />
            </Button>
            {pathSegments.map((segment, index) => (
              <React.Fragment key={index}>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCurrentPath('/' + pathSegments.slice(0, index + 1).join('/'))}
                >
                  {segment}
                </Button>
              </React.Fragment>
            ))}
          </nav>

          <div className="flex gap-2">
            <Dialog>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="w-4 h-4 mr-2" />
                  New Folder
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Folder</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="folder-name">Folder Name</Label>
                    <Input
                      id="folder-name"
                      value={newDirName}
                      onChange={(e) => setNewDirName(e.target.value)}
                      placeholder="Enter folder name"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={createDirectory}>Create</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            {selectedItems.size > 0 && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm">
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete ({selectedItems.size})
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Items</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to delete {selectedItems.size} item(s)? This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={deleteSelectedItems}>Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
        </div>

        <Tabs defaultValue="browse" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="browse">Browse</TabsTrigger>
            <TabsTrigger value="search">Search</TabsTrigger>
            <TabsTrigger value="stats">Statistics</TabsTrigger>
          </TabsList>

          <TabsContent value="browse" className="space-y-4">
            {/* File Filter */}
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={fileFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFileFilter('all')}
              >
                All
              </Button>
              <Button
                variant={fileFilter === 'directories' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFileFilter('directories')}
              >
                <Folder className="w-4 h-4 mr-1" />
                Folders
              </Button>
              <Button
                variant={fileFilter === 'files' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFileFilter('files')}
              >
                <File className="w-4 h-4 mr-1" />
                Files
              </Button>
            </div>

            {/* File List */}
            <Card>
              <CardContent className="p-0">
                {loading ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-muted-foreground">Loading...</div>
                  </div>
                ) : filteredItems.length === 0 ? (
                  <div className="flex items-center justify-center h-32">
                    <div className="text-muted-foreground">No items found</div>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="border-b">
                        <tr>
                          <th className="text-left p-4 w-12"></th>
                          <th className="text-left p-4">Name</th>
                          <th className="text-left p-4">Size</th>
                          <th className="text-left p-4">Modified</th>
                          <th className="text-left p-4">Permissions</th>
                          <th className="text-left p-4 w-24">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentPath !== '/' && (
                          <tr className="border-b hover:bg-muted/50 cursor-pointer" onClick={navigateUp}>
                            <td className="p-4">
                              <Folder className="w-4 h-4 text-muted-foreground" />
                            </td>
                            <td className="p-4 font-medium">..</td>
                            <td className="p-4 text-muted-foreground">-</td>
                            <td className="p-4 text-muted-foreground">-</td>
                            <td className="p-4 text-muted-foreground">-</td>
                            <td className="p-4"></td>
                          </tr>
                        )}
                        {filteredItems.map((item) => (
                          <tr
                            key={item.path}
                            className="border-b hover:bg-muted/50 cursor-pointer"
                            onClick={() => handleItemClick(item)}
                          >
                            <td className="p-4">
                              <input
                                type="checkbox"
                                checked={selectedItems.has(item.path)}
                                onChange={(e) => {
                                  e.stopPropagation();
                                  const newSelected = new Set(selectedItems);
                                  if (e.target.checked) {
                                    newSelected.add(item.path);
                                  } else {
                                    newSelected.delete(item.path);
                                  }
                                  setSelectedItems(newSelected);
                                }}
                                className="mr-2"
                              />
                              {getFileIcon(item)}
                            </td>
                            <td className="p-4">
                              <div className="font-medium">{item.name}</div>
                              {item.extension && (
                                <Badge variant="secondary" className="text-xs mt-1">
                                  {item.extension.toUpperCase()}
                                </Badge>
                              )}
                            </td>
                            <td className="p-4 text-muted-foreground">{formatFileSize(item.size)}</td>
                            <td className="p-4 text-muted-foreground">{formatDate(item.modified)}</td>
                            <td className="p-4 text-muted-foreground font-mono text-sm">{item.permissions}</td>
                            <td className="p-4">
                              <div className="flex gap-1">
                                {item.type === 'file' && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openFile(item.path);
                                    }}
                                  >
                                    <Edit className="w-3 h-3" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="search" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Search className="w-5 h-5" />
                  File Search
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Search files and content..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                  <Button onClick={handleSearch}>Search</Button>
                </div>

                {searchResults.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="font-medium">Search Results ({searchResults.length})</h3>
                    <div className="space-y-2">
                      {searchResults.map((result, index) => (
                        <div key={index} className="p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                          <div className="flex items-center gap-2">
                            {result.type === 'directory' ? (
                              <Folder className="w-4 h-4 text-blue-500" />
                            ) : (
                              <File className="w-4 h-4 text-gray-500" />
                            )}
                            <span className="font-medium">{result.path}</span>
                            <span className="text-muted-foreground text-sm">
                              {formatFileSize(result.size)}
                            </span>
                          </div>
                          {result.match_context && (
                            <div className="mt-2 text-sm text-muted-foreground bg-muted p-2 rounded">
                              {result.match_context}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="stats" className="space-y-4">
            {directoryStats && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <HardDrive className="w-5 h-5" />
                      Directory Overview
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-blue-50 rounded-lg">
                        <div className="text-sm text-blue-600 font-medium">Total Files</div>
                        <div className="text-2xl font-bold text-blue-900">{directoryStats.total_files}</div>
                      </div>
                      <div className="p-4 bg-green-50 rounded-lg">
                        <div className="text-sm text-green-600 font-medium">Directories</div>
                        <div className="text-2xl font-bold text-green-900">{directoryStats.total_directories}</div>
                      </div>
                      <div className="p-4 bg-purple-50 rounded-lg col-span-2">
                        <div className="text-sm text-purple-600 font-medium">Total Size</div>
                        <div className="text-2xl font-bold text-purple-900">{formatFileSize(directoryStats.total_size)}</div>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <div className="text-sm font-medium mb-2">Largest File</div>
                      <div className="flex justify-between">
                        <span className="text-sm">{directoryStats.largest_file.name}</span>
                        <span className="text-sm font-medium">{formatFileSize(directoryStats.largest_file.size)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>File Types Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={fileTypeData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            label={({ name, value }) => `${name}: ${value}`}
                            outerRadius={80}
                            fill="#8884d8"
                            dataKey="value"
                          >
                            {fileTypeData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* File Content Viewer/Editor */}
        {fileContent && (
          <Dialog open={!!fileContent} onOpenChange={() => setFileContent(null)}>
            <DialogContent className="max-w-4xl max-h-[80vh]">
              <DialogHeader>
                <DialogTitle>File Viewer</DialogTitle>
                <DialogDescription>{fileContent.type}</DialogDescription>
              </DialogHeader>
              <div className="overflow-auto max-h-96">
                {editingFile ? (
                  <Textarea
                    value={fileContent.content}
                    onChange={(e) => setFileContent({...fileContent, content: e.target.value})}
                    className="min-h-64 font-mono text-sm"
                  />
                ) : (
                  <pre className="whitespace-pre-wrap font-mono text-sm bg-muted p-4 rounded">
                    {fileContent.content}
                  </pre>
                )}
              </div>
              <DialogFooter>
                {!editingFile ? (
                  <Button onClick={() => setEditingFile('current')}>
                    <Edit className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                ) : (
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setEditingFile(null)}>
                      Cancel
                    </Button>
                    <Button onClick={() => saveFile('current', fileContent.content)}>
                      Save
                    </Button>
                  </div>
                )}
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </PageLayout>
  );
};

export default FileManager;