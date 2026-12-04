'use client';

import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Area,
  AreaChart,
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { LineChart as LineChartIcon, Loader2, AlertCircle, TrendingUp, Calendar, Target, Zap, BarChart3 } from 'lucide-react';
import { apiFetch } from '@/lib/apiBase';

const chartConfig = {
  actualSales: { label: "Historical Sales", color: "#2563eb" },
  forecastSales: { label: "Enhanced Demand Forecast Engine V8.5.8 Forecast", color: "#dc2626" },
  enhancedArea: { label: "Enhanced Forecast Zone", color: "#f59e0b" },
};

interface ForecastVsActualData {
  comparisonData: Array<{
    monthKey: string;
    monthName: string;
    year: number;
    month: number;
    actualSales: number;
    actualRevenue: number;
    forecastSales: number;
    type: 'historical' | 'forecast';
  }>;
  summary: {
    totalHistoricalSales: number;
    totalForecastSales: number;
    historicalMonths: number;
    forecastMonths: number;
    avgHistoricalMonthlySales: number;
    avgForecastMonthlySales: number;
  };
}

interface ForecastVsActualChartProps {
  refreshKey?: number;
}

const formatNumber = (num: number) => {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return num.toLocaleString();
};

export default function ForecastVsActualChart({ refreshKey }: ForecastVsActualChartProps) {
  const [data, setData] = useState<ForecastVsActualData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchForecastVsActualData();
  }, [refreshKey]);

  const fetchForecastVsActualData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiFetch('/dashboard/forecast-vs-actual');
      
      if (!response.ok) {
        throw new Error(`Failed to fetch forecast vs actual data: ${response.status}`);
      }
      
      const result = await response.json();
      
      if (result.success && result.data) {
        setData(result.data);
      } else {
        throw new Error(result.error || 'Failed to fetch forecast vs actual data');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch forecast vs actual data';
      setError(errorMessage);
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  const getChartData = () => {
    if (!data?.comparisonData) return [];
    
    return data.comparisonData.map((item) => ({
      month: `${item.monthName.substring(0, 3)} ${item.year}`,
      monthKey: item.monthKey,
      actualSales: item.actualSales,
      forecastSales: item.forecastSales,
      type: item.type
    }));
  };

  const calculateGrowthTrend = () => {
    if (!data?.summary) return { growth: 0, isPositive: true };
    
    const { avgHistoricalMonthlySales, avgForecastMonthlySales } = data.summary;
    
    if (avgHistoricalMonthlySales === 0) return { growth: 0, isPositive: true };
    
    const growth = ((avgForecastMonthlySales - avgHistoricalMonthlySales) / avgHistoricalMonthlySales) * 100;
    
    return {
      growth: Math.abs(growth),
      isPositive: growth >= 0
    };
  };

  if (loading) {
    return (
      <Card className="lg:col-span-2 bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-950/50 dark:to-blue-950/50 border-l-4 border-l-blue-600">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-blue-600" />
              Forecast vs Actual Sales
            </div>
            <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200">
              <Zap className="h-3 w-3 mr-1" />
              Enhanced Demand Forecast Engine V8.5.8
            </Badge>
          </CardTitle>
          <CardDescription>
            Historical sales compared with Enhanced Demand Forecast Engine V8.5.8 predictions
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[400px]">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <span className="text-muted-foreground font-medium">Loading Enhanced Demand Forecast Engine V8.5.8 forecast comparison...</span>
            <span className="text-xs text-blue-600">Analyzing historical data and predictions</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card className="lg:col-span-2 bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-950/50 dark:to-blue-950/50 border-l-4 border-l-blue-600">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-blue-600" />
              Forecast vs Actual Sales
            </div>
            <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200">
              <Zap className="h-3 w-3 mr-1" />
              Enhanced Demand Forecast Engine V8.5.8
            </Badge>
          </CardTitle>
          <CardDescription>
            Historical sales compared with Enhanced Demand Forecast Engine V8.5.8 predictions
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[400px]">
          <div className="flex flex-col items-center gap-3 text-center">
            <AlertCircle className="h-8 w-8 text-amber-500" />
            <span className="text-destructive font-medium">{error || 'No Enhanced Demand Forecast Engine V8.5.8 forecast comparison data available'}</span>
            <span className="text-xs text-muted-foreground">Please check if the Enhanced Demand Forecast Engine has generated forecasts</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartData = getChartData();
  const trend = calculateGrowthTrend();

  return (
    <Card className="lg:col-span-2 bg-gradient-to-r from-slate-50 to-blue-50 dark:from-slate-950/50 dark:to-blue-950/50 border-l-4 border-l-blue-600">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-blue-600" />
            Forecast vs Actual Sales
          </div>
          <Badge variant="secondary" className="bg-blue-100 text-blue-800 border-blue-200">
            <Zap className="h-3 w-3 mr-1" />
            Enhanced Demand Forecast Engine V8.5.8
          </Badge>
        </CardTitle>
        <CardDescription className="flex items-center justify-between">
          <span>Historical sales compared with Enhanced Demand Forecast Engine V8.5.8 predictions</span>
          <div className="flex items-center gap-2">
            {trend.isPositive ? (
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            ) : (
              <BarChart3 className="h-4 w-4 text-amber-600" />
            )}
            <span className={`text-sm font-medium ${trend.isPositive ? 'text-emerald-600' : 'text-amber-600'}`}>
              {trend.isPositive ? '+' : ''}{trend.growth.toFixed(1)}% projected change
            </span>
          </div>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center bg-white dark:bg-card p-3 rounded-lg shadow-sm border border-blue-100">
            <div className="text-2xl font-bold text-blue-600">{formatNumber(data.summary.totalHistoricalSales)}</div>
            <div className="text-xs text-muted-foreground">Total Historical</div>
            <div className="text-xs text-blue-600 font-medium">Actual Sales Data</div>
          </div>
          <div className="text-center bg-white dark:bg-card p-3 rounded-lg shadow-sm border border-red-100">
            <div className="text-2xl font-bold text-red-600">{formatNumber(data.summary.totalForecastSales)}</div>
            <div className="text-xs text-muted-foreground">Total Forecast</div>
            <div className="text-xs text-red-600 font-medium">Enhanced Engine V8.5.8</div>
          </div>
          <div className="text-center bg-white dark:bg-card p-3 rounded-lg shadow-sm border border-gray-100">
            <div className="text-2xl font-bold text-slate-700">{formatNumber(data.summary.avgHistoricalMonthlySales)}</div>
            <div className="text-xs text-muted-foreground">Avg Monthly (Hist)</div>
            <div className="text-xs text-slate-600 font-medium">Historical Average</div>
          </div>
          <div className="text-center bg-white dark:bg-card p-3 rounded-lg shadow-sm border border-emerald-100">
            <div className="text-2xl font-bold text-emerald-600">{formatNumber(data.summary.avgForecastMonthlySales)}</div>
            <div className="text-xs text-muted-foreground">Avg Monthly (Forecast)</div>
            <div className="text-xs text-emerald-600 font-medium">Predicted Average</div>
          </div>
        </div>

        <ChartContainer config={chartConfig} className="h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
              <defs>
                <linearGradient id="forecastGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#dc2626" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#dc2626" stopOpacity={0.1}/>
                </linearGradient>
                <linearGradient id="historicalGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.6} />
              <XAxis 
                dataKey="month" 
                angle={-45}
                textAnchor="end"
                height={80}
                fontSize={11}
                tick={{ fill: '#64748b' }}
                axisLine={{ stroke: '#cbd5e1' }}
              />
              <YAxis 
                fontSize={11}
                tick={{ fill: '#64748b' }}
                axisLine={{ stroke: '#cbd5e1' }}
                tickFormatter={formatNumber}
              />
              <ChartTooltip 
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-white dark:bg-card p-4 border border-gray-200 rounded-lg shadow-lg">
                        <p className="font-semibold text-gray-900 dark:text-gray-100 mb-2">{label}</p>
                        {payload.map((entry, index) => (
                          <div key={index} className="flex items-center justify-between gap-4 mb-1">
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded-full" 
                                style={{ backgroundColor: entry.color }}
                              />
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                {entry.dataKey === 'actualSales' ? 'Historical Sales' : 'Enhanced Demand Forecast Engine V8.5.8'}
                              </span>
                            </div>
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                              {formatNumber(entry.value as number)}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line 
                type="monotone" 
                dataKey="actualSales" 
                stroke="#2563eb" 
                strokeWidth={4}
                name="Historical Sales"
                connectNulls={false}
                dot={{ fill: '#2563eb', strokeWidth: 2, r: 5, stroke: '#ffffff' }}
                activeDot={{ r: 7, fill: '#2563eb', strokeWidth: 2, stroke: '#ffffff' }}
              />
              <Line 
                type="monotone" 
                dataKey="forecastSales" 
                stroke="#dc2626" 
                strokeWidth={4}
                strokeDasharray="8 4"
                name="Enhanced Demand Forecast Engine V8.5.8"
                connectNulls={false}
                dot={{ fill: '#dc2626', strokeWidth: 2, r: 5, stroke: '#ffffff' }}
                activeDot={{ r: 7, fill: '#dc2626', strokeWidth: 2, stroke: '#ffffff' }}
              />
              <Legend 
                wrapperStyle={{ paddingTop: '20px' }}
                iconType="line"
                formatter={(value) => (
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {value}
                  </span>
                )}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}