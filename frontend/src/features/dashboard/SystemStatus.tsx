/**
 * System Status - Real-time system health and status indicators
 */
import React from 'react';

interface StatusIndicatorProps {
  status: 'healthy' | 'warning' | 'error' | 'unknown';
  label: string;
  description?: string;
  lastChecked?: string;
}

function StatusIndicator({ status, label, description, lastChecked }: StatusIndicatorProps) {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'healthy':
        return {
          color: 'bg-green-500',
          textColor: 'text-green-700',
          bgColor: 'bg-green-50',
          borderColor: 'border-green-200',
        };
      case 'warning':
        return {
          color: 'bg-yellow-500',
          textColor: 'text-yellow-700',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
        };
      case 'error':
        return {
          color: 'bg-red-500',
          textColor: 'text-red-700',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
        };
      default:
        return {
          color: 'bg-gray-500',
          textColor: 'text-gray-700',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
        };
    }
  };

  const config = getStatusConfig(status);

  return (
    <div className={`p-4 rounded-lg border ${config.bgColor} ${config.borderColor}`}>
      <div className="flex items-center">
        <div className={`w-3 h-3 rounded-full ${config.color} mr-3`}></div>
        <div className="flex-1">
          <h4 className={`font-medium ${config.textColor}`}>{label}</h4>
          {description && (
            <p className="text-sm text-gray-600 mt-1">{description}</p>
          )}
          {lastChecked && (
            <p className="text-xs text-gray-500 mt-1">
              Last checked: {new Date(lastChecked).toLocaleString()}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

interface SystemStatusProps {
  data?: {
    database?: {
      status: 'healthy' | 'warning' | 'error';
      responseTime?: number;
      connections?: number;
      lastChecked?: string;
    };
    api?: {
      status: 'healthy' | 'warning' | 'error';
      responseTime?: number;
      uptime?: number;
      lastChecked?: string;
    };
    ml?: {
      status: 'healthy' | 'warning' | 'error';
      modelsLoaded?: number;
      lastTraining?: string;
      lastChecked?: string;
    };
    cache?: {
      status: 'healthy' | 'warning' | 'error';
      hitRate?: number;
      memoryUsage?: number;
      lastChecked?: string;
    };
    scheduler?: {
      status: 'healthy' | 'warning' | 'error';
      activeTasks?: number;
      lastRun?: string;
      lastChecked?: string;
    };
  };
}

export default function SystemStatus({ data }: SystemStatusProps) {
  const isLoading = !data;

  if (isLoading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow border">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">System Status</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(5)].map((_, index) => (
            <div key={index} className="animate-pulse">
              <div className="p-4 rounded-lg border bg-gray-50">
                <div className="flex items-center">
                  <div className="w-3 h-3 rounded-full bg-gray-300 mr-3"></div>
                  <div className="flex-1">
                    <div className="h-4 bg-gray-300 rounded w-3/4 mb-2"></div>
                    <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const overallStatus = (() => {
    const statuses = [
      data?.database?.status,
      data?.api?.status,
      data?.ml?.status,
      data?.cache?.status,
      data?.scheduler?.status,
    ];

    if (statuses.includes('error')) return 'error';
    if (statuses.includes('warning')) return 'warning';
    if (statuses.every(s => s === 'healthy')) return 'healthy';
    return 'unknown';
  })();

  return (
    <div className="bg-white p-6 rounded-lg shadow border">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-gray-900">System Status</h2>
        <div className="flex items-center">
          <StatusIndicator
            status={overallStatus}
            label="Overall System"
            description={overallStatus === 'healthy' ? 'All systems operational' : 'Issues detected'}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Database Status */}
        <StatusIndicator
          status={data?.database?.status || 'unknown'}
          label="Database"
          description={
            data?.database?.responseTime
              ? `Response time: ${data.database.responseTime}ms`
              : 'Connection status unknown'
          }
          lastChecked={data?.database?.lastChecked}
        />

        {/* API Status */}
        <StatusIndicator
          status={data?.api?.status || 'unknown'}
          label="API Server"
          description={
            data?.api?.uptime
              ? `Uptime: ${Math.round(data.api.uptime)}%`
              : 'Uptime unknown'
          }
          lastChecked={data?.api?.lastChecked}
        />

        {/* ML Service Status */}
        <StatusIndicator
          status={data?.ml?.status || 'unknown'}
          label="ML Service"
          description={
            data?.ml?.modelsLoaded
              ? `Models loaded: ${data.ml.modelsLoaded}`
              : 'Model status unknown'
          }
          lastChecked={data?.ml?.lastChecked}
        />

        {/* Cache Status */}
        <StatusIndicator
          status={data?.cache?.status || 'unknown'}
          label="Cache Service"
          description={
            data?.cache?.hitRate
              ? `Hit rate: ${data.cache.hitRate.toFixed(1)}%`
              : 'Cache status unknown'
          }
          lastChecked={data?.cache?.lastChecked}
        />

        {/* Scheduler Status */}
        <StatusIndicator
          status={data?.scheduler?.status || 'unknown'}
          label="Task Scheduler"
          description={
            data?.scheduler?.activeTasks !== undefined
              ? `Active tasks: ${data.scheduler.activeTasks}`
              : 'Scheduler status unknown'
          }
          lastChecked={data?.scheduler?.lastChecked}
        />
      </div>

      {/* Additional System Information */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <h3 className="text-lg font-medium text-gray-900 mb-4">System Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {data?.database?.connections || 'N/A'}
            </div>
            <div className="text-sm text-gray-600">DB Connections</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {data?.api?.responseTime ? `${data.api.responseTime}ms` : 'N/A'}
            </div>
            <div className="text-sm text-gray-600">Avg Response</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">
              {data?.cache?.memoryUsage ? `${data.cache.memoryUsage.toFixed(1)}MB` : 'N/A'}
            </div>
            <div className="text-sm text-gray-600">Cache Memory</div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">
              {data?.ml?.lastTraining ? 
                new Date(data.ml.lastTraining).toLocaleDateString() : 'N/A'}
            </div>
            <div className="text-sm text-gray-600">Last Training</div>
          </div>
        </div>
      </div>
    </div>
  );
}
