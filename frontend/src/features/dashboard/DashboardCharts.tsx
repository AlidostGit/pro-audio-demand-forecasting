/**
 * Dashboard Charts - Performance visualizations and analytics
 */
import React, { useMemo } from 'react';

interface ChartData {
  name: string;
  value: number;
  color?: string;
}

interface LineChartData {
  date: string;
  actual: number;
  forecast: number;
}

interface DashboardChartsProps {
  performance?: {
    accuracy?: number;
    mape?: number;
    rmse?: number;
    trends?: LineChartData[];
  };
  categories?: {
    distribution?: ChartData[];
    performance?: ChartData[];
  };
  refreshKey?: number;
}

function SimpleBarChart({ data, title }: { data: ChartData[]; title: string }) {
  const maxValue = Math.max(...data.map(d => d.value));

  return (
    <div className="bg-white p-6 rounded-lg shadow border">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <div className="space-y-3">
        {data.map((item, index) => (
          <div key={index} className="flex items-center">
            <div className="w-24 text-sm text-gray-600 truncate">{item.name}</div>
            <div className="flex-1 mx-3">
              <div className="bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                  style={{ width: `${(item.value / maxValue) * 100}%` }}
                ></div>
              </div>
            </div>
            <div className="w-16 text-sm text-gray-900 text-right">
              {item.value.toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SimpleLineChart({ data, title }: { data: LineChartData[]; title: string }) {
  const maxValue = Math.max(...data.flatMap(d => [d.actual, d.forecast]));
  const minValue = Math.min(...data.flatMap(d => [d.actual, d.forecast]));
  const range = maxValue - minValue;

  const getY = (value: number) => {
    return ((maxValue - value) / range) * 200; // 200px height
  };

  const points = data.map((d, i) => ({
    x: (i / (data.length - 1)) * 400, // 400px width
    actualY: getY(d.actual),
    forecastY: getY(d.forecast),
  }));

  const actualPath = `M ${points.map(p => `${p.x},${p.actualY}`).join(' L ')}`;
  const forecastPath = `M ${points.map(p => `${p.x},${p.forecastY}`).join(' L ')}`;

  return (
    <div className="bg-white p-6 rounded-lg shadow border">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">{title}</h3>
      <div className="relative">
        <svg width="400" height="200" className="mx-auto">
          <path
            d={actualPath}
            stroke="#2563eb"
            strokeWidth="2"
            fill="none"
            strokeDasharray="0"
          />
          <path
            d={forecastPath}
            stroke="#dc2626"
            strokeWidth="2"
            fill="none"
            strokeDasharray="5,5"
          />
          {points.map((point, i) => (
            <g key={i}>
              <circle cx={point.x} cy={point.actualY} r="3" fill="#2563eb" />
              <circle cx={point.x} cy={point.forecastY} r="3" fill="#dc2626" />
            </g>
          ))}
        </svg>
        <div className="flex justify-center mt-4 space-x-6">
          <div className="flex items-center">
            <div className="w-4 h-0.5 bg-blue-600 mr-2"></div>
            <span className="text-sm text-gray-600">Actual</span>
          </div>
          <div className="flex items-center">
            <div className="w-4 h-0.5 bg-red-600 border-dashed mr-2"></div>
            <span className="text-sm text-gray-600">Forecast</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function PerformanceMetrics({ performance }: { performance?: any }) {
  const metrics = [
    {
      label: 'Accuracy',
      value: performance?.accuracy || 0,
      unit: '%',
      color: 'text-green-600',
    },
    {
      label: 'MAPE',
      value: performance?.mape || 0,
      unit: '%',
      color: 'text-blue-600',
    },
    {
      label: 'RMSE',
      value: performance?.rmse || 0,
      unit: '',
      color: 'text-purple-600',
    },
  ];

  return (
    <div className="bg-white p-6 rounded-lg shadow border">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Model Performance</h3>
      <div className="grid grid-cols-3 gap-4">
        {metrics.map((metric, index) => (
          <div key={index} className="text-center">
            <div className={`text-2xl font-bold ${metric.color}`}>
              {metric.value.toFixed(1)}{metric.unit}
            </div>
            <div className="text-sm text-gray-600">{metric.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardCharts({ performance, categories, refreshKey }: DashboardChartsProps) {
  const categoryDistribution = useMemo(() => {
    return categories?.distribution || [
      { name: 'Electronics', value: 1250 },
      { name: 'Clothing', value: 980 },
      { name: 'Home & Garden', value: 750 },
      { name: 'Sports', value: 620 },
      { name: 'Books', value: 450 },
    ];
  }, [categories?.distribution]);

  const categoryPerformance = useMemo(() => {
    return categories?.performance || [
      { name: 'Electronics', value: 94.2 },
      { name: 'Clothing', value: 91.8 },
      { name: 'Home & Garden', value: 89.5 },
      { name: 'Sports', value: 87.3 },
      { name: 'Books', value: 85.1 },
    ];
  }, [categories?.performance]);

  const trendData = useMemo(() => {
    return performance?.trends || [
      { date: '2024-01', actual: 120, forecast: 118 },
      { date: '2024-02', actual: 135, forecast: 132 },
      { date: '2024-03', actual: 128, forecast: 125 },
      { date: '2024-04', actual: 142, forecast: 145 },
      { date: '2024-05', actual: 156, forecast: 158 },
      { date: '2024-06', actual: 149, forecast: 151 },
    ];
  }, [performance?.trends, refreshKey]);

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900">Analytics & Performance</h2>
      
      {/* Performance Metrics */}
      <PerformanceMetrics performance={performance} />
      
      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Forecast Trends */}
        <SimpleLineChart 
          data={trendData}
          title="Forecast vs Actual Trends"
        />
        
        {/* Category Distribution */}
        <SimpleBarChart 
          data={categoryDistribution}
          title="SKU Distribution by Category"
        />
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Performance */}
        <SimpleBarChart 
          data={categoryPerformance}
          title="Forecast Accuracy by Category (%)"
        />
        
        {/* Additional Metrics */}
        <div className="bg-white p-6 rounded-lg shadow border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">System Insights</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Data Quality Score</span>
              <span className="font-semibold text-green-600">96.5%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Model Training Frequency</span>
              <span className="font-semibold">Weekly</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Last Model Update</span>
              <span className="font-semibold">2 days ago</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Prediction Horizon</span>
              <span className="font-semibold">12 months</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
