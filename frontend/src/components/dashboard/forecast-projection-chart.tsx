'use client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Line, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, Area, ComposedChart } from 'recharts';
import { TrendingUp, Info, Package } from 'lucide-react';
import { Tooltip as UITooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import ChartSkeleton from './chart-skeleton';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface MonthForecast {
  forecast_month: number;
  month_label: string;
  forecast_month_label: string;
  demand_forecast: number;
  fulfillment_forecast: number;
  backlog_projection: number;
  fulfillment_rate_pct: number;
  sku_count: number;
  avg_confidence: number;
  flagship_demand: number;
  flagship_fulfillment: number;
  flagship_sku_count: number;
  core_demand: number;
  core_fulfillment: number;
  core_sku_count: number;
  longtail_demand: number;
  longtail_fulfillment: number;
  longtail_sku_count: number;
}

interface ForecastComparisonData {
  months: MonthForecast[];
  summary: {
    total_sku_count?: number;
    total_demand?: number;
    total_fulfillment?: number;
    total_backlog?: number;
    avg_fulfillment_rate?: number;
    avg_confidence?: number;
  };
  generatedAt?: string;
}

interface ForecastProjectionChartProps {
  className?: string;
  brand?: string;
  category?: string;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;

  const data = payload[0].payload;

  return (
    <div className="bg-white border border-gray-200 shadow-lg rounded-lg p-4">
      <p className="font-semibold text-sm mb-2">{data.forecast_month_label}</p>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between gap-4">
          <span className="text-purple-600">Demand Forecast:</span>
          <span className="font-mono font-semibold">{data.demand_forecast.toLocaleString()}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-green-600">Fulfillment Forecast:</span>
          <span className="font-mono font-semibold">{data.fulfillment_forecast.toLocaleString()}</span>
        </div>
        <div className="flex justify-between gap-4 border-t pt-1 mt-1">
          <span className="text-orange-600">Gap:</span>
          <span className="font-mono font-semibold">{(data.demand_forecast - data.fulfillment_forecast).toLocaleString()}</span>
        </div>
        <div className="flex justify-between gap-4">
          <span className="text-gray-600">Backlog Projection:</span>
          <span className="font-mono font-semibold">{data.backlog_projection.toLocaleString()}</span>
        </div>
        <div className="flex justify-between gap-4 border-t pt-1 mt-1">
          <span>Fulfillment Rate:</span>
          <span className="font-semibold">{data.fulfillment_rate_pct}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>Confidence:</span>
          <span className="font-semibold">{data.avg_confidence.toFixed(1)}%</span>
        </div>
        <div className="flex justify-between gap-4">
          <span>SKUs:</span>
          <span className="font-semibold">{data.sku_count.toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
};

const TierTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload || !payload.length) return null;

  const data = payload[0].payload;

  return (
    <div className="bg-white border border-gray-200 shadow-lg rounded-lg p-4">
      <p className="font-semibold text-sm mb-2">{data.forecast_month_label}</p>
      <div className="space-y-2 text-xs">
        <div>
          <p className="font-medium text-purple-600 mb-1">Flagship Tier</p>
          <div className="flex justify-between gap-4">
            <span>Demand:</span>
            <span className="font-mono">{data.flagship_demand.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>Fulfillment:</span>
            <span className="font-mono">{data.flagship_fulfillment.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>Rate:</span>
            <span className="font-semibold">
              {data.flagship_demand > 0 ? ((data.flagship_fulfillment / data.flagship_demand) * 100).toFixed(1) : '0.0'}%
            </span>
          </div>
        </div>
        
        <div className="border-t pt-2">
          <p className="font-medium text-blue-600 mb-1">Core Tier</p>
          <div className="flex justify-between gap-4">
            <span>Demand:</span>
            <span className="font-mono">{data.core_demand.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>Fulfillment:</span>
            <span className="font-mono">{data.core_fulfillment.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>Rate:</span>
            <span className="font-semibold">
              {data.core_demand > 0 ? ((data.core_fulfillment / data.core_demand) * 100).toFixed(1) : '0.0'}%
            </span>
          </div>
        </div>
        
        <div className="border-t pt-2">
          <p className="font-medium text-green-600 mb-1">LongTail Tier</p>
          <div className="flex justify-between gap-4">
            <span>Demand:</span>
            <span className="font-mono">{data.longtail_demand.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>Fulfillment:</span>
            <span className="font-mono">{data.longtail_fulfillment.toLocaleString()}</span>
          </div>
          <div className="flex justify-between gap-4">
            <span>Rate:</span>
            <span className="font-semibold">
              {data.longtail_demand > 0 ? ((data.longtail_fulfillment / data.longtail_demand) * 100).toFixed(1) : '0.0'}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function ForecastProjectionChart({ className, brand, category }: ForecastProjectionChartProps) {
  const { data, isLoading, error } = useQuery<{ success: boolean; data: ForecastComparisonData }>({
    queryKey: ['forecast-projection', brand, category],
    queryFn: async () => {
      const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      const params = new URLSearchParams();
      if (brand && brand !== 'All') params.append('brand', brand);
      if (category && category !== 'All') params.append('category', category);
      const url = `${API_BASE}/dashboard/forecast-projection${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch forecast data');
      }
      return response.json();
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  if (isLoading) {
    return (
      <ChartSkeleton
        title="12-Month Forecast Projection"
        description="Demand vs Fulfillment Analysis"
        showStats={true}
      />
    );
  }

  if (error || !data?.success || !data?.data) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>12-Month Forecast Projection</CardTitle>
          <CardDescription>Unable to load forecast data</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>
              {error instanceof Error ? error.message : 'Failed to load forecast projection data'}
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const { months = [], summary = {} } = data.data;

  // Calculate capacity gap with null safety
  const capacityGap = (summary.total_demand || 0) - (summary.total_fulfillment || 0);
  const gapPercentage = summary.total_demand 
    ? ((capacityGap / summary.total_demand) * 100).toFixed(1)
    : '0.0';

  // Show message if no data
  if (!months || months.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>12-Month Forecast Projection</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertDescription>
              No forecast projection data available for the selected filters.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <CardTitle>12-Month Forecast Projection</CardTitle>
              <TooltipProvider>
                <UITooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-md">
                    <div className="space-y-2 text-sm">
                      <p className="font-semibold">12-Month Forecast Projection</p>
                      <p>
                        Shows two forecasts generated by the dual forecast engine for the next 12 months:
                      </p>
                      <ul className="space-y-1 text-xs list-disc list-inside">
                        <li><strong>Demand Forecast:</strong> What customers are expected to order based on historical patterns, seasonality, and lifecycle analysis</li>
                        <li><strong>Fulfillment Forecast:</strong> What we can actually ship based on current production capacity, inventory levels, and supply chain constraints</li>
                      </ul>
                      <p className="text-xs pt-2 border-t">
                        The gap between demand and fulfillment forecasts represents the capacity constraint reality. Backlog projection shows the cumulative effect of demand exceeding fulfillment capacity over time.
                      </p>
                      <p className="text-xs pt-2 border-t">
                        <strong>Quality Score:</strong> Uses the enhanced 85/5/10 formula (85% accuracy + 5% stability + 10% alerts) to properly reflect forecasting performance without over-penalizing natural B2B volatility.
                      </p>
                    </div>
                  </TooltipContent>
                </UITooltip>
              </TooltipProvider>
            </div>
            <CardDescription>
              {summary.total_sku_count ?? months[0]?.sku_count ?? 0} SKUs • Avg Fulfillment Rate: {(summary.avg_fulfillment_rate || 0).toFixed(1)}%
            </CardDescription>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge variant="outline" className="text-xs">
              Avg Fulfillment Rate: {(summary.avg_fulfillment_rate || 0).toFixed(1)}%
            </Badge>
            <Badge variant="outline" className="text-xs">
              Avg Confidence: {(summary.avg_confidence || 0).toFixed(1)}%
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="tier-breakdown">Tier Breakdown</TabsTrigger>
          </TabsList>
          
          <TabsContent value="overview" className="space-y-4">
            {/* Summary Stats */}
            <div className="grid grid-cols-3 gap-4 mb-6">
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                <p className="text-xs text-purple-600 font-medium mb-1">Total Demand (12M)</p>
                <p className="text-2xl font-bold text-purple-700">{(summary.total_demand || 0).toLocaleString()} units</p>
                <p className="text-xs text-purple-600 mt-1">What customers want</p>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-xs text-green-600 font-medium mb-1">Total Fulfillment (12M)</p>
                <p className="text-2xl font-bold text-green-700">{(summary.total_fulfillment || 0).toLocaleString()} units</p>
                <p className="text-xs text-green-600 mt-1">What we can ship</p>
              </div>
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                <p className="text-xs text-orange-600 font-medium mb-1">Capacity Gap (12M)</p>
                <p className="text-2xl font-bold text-orange-700">{capacityGap.toLocaleString()} units</p>
                <p className="text-xs text-orange-600 mt-1">{gapPercentage}% shortfall</p>
              </div>
            </div>

            {/* Main Chart */}
            <div className="h-[400px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={months}
                  margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                >
                  <defs>
                    <linearGradient id="gapGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#fb923c" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#fb923c" stopOpacity={0.05} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="month_label"
                    angle={-45}
                    textAnchor="end"
                    height={70}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend
                    wrapperStyle={{ paddingTop: '20px' }}
                    iconType="line"
                    payload={[
                      { value: 'Fulfillment Forecast', type: 'line', color: '#16a34a' },
                      { value: 'Demand Forecast', type: 'line', color: '#9333ea' }
                    ]}
                  />
                  
                  {/* Gap area between demand and fulfillment */}
                  <Area
                    type="monotone"
                    dataKey="demand_forecast"
                    fill="url(#gapGradient)"
                    stroke="none"
                    fillOpacity={1}
                    hide
                  />
                  
                  {/* Fulfillment line (solid) */}
                  <Line
                    type="monotone"
                    dataKey="fulfillment_forecast"
                    stroke="#16a34a"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#16a34a' }}
                    name="Fulfillment Forecast"
                  />
                  
                  {/* Demand line (dashed) */}
                  <Line
                    type="monotone"
                    dataKey="demand_forecast"
                    stroke="#9333ea"
                    strokeWidth={2.5}
                    strokeDasharray="5 5"
                    dot={{ r: 4, fill: '#9333ea' }}
                    name="Demand Forecast"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Backlog Projection Chart */}
            <div className="mt-6">
              <div className="flex items-center gap-2 mb-3">
                <h4 className="text-sm font-semibold">Backlog Projection</h4>
                <TooltipProvider>
                  <UITooltip>
                    <TooltipTrigger>
                      <Info className="h-3 w-3 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-sm">
                      <p className="text-xs">
                        Cumulative backlog showing unfulfilled demand over time.
                      </p>
                    </TooltipContent>
                  </UITooltip>
                </TooltipProvider>
              </div>
              <div className="h-[150px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={months}
                    margin={{ top: 5, right: 30, left: 20, bottom: 30 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                      dataKey="month_label"
                      tick={{ fontSize: 10 }}
                      angle={-45}
                      textAnchor="end"
                      height={50}
                    />
                    <YAxis
                      tick={{ fontSize: 10 }}
                      tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                    />
                    <Tooltip
                      formatter={(value: number) => [value.toLocaleString(), 'Backlog']}
                      contentStyle={{ fontSize: '12px' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="backlog_projection"
                      stroke="#ea580c"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#ea580c' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="tier-breakdown" className="space-y-4">
            <div className="mb-4">
              <Alert>
                <Package className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  Breakdown by product tier showing demand and fulfillment forecasts. Flagship SKUs have higher fulfillment rates (~80%) compared to LongTail SKUs (~66-70%) due to strategic capacity allocation.
                </AlertDescription>
              </Alert>
            </div>

            {/* Tier Charts */}
            <div className="h-[450px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={months}
                  margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="month_label"
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                  />
                  <Tooltip content={<TierTooltip />} />
                  <Legend
                    wrapperStyle={{ paddingTop: '20px' }}
                    iconType="line"
                  />
                  
                  {/* Flagship */}
                  <Line
                    type="monotone"
                    dataKey="flagship_demand"
                    stroke="#9333ea"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3 }}
                    name="Flagship Demand"
                  />
                  <Line
                    type="monotone"
                    dataKey="flagship_fulfillment"
                    stroke="#9333ea"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name="Flagship Fulfillment"
                  />
                  
                  {/* Core */}
                  <Line
                    type="monotone"
                    dataKey="core_demand"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3 }}
                    name="Core Demand"
                  />
                  <Line
                    type="monotone"
                    dataKey="core_fulfillment"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name="Core Fulfillment"
                  />
                  
                  {/* LongTail */}
                  <Line
                    type="monotone"
                    dataKey="longtail_demand"
                    stroke="#16a34a"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3 }}
                    name="LongTail Demand"
                  />
                  <Line
                    type="monotone"
                    dataKey="longtail_fulfillment"
                    stroke="#16a34a"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name="LongTail Fulfillment"
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Tier Summary Cards */}
            <div className="grid grid-cols-3 gap-4 mt-6">
              <div className="border rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-3 w-3 rounded-full bg-purple-600"></div>
                  <p className="text-sm font-semibold">Flagship</p>
                  <Badge variant="outline" className="ml-auto text-xs">
                    {months[0]?.flagship_sku_count?.toLocaleString() || 0} SKUs
                  </Badge>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Demand:</span>
                    <span className="font-mono font-semibold">
                      {months.reduce((sum, m) => sum + m.flagship_demand, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Fulfillment:</span>
                    <span className="font-mono font-semibold">
                      {months.reduce((sum, m) => sum + m.flagship_fulfillment, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t">
                    <span className="text-muted-foreground">Avg Rate:</span>
                    <span className="font-semibold">
                      {(
                        (months.reduce((sum, m) => sum + m.flagship_fulfillment, 0) /
                        months.reduce((sum, m) => sum + m.flagship_demand, 0)) * 100
                      ).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-3 w-3 rounded-full bg-blue-600"></div>
                  <p className="text-sm font-semibold">Core</p>
                  <Badge variant="outline" className="ml-auto text-xs">
                    {months[0]?.core_sku_count?.toLocaleString() || 0} SKUs
                  </Badge>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Demand:</span>
                    <span className="font-mono font-semibold">
                      {months.reduce((sum, m) => sum + m.core_demand, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Fulfillment:</span>
                    <span className="font-mono font-semibold">
                      {months.reduce((sum, m) => sum + m.core_fulfillment, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t">
                    <span className="text-muted-foreground">Avg Rate:</span>
                    <span className="font-semibold">
                      {(
                        (months.reduce((sum, m) => sum + m.core_fulfillment, 0) /
                        months.reduce((sum, m) => sum + m.core_demand, 0)) * 100
                      ).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>

              <div className="border rounded-lg p-3">
                <div className="flex items-center gap-2 mb-2">
                  <div className="h-3 w-3 rounded-full bg-green-600"></div>
                  <p className="text-sm font-semibold">LongTail</p>
                  <Badge variant="outline" className="ml-auto text-xs">
                    {months[0]?.longtail_sku_count?.toLocaleString() || 0} SKUs
                  </Badge>
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Demand:</span>
                    <span className="font-mono font-semibold">
                      {months.reduce((sum, m) => sum + m.longtail_demand, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Fulfillment:</span>
                    <span className="font-mono font-semibold">
                      {months.reduce((sum, m) => sum + m.longtail_fulfillment, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between pt-1 border-t">
                    <span className="text-muted-foreground">Avg Rate:</span>
                    <span className="font-semibold">
                      {(
                        (months.reduce((sum, m) => sum + m.longtail_fulfillment, 0) /
                        months.reduce((sum, m) => sum + m.longtail_demand, 0)) * 100
                      ).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
