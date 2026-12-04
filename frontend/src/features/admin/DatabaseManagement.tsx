'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Database, 
  RefreshCw, 
  Download, 
  Upload, 
  Trash2, 
  Settings,
  Activity,
  HardDrive,
  Clock,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

interface DatabaseConnection {
  id: string;
  name: string;
  type: string;
  status: 'connected' | 'disconnected' | 'error';
  lastSync: string;
  recordCount: number;
}

interface BackupFile {
  id: string;
  name: string;
  size: string;
  createdAt: string;
  type: 'full' | 'incremental';
  status: 'completed' | 'in-progress' | 'failed';
}

const DatabaseManagement: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);

  const [connections] = useState<DatabaseConnection[]>([
    {
      id: '1',
      name: 'Azure SQL Primary',
      type: 'Azure SQL',
      status: 'connected',
      lastSync: '2025-09-14 09:30:00',
      recordCount: 2547892
    },
    {
      id: '2',
      name: 'Data Warehouse',
      type: 'SQL Server',
      status: 'connected',
      lastSync: '2025-09-14 08:15:00',
      recordCount: 15623441
    },
    {
      id: '3',
      name: 'Cache Database',
      type: 'Redis',
      status: 'connected',
      lastSync: '2025-09-14 09:45:00',
      recordCount: 125000
    },
    {
      id: '4',
      name: 'Analytics DB',
      type: 'PostgreSQL',
      status: 'error',
      lastSync: '2025-09-13 16:30:00',
      recordCount: 892341
    }
  ]);

  const [backups] = useState<BackupFile[]>([
    {
      id: '1',
      name: 'daily_backup_20250914.sql',
      size: '2.3 GB',
      createdAt: '2025-09-14 02:00:00',
      type: 'full',
      status: 'completed'
    },
    {
      id: '2',
      name: 'incremental_20250914_12.sql',
      size: '145 MB',
      createdAt: '2025-09-14 12:00:00',
      type: 'incremental',
      status: 'completed'
    },
    {
      id: '3',
      name: 'weekly_backup_20250908.sql',
      size: '2.1 GB',
      createdAt: '2025-09-08 02:00:00',
      type: 'full',
      status: 'completed'
    },
    {
      id: '4',
      name: 'manual_backup_20250910.sql',
      size: '2.2 GB',
      createdAt: '2025-09-10 14:30:00',
      type: 'full',
      status: 'failed'
    }
  ]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
      case 'completed':
        return <Badge variant="default"><CheckCircle className="mr-1 h-3 w-3" />Connected</Badge>;
      case 'disconnected':
      case 'in-progress':
        return <Badge variant="secondary"><Clock className="mr-1 h-3 w-3" />In Progress</Badge>;
      case 'error':
      case 'failed':
        return <Badge variant="destructive"><AlertTriangle className="mr-1 h-3 w-3" />Error</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const handleTestConnection = async (connectionId: string) => {
    setIsLoading(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsLoading(false);
  };

  const handleBackup = async () => {
    setIsLoading(true);
    // Simulate backup process
    await new Promise(resolve => setTimeout(resolve, 3000));
    setIsLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Database Management</h2>
          <p className="text-muted-foreground">Manage database connections, backups, and maintenance</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={handleBackup} disabled={isLoading}>
            {isLoading ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Database className="mr-2 h-4 w-4" />
            )}
            Create Backup
          </Button>
        </div>
      </div>

      <Tabs defaultValue="connections" className="space-y-4">
        <TabsList>
          <TabsTrigger value="connections">Connections</TabsTrigger>
          <TabsTrigger value="backups">Backups</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
          <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
        </TabsList>

        <TabsContent value="connections" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Database Connections</CardTitle>
              <CardDescription>Manage and monitor database connections</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Sync</TableHead>
                    <TableHead>Records</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {connections.map((connection) => (
                    <TableRow key={connection.id}>
                      <TableCell className="font-medium">{connection.name}</TableCell>
                      <TableCell>{connection.type}</TableCell>
                      <TableCell>{getStatusBadge(connection.status)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(connection.lastSync).toLocaleString()}
                      </TableCell>
                      <TableCell>{connection.recordCount.toLocaleString()}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleTestConnection(connection.id)}
                            disabled={isLoading}
                          >
                            <RefreshCw className="h-3 w-3" />
                          </Button>
                          <Button variant="outline" size="sm">
                            <Settings className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="backups" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Database Backups</CardTitle>
              <CardDescription>Manage database backups and recovery</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Backup Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {backups.map((backup) => (
                    <TableRow key={backup.id}>
                      <TableCell className="font-medium">{backup.name}</TableCell>
                      <TableCell>
                        <Badge variant={backup.type === 'full' ? 'default' : 'secondary'}>
                          {backup.type}
                        </Badge>
                      </TableCell>
                      <TableCell>{backup.size}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(backup.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell>{getStatusBadge(backup.status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button variant="outline" size="sm">
                            <Download className="h-3 w-3" />
                          </Button>
                          <Button variant="outline" size="sm">
                            <Upload className="h-3 w-3" />
                          </Button>
                          <Button variant="outline" size="sm">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Settings className="mr-2 h-4 w-4" />
                  Database Optimization
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button className="w-full" variant="outline">
                  Rebuild Indexes
                </Button>
                <Button className="w-full" variant="outline">
                  Update Statistics
                </Button>
                <Button className="w-full" variant="outline">
                  Optimize Queries
                </Button>
                <Button className="w-full" variant="outline">
                  Cleanup Logs
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <HardDrive className="mr-2 h-4 w-4" />
                  Storage Management
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Total Storage</span>
                    <span>500 GB</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: '68%' }}></div>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Used: 340 GB</span>
                    <span>Free: 160 GB</span>
                  </div>
                </div>
                <Button className="w-full" variant="outline">
                  Archive Old Data
                </Button>
                <Button className="w-full" variant="outline">
                  Compress Tables
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="monitoring" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Query Performance</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">1.2s</div>
                <p className="text-xs text-muted-foreground">Average response time</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Connections</CardTitle>
                <Database className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">24/100</div>
                <p className="text-xs text-muted-foreground">Current / Maximum</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
                <HardDrive className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">45%</div>
                <p className="text-xs text-muted-foreground">Database server</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent Database Activities</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Backup completed successfully</p>
                    <p className="text-xs text-muted-foreground">Azure SQL Primary - daily_backup_20250914.sql</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-muted-foreground">2:00 AM</span>
                    <Badge variant="default">Success</Badge>
                  </div>
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Index rebuild completed</p>
                    <p className="text-xs text-muted-foreground">ProductForecast table optimization</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-muted-foreground">1:30 AM</span>
                    <Badge variant="default">Success</Badge>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Connection timeout detected</p>
                    <p className="text-xs text-muted-foreground">Analytics DB - PostgreSQL</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs text-muted-foreground">4:30 PM</span>
                    <Badge variant="destructive">Warning</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DatabaseManagement;
