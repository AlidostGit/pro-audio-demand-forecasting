/**
 * Dashboard Metrics - Key performance indicators display
 */
import React from 'react';

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: {
    value: number;
    type: 'increase' | 'decrease' | 'neutral';
  };
  unit?: string;
  loading?: boolean;
}

function MetricCard({ title, value, change, unit, loading }: MetricCardProps) {
  if (loading) {
    return (
      <div className="bg-white p-6 rounded-lg shadow border">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-8 bg-gray-200 rounded w-1/2 mb-2"></div>
          <div className="h-3 bg-gray-200 rounded w-1/4"></div>
        </div>
      </div>
    );
  }

  const getChangeColor = (type: string) => {
    switch (type) {
      case 'increase':
        return 'text-green-600';
      case 'decrease':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow border">
      <h3 className="text-sm font-medium text-gray-500 mb-2">{title}</h3>
      <div className="flex items-baseline">
        <p className="text-2xl font-semibold text-gray-900">
          {typeof value === 'number' ? value.toLocaleString() : value}
        </p>
        {unit && <span className="ml-1 text-sm text-gray-500">{unit}</span>}
      </div>
      {change && (
        <p className={`text-sm mt-2 ${getChangeColor(change.type)}`}>
          {change.type === 'increase' ? '+' : change.type === 'decrease' ? '-' : ''}
          {Math.abs(change.value)}% from last period
        </p>
      )}
    </div>
  );
}

interface DashboardMetricsProps {
  data?: {
    totalSkus?: number;
    activeSkus?: number;
    inactiveSkus?: number;
    forecastAccuracy?: number;
    totalRevenue?: number;
    averageDemand?: number;
    pendingReviews?: number;
    lastUpdated?: string;
  };
}

export default function DashboardMetrics({ data }: DashboardMetricsProps) {
  const isLoading = !data;

  const metrics = [
    {
      title: 'Total SKUs',
      value: data?.totalSkus || 0,
      change: {
        value: 5.2,
        type: 'increase' as const,
      },
    },
    {
      title: 'Active SKUs',
      value: data?.activeSkus || 0,
      change: {
        value: 2.1,
        type: 'increase' as const,
      },
    },
    {
      title: 'Inactive SKUs',
      value: data?.inactiveSkus || 0,
      change: {
        value: 1.5,
        type: 'decrease' as const,
      },
    },
    {
      title: 'Forecast Accuracy',
      value: data?.forecastAccuracy || 0,
      unit: '%',
      change: {
        value: 3.2,
        type: 'increase' as const,
      },
    },
    {
      title: 'Total Revenue',
      value: data?.totalRevenue ? `$${(data.totalRevenue / 1000000).toFixed(1)}M` : '$0M',
      change: {
        value: 8.5,
        type: 'increase' as const,
      },
    },
    {
      title: 'Average Demand',
      value: data?.averageDemand || 0,
      unit: 'units',
      change: {
        value: 4.3,
        type: 'increase' as const,
      },
    },
    {
      title: 'Pending Reviews',
      value: data?.pendingReviews || 0,
      change: {
        value: 12.0,
        type: 'decrease' as const,
      },
    },
    {
      title: 'System Health',
      value: '98.5',
      unit: '%',
      change: {
        value: 0.2,
        type: 'increase' as const,
      },
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900">Key Metrics</h2>
        {data?.lastUpdated && (
          <p className="text-sm text-gray-500">
            Last updated: {new Date(data.lastUpdated).toLocaleString()}
          </p>
        )}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((metric, index) => (
          <MetricCard
            key={index}
            title={metric.title}
            value={metric.value}
            unit={metric.unit}
            change={metric.change}
            loading={isLoading}
          />
        ))}
      </div>
    </div>
  );
}
