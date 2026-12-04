'use client';
/**
 * Dual Forecast View Component
 * 
 * Displays demand vs fulfillment forecasts with capacity gap analysis
 * Includes queue theory metrics, backlog projection, and critical alerts
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  Area,
  AreaChart,
  ComposedChart
} from 'recharts';
import { 
  AlertCircle, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  Package, 
  Truck,
  BarChart3,
  Activity,
  Clock,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface DualForecastData {
  sku: string;
  data: {
    forecast_date: string;
    execution_id: string;
    material_name: string;
    demand_forecast: {
      monthly: Record<string, number>;
      total: number;
      method: string;
      mape: number | null;
    };
    fulfillment_forecast: {
      monthly: Record<string, number>;
      total: number;
      method: string;
      mape: number | null;
    };
    backlog: {
      current: number;
      trajectory: Array<{ month: string; backlog: number; change?: number }>;
      final_projected: number;
    };
    metrics: {
      utilization_ratio: number;
      system_stable: boolean;
      clearance_months: number;
      avg_demand_per_month: number;
      avg_fulfillment_per_month: number;
    };
    alerts: Array<{
      level: 'critical' | 'warning' | 'info';
      type: string;
      message: string;
    }>;
    capacity: {
      product_category: string;
      customer_segment: string;
      effective_rate: number;
      monthly_limit: number;
    };
  };
}

interface DualForecastViewProps {
  sku: string;
  className?: string;
}

export default function DualForecastView({ sku, className }: DualForecastViewProps) {
  const [data, setData] = useState<DualForecastData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDualForecast();
  }, [sku]);

  const fetchDualForecast = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`/api/forecast/dual/${sku}`);
      if (!response.ok) {
        throw new Error('Failed to fetch dual forecast');
      }
      
      const result = await response.json();
      if (result.success) {
        setData(result);
      } else {
        throw new Error(result.error || 'Unknown error');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="animate-pulse bg-muted h-6 w-64 rounded" />
          </CardHeader>
          <CardContent>
            <div className="animate-pulse bg-muted h-64 w-full rounded" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error || 'No data available'}</AlertDescription>
      </Alert>
    );
  }

  const { data: forecastData } = data;

  // Prepare chart data
  const chartData = Object.keys(forecastData.demand_forecast.monthly).map(month => ({
    month,
    demand: forecastData.demand_forecast.monthly[month],
    fulfillment: forecastData.fulfillment_forecast.monthly[month],
    gap: forecastData.demand_forecast.monthly[month] - forecastData.fulfillment_forecast.monthly[month]
  }));

  const backlogChartData = forecastData.backlog.trajectory.map(item => ({
    month: item.month,
    backlog: item.backlog,
    change: item.change || 0
  }));

  // Calculate metrics
  const capacityGap = forecastData.demand_forecast.total - forecastData.fulfillment_forecast.total;
  const capacityGapPercent = ((capacityGap / forecastData.demand_forecast.total) * 100).toFixed(1);
  const fillRate = ((forecastData.fulfillment_forecast.total / forecastData.demand_forecast.total) * 100).toFixed(1);

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header with SKU info */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{sku}</h2>
          <p className="text-muted-foreground">{forecastData.material_name}</p>
          <p className="text-sm text-muted-foreground mt-1">
            Forecast Date: {new Date(forecastData.forecast_date).toLocaleDateString()}
          </p>
        </div>
        <div className="text-right">
          <Badge 
            variant={forecastData.metrics.system_stable ? "default" : "destructive"}
            className="mb-2"
          >
            {forecastData.metrics.system_stable ? (
              <><CheckCircle2 className="h-3 w-3 mr-1" /> Stable</>
            ) : (
              <><XCircle className="h-3 w-3 mr-1" /> Unstable</>
            )}
          </Badge>
          <p className="text-sm text-muted-foreground">{forecastData.capacity.product_category}</p>
        </div>
      </div>

      {/* Critical Alerts */}
      {forecastData.alerts.length > 0 && (
        <div className="space-y-2">
          {forecastData.alerts.map((alert, idx) => (
            <Alert 
              key={idx} 
              variant={alert.level === 'critical' ? 'destructive' : 'default'}
              className={alert.level === 'warning' ? 'border-orange-500' : ''}
            >
              {alert.level === 'critical' ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <AlertTriangle className="h-4 w-4" />
              )}
              <AlertTitle className="capitalize">{alert.type.replace(/_/g, ' ')}</AlertTitle>
              <AlertDescription>{alert.message}</AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Demand</CardTitle>
            <Package className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{forecastData.demand_forecast.total.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">units over 12 months</p>
            {forecastData.demand_forecast.mape && (
              <p className="text-xs text-muted-foreground mt-1">
                MAPE: {(forecastData.demand_forecast.mape * 100).toFixed(1)}%
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Can Fulfill</CardTitle>
            <Truck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{forecastData.fulfillment_forecast.total.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">{fillRate}% fill rate</p>
            <p className="text-xs text-muted-foreground mt-1">
              @ {(forecastData.capacity.effective_rate * 100).toFixed(1)}% capacity
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Capacity Gap</CardTitle>
            <BarChart3 className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{capacityGap.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">{capacityGapPercent}% unmet demand</p>
            <p className="text-xs text-muted-foreground mt-1">
              Backlog: {forecastData.backlog.current.toLocaleString()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clearance Time</CardTitle>
            <Clock className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {forecastData.metrics.clearance_months.toFixed(1)}
            </div>
            <p className="text-xs text-muted-foreground">months to clear backlog</p>
            <p className="text-xs text-muted-foreground mt-1">
              ρ = {forecastData.metrics.utilization_ratio.toFixed(2)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs for different visualizations */}
      <Tabs defaultValue="forecast" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="forecast">Forecast Comparison</TabsTrigger>
          <TabsTrigger value="backlog">Backlog Trajectory</TabsTrigger>
          <TabsTrigger value="details">Details & Metrics</TabsTrigger>
        </TabsList>

        {/* Forecast Comparison Chart */}
        <TabsContent value="forecast" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Demand vs Fulfillment Forecast</CardTitle>
              <CardDescription>
                Blue line shows unconstrained demand. Green bars show capacity-constrained fulfillment.
                Red area represents the capacity gap.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="gap" 
                    fill="#ff6b6b" 
                    fillOpacity={0.2}
                    stroke="none"
                    name="Capacity Gap"
                  />
                  <Bar dataKey="fulfillment" fill="#4ECDC4" name="Fulfillment Forecast" />
                  <Line 
                    type="monotone" 
                    dataKey="demand" 
                    stroke="#3B82F6" 
                    strokeWidth={3}
                    name="Demand Forecast" 
                    dot={{ r: 4 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Backlog Trajectory Chart */}
        <TabsContent value="backlog" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Backlog Projection</CardTitle>
              <CardDescription>
                Projected backlog trajectory over the forecast horizon.
                Current: {forecastData.backlog.current.toLocaleString()} → 
                Final: {forecastData.backlog.final_projected.toLocaleString()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <AreaChart data={backlogChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Area 
                    type="monotone" 
                    dataKey="backlog" 
                    fill="#FFE66D" 
                    stroke="#FFB74D"
                    strokeWidth={2}
                    name="Projected Backlog"
                  />
                </AreaChart>
              </ResponsiveContainer>

              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Package className="h-4 w-4 text-orange-500" />
                    <span className="text-sm font-medium">Current Backlog</span>
                  </div>
                  <p className="text-2xl font-bold">{forecastData.backlog.current.toLocaleString()}</p>
                </div>
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    {forecastData.backlog.final_projected > forecastData.backlog.current ? (
                      <TrendingUp className="h-4 w-4 text-red-500" />
                    ) : (
                      <TrendingDown className="h-4 w-4 text-green-500" />
                    )}
                    <span className="text-sm font-medium">Projected (12mo)</span>
                  </div>
                  <p className="text-2xl font-bold">{forecastData.backlog.final_projected.toLocaleString()}</p>
                  <p className={cn(
                    "text-xs mt-1",
                    forecastData.backlog.final_projected > forecastData.backlog.current 
                      ? "text-red-500" 
                      : "text-green-500"
                  )}>
                    {forecastData.backlog.final_projected > forecastData.backlog.current ? '+' : ''}
                    {(forecastData.backlog.final_projected - forecastData.backlog.current).toLocaleString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Details and Metrics */}
        <TabsContent value="details" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Queue Theory Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Queue Theory Metrics</CardTitle>
                <CardDescription>System stability analysis</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Utilization Ratio (ρ)</span>
                    <span className="font-mono text-sm">{forecastData.metrics.utilization_ratio.toFixed(2)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    λ/μ = {forecastData.metrics.avg_demand_per_month.toFixed(0)} / {forecastData.metrics.avg_fulfillment_per_month.toFixed(0)}
                  </div>
                </div>
                <Separator />
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">System State</span>
                    <Badge variant={forecastData.metrics.system_stable ? "default" : "destructive"}>
                      {forecastData.metrics.system_stable ? 'Stable (ρ < 1)' : 'Unstable (ρ ≥ 1)'}
                    </Badge>
                  </div>
                </div>
                <Separator />
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Clearance Time</span>
                    <span className="font-mono text-sm">{forecastData.metrics.clearance_months.toFixed(1)} months</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    At current fulfillment rate
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Capacity Configuration */}
            <Card>
              <CardHeader>
                <CardTitle>Capacity Configuration</CardTitle>
                <CardDescription>Applied constraints</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Product Category</span>
                    <span className="font-medium text-sm">{forecastData.capacity.product_category}</span>
                  </div>
                </div>
                <Separator />
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Customer Segment</span>
                    <span className="font-medium text-sm">{forecastData.capacity.customer_segment}</span>
                  </div>
                </div>
                <Separator />
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Fulfillment Rate</span>
                    <span className="font-mono text-sm">{(forecastData.capacity.effective_rate * 100).toFixed(1)}%</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Observed capacity constraint
                  </div>
                </div>
                <Separator />
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Monthly Capacity Limit</span>
                    <span className="font-mono text-sm">{forecastData.capacity.monthly_limit.toLocaleString()} units</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Forecast Methods */}
            <Card>
              <CardHeader>
                <CardTitle>Forecast Methods</CardTitle>
                <CardDescription>Algorithms used</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Demand Forecast</span>
                    <Badge variant="outline">{forecastData.demand_forecast.method}</Badge>
                  </div>
                  {forecastData.demand_forecast.mape && (
                    <div className="text-xs text-muted-foreground">
                      MAPE: {(forecastData.demand_forecast.mape * 100).toFixed(1)}%
                    </div>
                  )}
                </div>
                <Separator />
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Fulfillment Forecast</span>
                    <Badge variant="outline">{forecastData.fulfillment_forecast.method}</Badge>
                  </div>
                  {forecastData.fulfillment_forecast.mape && (
                    <div className="text-xs text-muted-foreground">
                      MAPE: {(forecastData.fulfillment_forecast.mape * 100).toFixed(1)}%
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Execution Info */}
            <Card>
              <CardHeader>
                <CardTitle>Execution Info</CardTitle>
                <CardDescription>Forecast metadata</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Execution ID</span>
                    <code className="text-xs bg-muted px-2 py-1 rounded">{forecastData.execution_id}</code>
                  </div>
                </div>
                <Separator />
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm text-muted-foreground">Generated</span>
                    <span className="text-sm">{new Date(forecastData.forecast_date).toLocaleString()}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
