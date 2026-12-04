'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { extendedApiService } from '@/lib/api';
import { Activity, TrendingUp, Info } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

interface ActualVsForecastTimelineProps {
  brand?: string;
  category?: string;
  metric?: 'units' | 'revenue';
}

interface TimelineDataPoint {
  month_label: string;
  month_date: string;
  data_type: 'ACTUAL' | 'FORECAST';
  series_name: string;
  execution_id: string | null;
  units: number;
  revenue: number | null;
  sku_count: number;
  forecast_run_date: string | null;
  line_style: 'solid' | 'dashed';
  line_color: string;
}

interface TimelineData {
  timeline: TimelineDataPoint[];
  summary: {
    historical_months: number;
    forecast_months: number;
    historical_total_units: number;
    forecast_demand_total_units: number;
    forecast_fulfillment_total_units: number;
    historical_avg_monthly_units: number;
    forecast_demand_avg_monthly_units: number;
    forecast_fulfillment_avg_monthly_units: number;
    capacity_gap_avg_monthly_units: number;
    forecast_runs: Array<{
      execution_id: string;
      run_date: string;
    }>;
  };
}

export function ActualVsForecastTimeline({ brand, category, metric = 'units' }: ActualVsForecastTimelineProps) {
  const [showFulfillment, setShowFulfillment] = useState(true);

  const { data, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['actualVsForecastTimeline', brand, category, metric],
    queryFn: async () => {
      console.log('Loading timeline data with filters:', { brand, category, metric });
      const result = await extendedApiService.getActualVsForecastTimeline({
        brand: brand && brand !== 'All' && brand !== 'all' ? brand : undefined,
        category: category && category !== 'All' && category !== 'all' ? category : undefined,
        metric,
      });
      console.log('Timeline data loaded:', result);
      return result;
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
  });

  const error = queryError ? 'Failed to load timeline data' : null;

  if (loading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Actual Sales vs Forecast Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[400px]">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Actual Sales vs Forecast Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-[400px] text-red-500">
            {error || 'No data available'}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Prepare chart data - handle both old and new series names
  const actualData = data.timeline.filter(d => 
    d.series_name === 'Actual Sales (All Statuses)' || d.series_name === 'Delivered Sales'
  );
  
  // Get unique forecast runs and group by series
  const forecastRuns = data.summary.forecast_runs || [];
  const demandForecastsByRun = forecastRuns.map(run => ({
    run,
    data: data.timeline.filter(d => d.execution_id === run.execution_id && d.series_name.startsWith('Demand Forecast'))
  }));
  const fulfillmentForecastsByRun = forecastRuns.map(run => ({
    run,
    data: data.timeline.filter(d => d.execution_id === run.execution_id && d.series_name.startsWith('Fulfillment Forecast'))
  }));

  // DEBUG: Log filtered data
  console.log('Chart data breakdown:', {
    totalPoints: data.timeline.length,
    actualPoints: actualData.length,
    forecastRuns: forecastRuns.length,
    demandForecasts: demandForecastsByRun.length,
    fulfillmentForecasts: fulfillmentForecastsByRun.length,
  });

  // Get all unique months in order
  const allMonths = Array.from(new Set(data.timeline.map(d => d.month_label))).sort();

  // Create datasets
  const datasets: any[] = [
    {
      label: 'Actual Sales (All Statuses)',
      data: allMonths.map(month => {
        const point = actualData.find(d => d.month_label === month);
        return point ? point.units : null;
      }),
      borderColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgba(59, 130, 246, 0.1)',
      borderWidth: 2,
      tension: 0.4,
      pointRadius: 4,
      pointHoverRadius: 6,
      borderDash: [],
    },
  ];

  // Add demand forecast lines (one per run) with different opacity
  demandForecastsByRun.forEach((forecast, index) => {
    const opacity = 0.3 + (index * 0.35); // Older runs are lighter, newer runs are darker
    const runDate = new Date(forecast.run.run_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    datasets.push({
      label: `Demand Forecast (${runDate})`,
      data: allMonths.map(month => {
        const point = forecast.data.find(d => d.month_label === month);
        return point ? point.units : null;
      }),
      borderColor: `rgba(147, 51, 234, ${opacity})`,
      backgroundColor: `rgba(147, 51, 234, 0.05)`,
      borderWidth: 2,
      tension: 0.4,
      pointRadius: 3,
      pointHoverRadius: 5,
      borderDash: [5, 5],
    });
  });

  // Add fulfillment forecast lines if enabled
  if (showFulfillment) {
    fulfillmentForecastsByRun.forEach((forecast, index) => {
      const opacity = 0.3 + (index * 0.35);
      const runDate = new Date(forecast.run.run_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      datasets.push({
        label: `Fulfillment Forecast (${runDate})`,
        data: allMonths.map(month => {
          const point = forecast.data.find(d => d.month_label === month);
          return point ? point.units : null;
        }),
        borderColor: `rgba(34, 197, 94, ${opacity})`,
        backgroundColor: `rgba(34, 197, 94, 0.05)`,
        borderWidth: 2,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 5,
        borderDash: [5, 5],
      });
    });
  }

  const chartData = {
    labels: allMonths,
    datasets,
  };

  const chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    plugins: {
      legend: {
        display: true,
        position: 'top' as const,
        labels: {
          usePointStyle: true,
          padding: 15,
          font: {
            size: 12,
          },
        },
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.dataset.label || '';
            const value = context.parsed.y;
            if (value !== null) {
              return `${label}: ${value.toLocaleString()} units`;
            }
            return label;
          },
        },
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          maxRotation: 45,
          minRotation: 45,
          font: {
            size: 10,
          },
          autoSkip: false,
          maxTicksLimit: 25,
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.05)',
        },
        ticks: {
          callback: (value) => {
            return (value as number).toLocaleString();
          },
        },
      },
    },
  };

  const { summary } = data;
  const capacityGapPercentage = summary.forecast_demand_avg_monthly_units > 0
    ? Math.round((summary.capacity_gap_avg_monthly_units / summary.forecast_demand_avg_monthly_units) * 100)
    : 0;

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Actual Sales vs Forecast Timeline
            <TooltipProvider>
              <UITooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-gray-400 cursor-help" />
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="text-sm">
                    Shows past 12+ months of actual sales (solid blue line) including all order statuses (backorders, delivered, invoiced) 
                    and forecast predictions (dashed lines). Each forecast line represents a prediction made on a specific date. 
                    Darker lines are more recent forecasts. Demand forecast shows expected orders, fulfillment forecast shows production capacity.
                  </p>
                </TooltipContent>
              </UITooltip>
            </TooltipProvider>
          </CardTitle>
          <Button
            variant={showFulfillment ? "default" : "outline"}
            size="sm"
            onClick={() => setShowFulfillment(!showFulfillment)}
          >
            {showFulfillment ? 'Hide' : 'Show'} Fulfillment
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[400px] mb-6">
          <Line data={chartData} options={chartOptions} />
        </div>

        {/* Summary Statistics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t">
          <div>
            <div className="text-sm text-gray-500">Historical Avg</div>
            <div className="text-2xl font-bold">
              {summary.historical_avg_monthly_units.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500">units/month</div>
          </div>

          <div>
            <div className="text-sm text-gray-500">Demand Forecast Avg</div>
            <div className="text-2xl font-bold text-blue-600">
              {summary.forecast_demand_avg_monthly_units.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500">units/month</div>
          </div>

          <div>
            <div className="text-sm text-gray-500">Fulfillment Avg</div>
            <div className="text-2xl font-bold text-green-600">
              {summary.forecast_fulfillment_avg_monthly_units.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500">units/month</div>
          </div>

          <div>
            <div className="text-sm text-gray-500">Capacity Gap</div>
            <div className="text-2xl font-bold text-orange-600">
              {summary.capacity_gap_avg_monthly_units.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500">
              units/month ({capacityGapPercentage}%)
            </div>
          </div>
        </div>

        {/* Trend Analysis */}
        <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-start gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="flex-1">
              <div className="font-medium text-sm text-blue-900">Forecast Insight</div>
              <div className="text-sm text-blue-700 mt-1">
                {summary.capacity_gap_avg_monthly_units > 0 ? (
                  <>
                    Demand exceeds fulfillment capacity by an average of{' '}
                    <strong>{summary.capacity_gap_avg_monthly_units.toLocaleString()} units/month</strong>{' '}
                    ({capacityGapPercentage}%). Consider capacity expansion or demand management strategies.
                  </>
                ) : (
                  <>
                    Fulfillment capacity is sufficient to meet forecasted demand. Monitor closely for changes.
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
