"use client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Line, LineChart, CartesianGrid, XAxis, YAxis, Area, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltip } from '@/components/ui/chart';
import { TrendingUp, Info, AlertCircle } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import ChartSkeleton from './chart-skeleton';

interface MonthData {
  month_number: number;
  month_label: string;
  year: number;
  total_units: number;
  total_revenue: number;
  unique_skus: number;
  growth_pct: number | null;
  trend_status: string;
}

interface HistoricalSalesData {
  months: MonthData[];
  summary: {
    total_months: number;
    total_units: number;
    total_revenue: number;
    avg_monthly_units: number;
    avg_monthly_revenue: number;
    latest_month: string;
    latest_units: number;
    latest_revenue: number;
  };
  generatedAt: string;
}

interface HistoricalSalesChartProps {
  className?: string;
  brand?: string;
  category?: string;
}

export default function HistoricalSalesChart({ className, brand = 'All', category = 'All' }: HistoricalSalesChartProps) {
  // MUST call all hooks before any early returns - Rules of Hooks
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [metric, setMetric] = useState<'qty' | 'revenue'>('qty'); // NEW: Toggle between Qty and Revenue
  
  const { data, isLoading, error } = useQuery<{ success: boolean; data: HistoricalSalesData }>({
    queryKey: ['historical-sales', brand, category],
    queryFn: async () => {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const params = new URLSearchParams({
        brand,
        category,
      });
      const response = await fetch(`${API_BASE}/dashboard/historical-sales?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch historical sales data');
      }
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  if (isLoading) {
    return (
      <ChartSkeleton
        title="Historical Sales Performance"
        description="Loading sales data..."
        showStats={true}
      />
    );
  }

  if (error || !data?.success || !data?.data) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Historical Sales Performance</CardTitle>
          <CardDescription>Unable to load sales data</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>
              {error instanceof Error ? error.message : 'Failed to load historical sales data'}
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const salesData = data.data;
  const { months, summary } = salesData;

  // Handle empty data gracefully
  if (!months || months.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Historical Sales Performance</CardTitle>
          <CardDescription>No sales data available for selected filters</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertDescription>
              No historical sales data found for the selected brand and category combination. 
              Try adjusting your filters or selecting a different combination.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // Get available years from data
  const availableYears = Array.from(
    new Set(months.map(m => m.year))
  ).sort((a, b) => b - a); // Sort descending (newest first)
  
  // Update selected year if we haven't set it yet and data is available
  // This ensures we default to the most recent year from the API data
  if (availableYears.length > 0 && !availableYears.includes(selectedYear)) {
    setSelectedYear(availableYears[0]);
  }
  
  // Filter data by selected year
  const filteredMonths = months.filter(m => m.year === selectedYear);
  
  // Format data for chart - use selected metric (qty or revenue)
  const historicalData = filteredMonths.map(m => ({
    month: m.month_label,
    monthShort: m.month_label.substring(0, 3), // Abbreviated month (Jan, Feb, etc.)
    Actual: metric === 'qty' ? m.total_units : m.total_revenue,
    ActualUnits: m.total_units,
    ActualRevenue: m.total_revenue,
    year: m.year,
    unique_skus: m.unique_skus,
    growth_pct: m.growth_pct,
    trend_status: m.trend_status
  }));

  // Calculate stats for selected year based on metric
  const avgSales = historicalData.length > 0 
    ? historicalData.reduce((sum, item) => sum + (item.Actual || 0), 0) / historicalData.length
    : 0;
  
  const maxSales = historicalData.length > 0
    ? Math.max(...historicalData.map(item => item.Actual || 0))
    : 0;
    
  const minSales = historicalData.length > 0
    ? Math.min(...historicalData.map(item => item.Actual || 0))
    : 0;
  
  // Format value based on metric with smart scaling
  const formatValue = (value: number) => {
    if (metric === 'revenue') {
      // Use thousands (K) for values < $100K, millions (M) for larger values
      if (value < 100000) {
        return `$${(value / 1000).toFixed(1)}K`;
      }
      return `$${(value / 1000000).toFixed(2)}M`;
    }
    return `${value.toLocaleString()} units`;
  };

  const chartConfig = {
    Actual: { 
      label: metric === 'qty' ? "Units Sold" : "Sales Amount", 
      color: "hsl(142, 76%, 36%)",  // Green
    },
  };

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-start justify-between mb-3">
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
                          Shows actual sales units from {availableYears[availableYears.length - 1]} to {availableYears[0]}. Total of {summary.total_months} months of historical data.
                        </p>
                      </div>
                      
                      <div className="pt-2 border-t border-gray-300">
                        <p className="font-semibold text-gray-900 mb-1">Date Field Used:</p>
                        <p className="text-gray-700">
                          <span className="font-mono bg-blue-100 px-1 rounded text-blue-900">REQUESTEDRECEIPTDATE</span> - when goods were delivered
                        </p>
                        <p className="text-gray-700 text-[10px] mt-1 italic">
                          Shows invoiced sales by receipt date (when invoice was generated).
                        </p>
                      </div>
                      
                      <div className="pt-2 border-t border-gray-300">
                        <p className="font-semibold text-gray-900 mb-1">Calculation Method:</p>
                        <p className="text-gray-700">
                          Based on <span className="font-mono bg-gray-100 px-1 rounded">SALESSTATUS = 3</span> - invoiced orders only.
                        </p>
                        <p className="text-gray-700 mt-1">
                          <span className="font-semibold">Includes:</span> Backorders (Status 1), Delivered (Status 2), and Invoiced (Status 3).
                        </p>
                        <p className="text-gray-700 mt-1">
                          <span className="font-semibold">Excludes:</span> Only cancelled orders (Status 4).
                        </p>
                        <p className="text-[10px] text-blue-700 mt-2 bg-blue-50 p-2 rounded italic">
                          💡 <span className="font-semibold">Note:</span> This shows all order activity (operational view). 
                          Chart includes all statuses 1, 2, 3 for comprehensive sales tracking across 3 years (2023-2025).
                        </p>
                      </div>
                      
                      <div className="pt-2 border-t border-gray-300">
                        <p className="font-semibold text-gray-900 mb-1">All-Time Summary:</p>
                        <p className="text-gray-700 font-mono text-[10px]">
                          Total: {summary.total_units.toLocaleString()} units<br/>
                          Avg Monthly: {summary.avg_monthly_units.toLocaleString()} units
                        </p>
                      </div>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            <CardDescription className="mt-1">
              3 years of sales data (2023-2025) • {historicalData.length} months • All order statuses (1, 2, 3)
            </CardDescription>
          </div>
        </div>
        
        {/* Year Selector + Qty/Sales Amount Toggle - Moved below title */}
        <div className="flex gap-2 justify-end">
          {/* Qty/Sales Amount Toggle */}
          <div className="flex gap-1 bg-muted p-1 rounded-md">
            <Button 
              variant={metric === 'qty' ? 'default' : 'ghost'} 
              size="sm"
              className="h-7 px-3 text-xs"
              onClick={() => setMetric('qty')}
            >
              Qty
            </Button>
            <Button 
              variant={metric === 'revenue' ? 'default' : 'ghost'} 
              size="sm"
              className="h-7 px-3 text-xs"
              onClick={() => setMetric('revenue')}
            >
              Sales Amount
            </Button>
          </div>
          
          {/* Year Selector */}
          {availableYears.length > 1 && (
            <div className="flex gap-1 bg-muted p-1 rounded-md">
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
          )}
        </div>
      </CardHeader>
      <CardContent>
        {historicalData.length > 0 ? (
          <div className="space-y-4">
            <ChartContainer config={chartConfig} className="h-[280px] w-full">
              <LineChart data={historicalData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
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
                        <div className="space-y-1 text-xs">
                          <div className="flex items-center gap-2">
                            <div className="h-3 w-3 rounded-full bg-green-600" />
                            <span className="text-muted-foreground">{metric === 'qty' ? 'Units:' : 'Sales Amount:'}</span>
                            <span className="font-bold text-green-600">
                              {metric === 'qty' 
                                ? data.ActualUnits?.toLocaleString() || '0'
                                : `$${(data.ActualRevenue / 1000000).toFixed(2)}M`
                              }
                            </span>
                          </div>
                          {data.unique_skus && (
                            <div className="flex justify-between gap-4 ml-5">
                              <span className="text-muted-foreground">Unique SKUs:</span>
                              <span className="font-semibold">{data.unique_skus.toLocaleString()}</span>
                            </div>
                          )}
                          {data.growth_pct !== null && data.growth_pct !== undefined && (
                            <div className="flex justify-between gap-4 ml-5">
                              <span className="text-muted-foreground">Growth:</span>
                              <span className={`font-semibold ${data.growth_pct >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {data.growth_pct >= 0 ? '+' : ''}{data.growth_pct.toFixed(1)}%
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
                  dataKey="Actual"
                  stroke="none"
                  fill="url(#salesGradient)"
                />
                
                {/* Actual Sales Line */}
                <Line 
                  dataKey="Actual" 
                  type="monotone" 
                  stroke="var(--color-Actual)" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: "var(--color-Actual)", strokeWidth: 2, stroke: "#fff" }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ChartContainer>
            
            {/* Summary Statistics */}
            <div className="grid grid-cols-3 gap-4 border-t pt-4">
              <div>
                <p className="text-xs text-muted-foreground">Avg Monthly ({selectedYear})</p>
                <p className="text-lg font-semibold text-green-600">{formatValue(avgSales)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Peak Month</p>
                <p className="text-lg font-semibold">{formatValue(maxSales)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Lowest Month</p>
                <p className="text-lg font-semibold">{formatValue(minSales)}</p>
              </div>
            </div>

            {/* Order Status Breakdown - What's NOT in the chart */}
            <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-lg">
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle className="h-4 w-4 text-gray-600" />
                <p className="text-xs font-semibold text-gray-700">
                  All-Time Total: {summary.total_units.toLocaleString()} units
                </p>
              </div>
              
              {/* Status breakdown cards - ALL INCLUDED NOW */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {/* Backorder (Status 1) - INCLUDED */}
                <div className="bg-white p-3 rounded border border-orange-200">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="h-2 w-2 rounded-full bg-orange-500" />
                    <span className="font-semibold text-gray-900">Backorder</span>
                  </div>
                  <p className="text-lg font-bold text-orange-600">
                    ✓ Included
                  </p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    Status 1: Pending fulfillment
                  </p>
                </div>

                {/* Delivered (Status 2) - INCLUDED */}
                <div className="bg-white p-3 rounded border border-blue-200">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                    <span className="font-semibold text-gray-900">Delivered</span>
                  </div>
                  <p className="text-lg font-bold text-blue-600">
                    ✓ Included
                  </p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    Status 2: Shipped to customer
                  </p>
                </div>

                {/* Invoiced (Status 3) - INCLUDED */}
                <div className="bg-white p-3 rounded border border-purple-200">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="h-2 w-2 rounded-full bg-purple-600" />
                    <span className="font-semibold text-gray-900">Invoiced</span>
                  </div>
                  <p className="text-lg font-bold text-purple-600">
                    ✓ Included
                  </p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    Status 3: Payment processed
                  </p>
                </div>

                {/* Cancelled (Status 4) - EXCLUDED */}
                <div className="bg-white p-3 rounded border border-red-200 opacity-50">
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="h-2 w-2 rounded-full bg-red-500" />
                    <span className="font-semibold text-gray-900">Cancelled</span>
                  </div>
                  <p className="text-lg font-bold text-red-600">
                    ✗ Excluded
                  </p>
                  <p className="text-[10px] text-gray-600 mt-1">
                    Status 4: Order cancelled
                  </p>
                </div>
              </div>

              <p className="text-[10px] text-gray-500 mt-3 text-center">
                Chart includes backorders, delivered, and invoiced orders (status 1, 2, 3). Cancelled orders (status 4) are excluded.
              </p>
            </div>

            {/* Year-over-Year Comparison - NEW SECTION */}
            {availableYears.length > 1 && (
              <div className="mt-4 p-4 bg-gradient-to-br from-blue-50 to-purple-50 border border-blue-200 rounded-lg">
                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-600" />
                  Year-over-Year Comparison
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  {/* Sales Growth */}
                  <div className="bg-white p-3 rounded-lg border border-blue-100 shadow-sm">
                    <p className="text-xs text-muted-foreground mb-1">Sales Growth</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {(() => {
                        const currentYearTotal = historicalData.reduce((sum, m) => sum + (m.Actual || 0), 0);
                        const priorYearMonths = months.filter(m => m.year === availableYears[1]);
                        const priorYearTotal = priorYearMonths.reduce((sum, m) => sum + (metric === 'qty' ? m.total_units : m.total_revenue), 0);
                        const growth = priorYearTotal > 0 ? ((currentYearTotal - priorYearTotal) / priorYearTotal * 100) : 0;
                        return `${growth >= 0 ? '+' : ''}${growth.toFixed(1)}%`;
                      })()}
                    </p>
                    <p className="text-[10px] text-gray-600 mt-1">
                      {selectedYear} vs {availableYears[1]}
                    </p>
                  </div>

                  {/* Unique SKUs Trend */}
                  <div className="bg-white p-3 rounded-lg border border-purple-100 shadow-sm">
                    <p className="text-xs text-muted-foreground mb-1">SKU Portfolio</p>
                    <p className="text-2xl font-bold text-purple-600">
                      {Math.round(historicalData.reduce((sum, m) => sum + (m.unique_skus || 0), 0) / historicalData.length)}
                    </p>
                    <p className="text-[10px] text-gray-600 mt-1">
                      Avg unique SKUs/month
                    </p>
                  </div>

                  {/* Best Quarter */}
                  <div className="bg-white p-3 rounded-lg border border-green-100 shadow-sm">
                    <p className="text-xs text-muted-foreground mb-1">Best Quarter</p>
                    <p className="text-lg font-bold text-green-600">
                      {(() => {
                        const quarters = [
                          { name: 'Q1', months: historicalData.slice(0, 3) },
                          { name: 'Q2', months: historicalData.slice(3, 6) },
                          { name: 'Q3', months: historicalData.slice(6, 9) },
                          { name: 'Q4', months: historicalData.slice(9, 12) }
                        ];
                        const bestQ = quarters.reduce((best, q) => {
                          const total = q.months.reduce((sum, m) => sum + (m.Actual || 0), 0);
                          return total > best.total ? { name: q.name, total } : best;
                        }, { name: 'Q1', total: 0 });
                        return bestQ.name;
                      })()}
                    </p>
                    <p className="text-[10px] text-gray-600 mt-1">
                      {formatValue((() => {
                        const quarters = [
                          historicalData.slice(0, 3),
                          historicalData.slice(3, 6),
                          historicalData.slice(6, 9),
                          historicalData.slice(9, 12)
                        ];
                        return Math.max(...quarters.map(q => q.reduce((sum, m) => sum + (m.Actual || 0), 0)));
                      })())}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="h-[280px] w-full flex items-center justify-center border border-dashed rounded-lg bg-muted/20">
            <p className="text-sm text-muted-foreground">No sales data available for {selectedYear}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
