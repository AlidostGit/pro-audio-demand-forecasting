/**
 * Historical Sales Performance Chart - Enhanced Demand Forecast Engine V8.5.8
 * Displays last 12 months of actual sales with optimized direct table query
 * OPTIMIZED: Direct table access (no views) for better performance
 */
"use client"
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Line, LineChart, CartesianGrid, XAxis, YAxis, Area } from 'recharts';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { TrendingUp, RefreshCw, AlertCircle, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { apiService } from '@/lib/api';
import ChartSkeleton from './chart-skeleton';

interface HistoricalSalesData {
  year: number;
  month: number;
  monthName: string;
  monthStartDate: string;
  totalQuantity: number;
  totalRevenue: number;
  uniqueSKUs: number;
  uniqueCustomers: number;
  growthPercent: number | null;
}

interface HistoricalSalesChartProps {
  refreshKey?: number;
}

export default function HistoricalSalesChart({ refreshKey }: HistoricalSalesChartProps) {
  const [data, setData] = useState<HistoricalSalesData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  // Year filter state - "ALL" shows rolling 12 months
  const [selectedYear, setSelectedYear] = useState<number | 'ALL'>('ALL');

  useEffect(() => {
    fetchHistoricalSales();
  }, [refreshKey]);

  const fetchHistoricalSales = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const salesData = await apiService.getHistoricalSales();
      
      if (salesData && salesData.length > 0) {
        setData(salesData);
        
        // Default to ALL (rolling 12 months)
        setSelectedYear('ALL');
      } else {
        setData([]);
        setError('No historical sales data available');
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch historical sales data';
      console.error('Historical Sales fetch error:', err);
      setError(errorMessage);
      toast({
        title: "Error Loading Historical Sales",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Get available years from data
  const availableYears = Array.from(
    new Set(data.map(item => item.year))
  ).sort((a, b) => b - a); // Sort descending (newest first)

  // Filter data by selected year (or show all for rolling 12 months)
  const filteredData = selectedYear === 'ALL'
    ? data.sort((a, b) => {
        // Sort by year then month
        if (a.year !== b.year) return a.year - b.year;
        return a.month - b.month;
      })
    : data
        .filter(item => item.year === selectedYear)
        .sort((a, b) => a.month - b.month); // Sort Jan to Dec

  // Calculate stats for selected year
  const avgSales = filteredData.length > 0 
    ? filteredData.reduce((sum, item) => sum + item.totalQuantity, 0) / filteredData.length
    : 0;
  
  const maxSales = filteredData.length > 0
    ? Math.max(...filteredData.map(item => item.totalQuantity))
    : 0;
    
  const minSales = filteredData.length > 0
    ? Math.min(...filteredData.map(item => item.totalQuantity))
    : 0;

  const peakMonth = filteredData.find(item => item.totalQuantity === maxSales);
  const lowestMonth = filteredData.find(item => item.totalQuantity === minSales);

  // Format data for chart
  const chartData = filteredData.map(item => ({
    month: `${item.monthName.substring(0, 3)} ${item.year}`, // "Jan 2025"
    monthShort: item.monthName.substring(0, 3), // "Jan" for x-axis
    sales: item.totalQuantity,
    revenue: item.totalRevenue,
    skus: item.uniqueSKUs,
    customers: item.uniqueCustomers,
    growth: item.growthPercent,
  }));

  const chartConfig = {
    sales: { 
      label: "Sales Volume", 
      color: "hsl(142, 76%, 36%)",  // Green
    },
  };

  // Loading state
  if (loading) {
    return (
      <ChartSkeleton
        title="Historical Sales Performance"
        description="Loading sales data..."
        showStats={true}
      />
    );
  }

  // Error state
  if (error && data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" />
              <CardTitle>Historical Sales Performance</CardTitle>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={fetchHistoricalSales}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
          <CardDescription className="text-destructive">{error}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // No data state
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Historical Sales Performance</CardTitle>
          </div>
          <CardDescription>No sales data available</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[280px] w-full flex items-center justify-center border border-dashed rounded-lg bg-muted/20">
            <p className="text-sm text-muted-foreground">No historical sales data to display</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-600" />
              <CardTitle>Historical Sales Performance</CardTitle>
              
              {/* Info Tooltip */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button className="text-muted-foreground hover:text-foreground transition-colors">
                      <Info className="h-4 w-4" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="max-w-md bg-white text-gray-900 border-gray-200">
                    <div className="text-xs space-y-2">
                      <div>
                        <p className="font-semibold text-sm mb-1 text-gray-900">Historical Sales Data</p>
                        <p className="text-gray-700">
                          Shows actual sales units for the available historical period.
                        </p>
                      </div>
                      
                      <div className="pt-2 border-t border-gray-300">
                        <p className="font-semibold text-gray-900 mb-1">Included Order Statuses:</p>
                        <p className="text-gray-700">
                          <span className="font-mono bg-gray-100 px-1 rounded">SALESSTATUS IN (1, 2, 3)</span>
                        </p>
                        <ul className="text-gray-700 mt-1 text-xs list-disc list-inside space-y-0.5">
                          <li><strong>Status 1:</strong> Backorder (pending fulfillment)</li>
                          <li><strong>Status 2:</strong> Delivered (shipped to customer)</li>
                          <li><strong>Status 3:</strong> Invoiced (payment processed)</li>
                        </ul>
                        <p className="text-gray-700 mt-2">
                          <span className="font-semibold">Excludes:</span> None (0) and Cancelled orders (4).
                        </p>
                      </div>
                      
                      <div className="pt-2 border-t border-gray-300">
                        <p className="font-semibold text-gray-900 mb-1">Data Source:</p>
                        <p className="text-gray-700 font-mono text-[10px]">
                          MT_DemandForeCastCorrected table
                        </p>
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <CardDescription className="mt-1">
              {selectedYear === 'ALL' 
                ? `3 years of sales data (2023-2025) • ${filteredData.length} months • All order statuses (1, 2, 3)`
                : `Year ${selectedYear} • ${filteredData.length} months shown`
              }
            </CardDescription>
          </div>
          {/* Year Selector */}
          <div className="flex gap-1 bg-muted p-1 rounded-md">
            <Button 
              variant={selectedYear === 'ALL' ? 'default' : 'ghost'} 
              size="sm"
              className="h-7 px-3 text-xs font-semibold"
              onClick={() => setSelectedYear('ALL')}
            >
              12M
            </Button>
            {availableYears.map(year => (
              <Button 
                key={year}
                variant={selectedYear === year ? 'default' : 'ghost'} 
                size="sm"
                className="h-7 px-3 text-xs"
                onClick={() => setSelectedYear(year)}
              >
                {year}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredData.length > 0 ? (
          <div className="space-y-4">
            <ChartContainer config={chartConfig} className="h-[280px] w-full">
              <LineChart data={chartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis 
                  dataKey="monthShort" 
                  tickLine={false} 
                  axisLine={false} 
                  tickMargin={8} 
                  fontSize={11}
                  angle={-15}
                  textAnchor="end"
                  height={50}
                  interval={0}
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  tickMargin={8} 
                  fontSize={12}
                  tickFormatter={(value) => value > 0 ? `${(value / 1000).toFixed(0)}k` : '0'}
                />
                
                <ChartTooltip 
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const data = payload[0].payload;
                    return (
                      <div className="rounded-lg border bg-background p-3 shadow-md">
                        <div className="font-semibold text-sm mb-2">
                          {data.month}
                        </div>
                        <div className="space-y-1 text-sm">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full bg-green-600" />
                            <span className="text-muted-foreground">Sales:</span>
                            <span className="font-bold text-green-600">{data.sales?.toLocaleString() || '0'}</span>
                          </div>
                          <div className="flex items-center gap-2 pl-5">
                            <span className="text-muted-foreground text-xs">Revenue:</span>
                            <span className="font-semibold text-xs">${(data.revenue / 1000000).toFixed(1)}M</span>
                          </div>
                          <div className="flex items-center gap-2 pl-5">
                            <span className="text-muted-foreground text-xs">SKUs:</span>
                            <span className="font-semibold text-xs">{data.skus?.toLocaleString()}</span>
                          </div>
                          {data.growth !== null && data.growth !== undefined && (
                            <div className="flex items-center gap-2 pl-5">
                              <span className="text-muted-foreground text-xs">MoM Growth:</span>
                              <span className={`font-semibold text-xs ${data.growth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {data.growth >= 0 ? '+' : ''}{data.growth.toFixed(1)}%
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  }}
                />
                
                {/* Area fill under the line */}
                <Area 
                  dataKey="sales"
                  stroke="none"
                  fill="url(#salesGradient)"
                />
                
                {/* Actual Sales Line */}
                <Line 
                  dataKey="sales" 
                  type="monotone" 
                  stroke="var(--color-sales)" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: "var(--color-sales)", strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ChartContainer>
            
            {/* Summary Statistics */}
            <div className="grid grid-cols-3 gap-4 border-t pt-4">
              <div>
                <p className="text-xs text-muted-foreground">Avg Monthly (2025)</p>
                <p className="text-lg font-semibold text-green-600">
                  {avgSales.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} units
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Peak Month</p>
                <p className="text-lg font-semibold">{maxSales.toLocaleString()} units</p>
                {peakMonth && (
                  <p className="text-xs text-muted-foreground">{peakMonth.monthName}</p>
                )}
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Lowest Month</p>
                <p className="text-lg font-semibold">{minSales.toLocaleString()} units</p>
                {lowestMonth && (
                  <p className="text-xs text-muted-foreground">{lowestMonth.monthName}</p>
                )}
              </div>
            </div>

            {/* Order Status Breakdown - What's IN the chart */}
            <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle className="h-4 w-4 text-gray-600" />
                <p className="text-xs font-semibold text-gray-700">
                  All-Time Total (2023-2025): {data.reduce((sum, item) => sum + item.totalQuantity, 0).toLocaleString()} units
                </p>
              </div>
              
              <div className="grid grid-cols-4 gap-3 text-xs">
                {/* Status 1: Backorder */}
                <div className="bg-white p-3 rounded border border-orange-200">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="h-2 w-2 rounded-full bg-orange-500" />
                    <span className="font-semibold text-gray-900">Backorder</span>
                  </div>
                  <p className="text-lg font-bold text-orange-500">✓</p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    Status 1: Included
                  </p>
                </div>

                {/* Status 2: Delivered */}
                <div className="bg-white p-3 rounded border border-green-200">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="h-2 w-2 rounded-full bg-green-600" />
                    <span className="font-semibold text-gray-900">Delivered</span>
                  </div>
                  <p className="text-lg font-bold text-green-600">✓</p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    Status 2: Included
                  </p>
                </div>

                {/* Status 3: Invoiced */}
                <div className="bg-white p-3 rounded border border-purple-200">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="h-2 w-2 rounded-full bg-purple-600" />
                    <span className="font-semibold text-gray-900">Invoiced</span>
                  </div>
                  <p className="text-lg font-bold text-purple-600">✓</p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    Status 3: Included
                  </p>
                </div>

                {/* Status 4: Cancelled (excluded) */}
                <div className="bg-white p-3 rounded border border-red-200">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="h-2 w-2 rounded-full bg-red-500" />
                    <span className="font-semibold text-gray-900">Cancelled</span>
                  </div>
                  <p className="text-lg font-bold text-red-500">✗</p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    Status 4: Excluded
                  </p>
                </div>
              </div>

              <p className="text-[10px] text-gray-500 mt-3 text-center">
                Chart includes backorders, delivered, and invoiced orders (status 1, 2, 3). Excludes only cancelled orders (4). Use year buttons above to filter by specific year or view all 36 months.
              </p>
            </div>
          </div>
        ) : (
          <div className="h-[280px] w-full flex items-center justify-center border border-dashed rounded-lg bg-muted/20">
            <p className="text-sm text-muted-foreground">No data available for {selectedYear}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
