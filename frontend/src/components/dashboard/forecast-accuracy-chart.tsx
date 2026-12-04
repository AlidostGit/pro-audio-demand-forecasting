"use client";

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tooltip as ShadcnTooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { XAxis, YAxis, CartesianGrid, Legend, Tooltip as RechartsTooltip, ResponsiveContainer, ComposedChart, Area, Line } from 'recharts';
import { Activity } from 'lucide-react';
import { useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

interface ForecastAccuracyChartProps {
  className?: string;
  brand?: string;
  category?: string;
}

export default function ForecastAccuracyChart({ className, brand, category }: ForecastAccuracyChartProps) {
  const [metric, setMetric] = useState<'units' | 'revenue'>('units');

  // Fetch forecast vs actual data
  const { data, isLoading, error } = useQuery({
    queryKey: ['forecast-vs-actual', metric, brand, category],
    queryFn: async () => {
      const params = new URLSearchParams({ mode: 'backtest', metric });
      if (brand && brand !== 'All') params.append('brand', brand);
      if (category && category !== 'All') params.append('category', category);
      
      console.log('[FAC] Fetching:', `${API_BASE}/dashboard/forecast-vs-actual?${params}`);
      const response = await fetch(`${API_BASE}/dashboard/forecast-vs-actual?${params}`);
      if (!response.ok) {
        const errorText = await response.text();
        console.error('[FAC] API Error:', response.status, errorText);
        throw new Error('Failed to fetch data');
      }
      const result = await response.json();
      console.log('[FAC] API Response:', result);
      return result;
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
  });

  console.log('[FAC] Component state:', { metric, brand, category, isLoading, hasData: !!data, error });

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader><CardTitle>Forecast Accuracy & Backtesting</CardTitle></CardHeader>
        <CardContent><div className="h-96 flex items-center justify-center">Loading...</div></CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={className}>
        <CardHeader><CardTitle>Forecast Accuracy & Backtesting</CardTitle></CardHeader>
        <CardContent>
          <div className="h-96 flex items-center justify-center text-red-500">
            Error loading data: {error instanceof Error ? error.message : 'Unknown error'}
          </div>
        </CardContent>
      </Card>
    );
  }

  const comparisonData = data?.data;
  const months = comparisonData?.months || [];

  // Transform data for chart
  const chartData = months.map((m: any) => ({
    period: m.period,
    actual: metric === 'units' ? Number(m.actual_units) : Number(m.actual_revenue),
    forecast: metric === 'units' ? Number(m.forecast_baseline) : Number(m.forecast_revenue)
  }));

  console.log('[FAC] Chart data:', chartData);

  const formatYAxis = (value: number) => {
    if (metric === 'revenue') return `$${(value / 1000000).toFixed(1)}M`;
    return `${(value / 1000).toFixed(0)}K`;
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Forecast Accuracy & Backtesting
            </CardTitle>
            <CardDescription>Compare actual sales vs forecast baseline (last 12 months)</CardDescription>
          </div>
        </div>

        <div className="flex gap-4 mt-4">
          <div className="flex gap-1 bg-muted p-1 rounded-md">
            <Button variant={metric === 'units' ? 'default' : 'ghost'} size="sm" onClick={() => setMetric('units')}>Units</Button>
            <Button variant={metric === 'revenue' ? 'default' : 'ghost'} size="sm" onClick={() => setMetric('revenue')}>Sales Amount</Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {chartData.length === 0 ? (
          <div className="h-[400px] flex items-center justify-center">No data available</div>
        ) : (
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="period" 
                angle={-45} 
                textAnchor="end" 
                height={80}
                tick={{ fontSize: 11 }}
              />
              <YAxis 
                tickFormatter={formatYAxis}
                tick={{ fontSize: 11 }}
              />
              <RechartsTooltip />
              <Legend wrapperStyle={{ paddingTop: '10px' }} />
              
              {/* Actual Sales - Solid green line with fill */}
              <Area
                type="monotone"
                dataKey="actual"
                fill="#22c55e"
                fillOpacity={0.1}
                stroke="#22c55e"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#22c55e' }}
                name="Actual Sales"
              />
              
              {/* Forecast Baseline - Dashed purple line */}
              <Line
                type="monotone"
                dataKey="forecast"
                stroke="#a855f7"
                strokeWidth={2.5}
                strokeDasharray="5 5"
                dot={{ r: 4, fill: '#a855f7' }}
                name="Forecast Baseline"
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          {comparisonData?.summary && (
            <>
              <div className="bg-muted/50 p-4 rounded-lg">
                <TooltipProvider>
                  <ShadcnTooltip>
                    <TooltipTrigger asChild>
                      <div className="cursor-help">
                        <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                          Volume Accuracy
                          <Activity className="h-3 w-3" />
                        </p>
                        <p className="text-2xl font-bold text-green-600">{comparisonData.summary.avg_accuracy?.toFixed(1)}%</p>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p className="font-semibold mb-1">Total Forecasted vs Actual Volume</p>
                      <p className="text-xs">Measures operational accuracy for production planning. Actual sales as percentage of total forecast. Errors between SKUs cancel out in aggregate. Good for inventory planning.</p>
                    </TooltipContent>
                  </ShadcnTooltip>
                </TooltipProvider>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Best Month</p>
                <p className="text-sm font-semibold">{comparisonData.summary.best_month}</p>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Worst Month</p>
                <p className="text-sm font-semibold">{comparisonData.summary.worst_month}</p>
              </div>
              <div className="bg-muted/50 p-4 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Baseline Forecast</p>
                <p className="text-lg font-bold">
                  {metric === 'revenue' 
                    ? `$${(comparisonData.summary.forecast_baseline / 1000000).toFixed(2)}M`
                    : `${(comparisonData.summary.forecast_baseline / 1000).toFixed(1)}K`
                  }
                </p>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
