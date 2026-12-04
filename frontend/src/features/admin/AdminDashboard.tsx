'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Users, Database, Cpu, AlertTriangle, CheckCircle } from 'lucide-react';
import { adminService, SystemStats } from '@/lib/api-client';

const AdminDashboard: React.FC = () => {
  const [systemStats, setSystemStats] = useState<SystemStats>({
    activeUsers: 0,
    totalForecasts: 0,
    databaseSize: '0 MB',
    cpuUsage: '0%',
    memoryUsage: '0%',
    uptime: '0 days'
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSystemStats = async () => {
      try {
        setLoading(true);
        const stats = await adminService.getSystemStats();
        setSystemStats(stats as SystemStats);
        setError(null);
      } catch (err) {
        console.error('Failed to fetch system stats:', err);
        setError('Failed to load system statistics');
        // Use mock data as fallback
        setSystemStats({
          activeUsers: 12,
          totalForecasts: 3400,
          databaseSize: '2.4 GB',
          cpuUsage: '68%',
          memoryUsage: '45%',
          uptime: '15 days'
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSystemStats();
    
    // Refresh stats every 30 seconds
    const interval = setInterval(fetchSystemStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const recentActivities = [
    { id: 1, action: 'User login', user: 'john.doe@company.com', timestamp: '2 minutes ago', status: 'success' },
    { id: 2, action: 'Forecast generated', user: 'system', timestamp: '5 minutes ago', status: 'success' },
    { id: 3, action: 'Database backup', user: 'system', timestamp: '1 hour ago', status: 'success' },
    { id: 4, action: 'Failed login attempt', user: 'unknown@test.com', timestamp: '2 hours ago', status: 'warning' }
  ];

  const systemHealth = [
    { component: 'Database', status: 'healthy', uptime: '99.9%' },
    { component: 'API Server', status: 'healthy', uptime: '99.8%' },
    { component: 'ML Engine', status: 'healthy', uptime: '99.5%' },
    { component: 'Cache Service', status: 'warning', uptime: '98.2%' }
  ];

  return (
    <div className="space-y-6">
      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              <span className="text-destructive">{error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* System Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : systemStats.activeUsers}
            </div>
            <p className="text-xs text-muted-foreground">Currently logged in</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Forecasts</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : systemStats.totalForecasts.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">Generated this month</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Database Size</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : systemStats.databaseSize}
            </div>
            <p className="text-xs text-muted-foreground">Total storage used</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
            <Cpu className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : systemStats.cpuUsage}
            </div>
            <p className="text-xs text-muted-foreground">Current utilization</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
            <Cpu className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : systemStats.memoryUsage}
            </div>
            <p className="text-xs text-muted-foreground">Current utilization</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">System Uptime</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? '...' : systemStats.uptime}
            </div>
            <p className="text-xs text-muted-foreground">Continuous operation</p>
          </CardContent>
        </Card>
      </div>

      {/* System Health */}
      <Card>
        <CardHeader>
          <CardTitle>System Health</CardTitle>
          <CardDescription>Current status of system components</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {systemHealth.map((component, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {component.status === 'healthy' ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-yellow-500" />
                  )}
                  <span className="font-medium">{component.component}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-muted-foreground">Uptime: {component.uptime}</span>
                  <Badge variant={component.status === 'healthy' ? 'default' : 'secondary'}>
                    {component.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activities */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activities</CardTitle>
          <CardDescription>Latest system events and user actions</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentActivities.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between">
                <div className="space-y-1">
                  <p className="text-sm font-medium">{activity.action}</p>
                  <p className="text-xs text-muted-foreground">{activity.user}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-muted-foreground">{activity.timestamp}</span>
                  <Badge variant={activity.status === 'success' ? 'default' : 'destructive'}>
                    {activity.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminDashboard;
