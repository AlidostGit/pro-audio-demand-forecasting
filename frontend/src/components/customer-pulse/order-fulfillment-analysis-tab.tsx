'use client';

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { API_BASE } from '@/lib/apiBase';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Package,
  Clock,
  DollarSign,
  CheckCircle,
  XCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  Legend,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import type { CustomerPulseFiltersState } from './types';
import ChartSkeleton from '../dashboard/chart-skeleton';

interface KPIData {
  fulfillmentRate: number;
  fulfillmentRateTrend: number;
  cancellationRate: number;
  cancellationRateTrend: number;
  backorderRate: number;
  backorderRateTrend: number;
  avgDaysToInvoice: number;
  totalBackorderValue: number;
  totalOrders: number;
  invoicedOrders: number;
  cancelledOrders: number;
  backorderOrders: number;
}

interface Alert {
  alertType: 'CUSTOMER' | 'MODEL';
  alertTarget: string;
  productName?: string | null;
  region: string | null;
  totalOrders: number;
  cancellationRate: number;
  fulfillmentRate: number | null;
  valueAtRisk: number | null;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
}

interface StatusDistribution {
  statusCode: number;
  statusLabel: string;
  orderCount: number;
  percentage: number;
  totalValue: number;
  totalQuantity: number;
  color: string;
  description?: string;
}

interface FulfillmentTrend {
  monthLabel: string;
  monthDate: string;
  totalOrders: number;
  invoicedPercentage: number;
  backorderPercentage: number;
  cancelledPercentage: number;
  invoicedOrders: number;
  backorderOrders: number;
  cancelledOrders: number;
}

interface CancelledModel {
  modelCode: string;
  productName?: string | null;
  totalOrders: number;
  cancelledOrders: number;
  cancellationRate: number;
  cancelledValue: number;
  alertLevel: 'CRITICAL' | 'WARNING' | 'NORMAL';
}

interface Customer {
  customerName: string;
  region: string;
  totalOrders: number;
  fulfillmentRate: number;
  cancellationRate: number;
  backorderRate: number;
  totalValue: number;
  avgDaysToInvoice: number;
  performanceCategory: 'EXCELLENT' | 'GOOD' | 'POOR';
}

interface CustomerComparison {
  customers: Customer[];
  totalRecords: number;
  totalPages: number;
  currentPage: number;
}

interface OrderFulfillmentAnalysisTabProps {
  filters: CustomerPulseFiltersState;
  lastRefresh: Date;
}

export function OrderFulfillmentAnalysisTab({
  filters,
  lastRefresh,
}: OrderFulfillmentAnalysisTabProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortBy, setSortBy] = useState<'rate' | 'count'>('rate');
  const pageSize = 10;

  // Build query params
  const buildParams = (additional: Record<string, string> = {}) => {
    const params = new URLSearchParams();
    if (filters.brand) params.append('brand', filters.brand);
    if (filters.category) params.append('category', filters.category);
    if (filters.region) params.append('region', filters.region);
    if (filters.customer) params.append('customer', filters.customer);
    if (filters.model) params.append('model', filters.model);
    params.append('time_period', filters.timePeriod);
    Object.entries(additional).forEach(([key, value]) => params.append(key, value));
    return params.toString();
  };

  // Fetch KPIs
  const { data: kpiData, isLoading: kpiLoading } = useQuery<{ data: KPIData }>({
    queryKey: ['customer-pulse-kpis', filters, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/kpis?${buildParams()}`
      );
      if (!response.ok) throw new Error('Failed to fetch KPIs');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch Alerts
  const { data: alertsData, isLoading: alertsLoading } = useQuery<{ data: Alert[] }>({
    queryKey: ['customer-pulse-alerts', filters, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/alerts?${buildParams()}`
      );
      if (!response.ok) throw new Error('Failed to fetch alerts');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch Status Distribution
  const { data: statusData, isLoading: statusLoading } = useQuery<{ data: StatusDistribution[] }>({
    queryKey: ['customer-pulse-status', filters, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/status-distribution?${buildParams()}`
      );
      if (!response.ok) throw new Error('Failed to fetch status distribution');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch Fulfillment Trends
  const { data: trendsData, isLoading: trendsLoading } = useQuery<{ data: FulfillmentTrend[] }>({
    queryKey: ['customer-pulse-trends', filters, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/fulfillment-trends?${buildParams()}`
      );
      if (!response.ok) throw new Error('Failed to fetch trends');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch Top Cancelled Models
  const { data: modelsData, isLoading: modelsLoading } = useQuery<{ data: CancelledModel[] }>({
    queryKey: ['customer-pulse-models', filters, sortBy, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/top-cancelled-models?${buildParams({ sort_by: sortBy })}`
      );
      if (!response.ok) throw new Error('Failed to fetch models');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch Customer Comparison
  const { data: customersData, isLoading: customersLoading } = useQuery<{ data: CustomerComparison }>({
    queryKey: ['customer-pulse-customers', filters, currentPage, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/customer-comparison?${buildParams({
          page: currentPage.toString(),
          page_size: pageSize.toString(),
          sort_column: 'FulfillmentRate',
          sort_direction: 'ASC',
        })}`
      );
      if (!response.ok) throw new Error('Failed to fetch customers');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  const kpis = kpiData?.data;
  const alerts = alertsData?.data || [];
  const statusDistribution = statusData?.data || [];
  const trends = trendsData?.data || [];
  const models = modelsData?.data || [];
  const customerComparison = customersData?.data;
  const customers = customerComparison?.customers || [];
  const totalPages = customerComparison?.totalPages || 1;

  // Critical alerts
  const criticalAlerts = alerts.filter((a) => a.severity === 'CRITICAL');
  const warningAlerts = alerts.filter((a) => a.severity === 'WARNING');

  return (
    <div className="space-y-6">
      {/* Critical Alerts Banner */}
      {criticalAlerts.length > 0 && (
        <Alert variant="destructive" className="border-red-500 bg-red-50">
          <AlertTriangle className="h-5 w-5" />
          <AlertTitle className="text-lg font-semibold">
            {criticalAlerts.length} Critical Alert{criticalAlerts.length > 1 ? 's' : ''} Detected
          </AlertTitle>
          <AlertDescription>
            <div className="mt-2 space-y-2">
              {criticalAlerts.slice(0, 3).map((alert, idx) => (
                <div key={idx} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <Badge variant="destructive" className="font-mono text-xs">
                      {alert.alertType}
                    </Badge>
                    <span className="font-semibold">
                      {alert.alertType === 'MODEL' && alert.productName
                        ? alert.productName
                        : alert.alertTarget}
                    </span>
                    {alert.region && (
                      <Badge variant="outline" className="text-xs">
                        {alert.region}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    {alert.fulfillmentRate !== null && (
                      <span>Fulfillment: {alert.fulfillmentRate.toFixed(1)}%</span>
                    )}
                    <span className="font-semibold text-red-700">
                      Cancellation: {alert.cancellationRate.toFixed(1)}%
                    </span>
                    {alert.valueAtRisk !== null && (
                      <span>At Risk: ${(alert.valueAtRisk / 1000000).toFixed(1)}M</span>
                    )}
                  </div>
                </div>
              ))}
              {criticalAlerts.length > 3 && (
                <p className="text-xs text-muted-foreground mt-2">
                  +{criticalAlerts.length - 3} more critical alerts. See details below.
                </p>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        {kpiLoading ? (
          <>
            {[...Array(5)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="pt-6">
                  <div className="h-20 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </>
        ) : kpis ? (
          <>
            {/* Fulfillment Rate */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  {kpis.fulfillmentRateTrend !== 0 && (
                    <div className={`flex items-center gap-1 text-xs ${
                      kpis.fulfillmentRateTrend > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {kpis.fulfillmentRateTrend > 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {Math.abs(kpis.fulfillmentRateTrend || 0).toFixed(1)}%
                    </div>
                  )}
                </div>
                <div className="text-2xl font-bold">{(kpis.fulfillmentRate || 0).toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground mt-1">Fulfillment Rate</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {(kpis.invoicedOrders || 0).toLocaleString()} / {(kpis.totalOrders || 0).toLocaleString()} orders
                </p>
              </CardContent>
            </Card>

            {/* Cancellation Rate */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <XCircle className="h-5 w-5 text-red-600" />
                  {kpis.cancellationRateTrend !== 0 && (
                    <div className={`flex items-center gap-1 text-xs ${
                      kpis.cancellationRateTrend > 0 ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {kpis.cancellationRateTrend > 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {Math.abs(kpis.cancellationRateTrend || 0).toFixed(1)}%
                    </div>
                  )}
                </div>
                <div className="text-2xl font-bold">{(kpis.cancellationRate || 0).toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground mt-1">Cancellation Rate</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {(kpis.cancelledOrders || 0).toLocaleString()} cancelled orders
                </p>
              </CardContent>
            </Card>

            {/* Backorder Rate */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <Package className="h-5 w-5 text-yellow-600" />
                  {kpis.backorderRateTrend !== 0 && (
                    <div className={`flex items-center gap-1 text-xs ${
                      kpis.backorderRateTrend > 0 ? 'text-red-600' : 'text-green-600'
                    }`}>
                      {kpis.backorderRateTrend > 0 ? (
                        <TrendingUp className="h-3 w-3" />
                      ) : (
                        <TrendingDown className="h-3 w-3" />
                      )}
                      {Math.abs(kpis.backorderRateTrend || 0).toFixed(1)}%
                    </div>
                  )}
                </div>
                <div className="text-2xl font-bold">{(kpis.backorderRate || 0).toFixed(1)}%</div>
                <p className="text-xs text-muted-foreground mt-1">Backorder Rate</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {(kpis.backorderOrders || 0).toLocaleString()} open backorders
                </p>
              </CardContent>
            </Card>

            {/* Avg Days to Invoice */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <Clock className="h-5 w-5 text-blue-600" />
                </div>
                <div className="text-2xl font-bold">{kpis.avgDaysToInvoice}</div>
                <p className="text-xs text-muted-foreground mt-1">Avg Days to Invoice</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Fulfillment cycle time
                </p>
              </CardContent>
            </Card>

            {/* Backorder Value */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <DollarSign className="h-5 w-5 text-yellow-600" />
                </div>
                <div className="text-2xl font-bold">
                  ${(kpis.totalBackorderValue / 1000000).toFixed(1)}M
                </div>
                <p className="text-xs text-muted-foreground mt-1">Backorder Value</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Revenue at risk
                </p>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>

      {/* Charts Row 1: Status Distribution + Fulfillment Trends */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution Donut Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Order Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {statusLoading ? (
              <div className="h-[300px] flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : statusDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    dataKey="orderCount"
                    nameKey="statusLabel"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    label={(entry) => `${entry.statusLabel}: ${entry.percentage}%`}
                  >
                    {statusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-popover p-3 rounded-md shadow-md border text-sm">
                            <p className="font-semibold">{data.statusLabel}</p>
                            {data.description && (
                              <p className="text-xs text-muted-foreground mt-1 mb-2 italic">
                                {data.description}
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground">
                              {data.orderCount.toLocaleString()} orders ({data.percentage}%)
                            </p>
                            <p className="text-xs text-muted-foreground">
                              ${(data.totalValue / 1000000).toFixed(2)}M
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Fulfillment Trends Area Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Fulfillment Trends Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            {trendsLoading ? (
              <div className="h-[300px] flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : trends.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={trends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-popover p-3 rounded-md shadow-md border text-sm">
                            <p className="font-semibold mb-1">{data.monthLabel}</p>
                            <p className="text-xs text-green-600">
                              Invoiced: {data.invoicedPercentage}% ({data.invoicedOrders})
                            </p>
                            <p className="text-xs text-yellow-600">
                              Backorder: {data.backorderPercentage}% ({data.backorderOrders})
                            </p>
                            <p className="text-xs text-red-600">
                              Cancelled: {data.cancelledPercentage}% ({data.cancelledOrders})
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend />
                  <Area
                    type="monotone"
                    dataKey="invoicedPercentage"
                    stackId="1"
                    stroke="#22c55e"
                    fill="#22c55e"
                    name="Invoiced"
                  />
                  <Area
                    type="monotone"
                    dataKey="backorderPercentage"
                    stackId="1"
                    stroke="#eab308"
                    fill="#eab308"
                    name="Backorder"
                  />
                  <Area
                    type="monotone"
                    dataKey="cancelledPercentage"
                    stackId="1"
                    stroke="#ef4444"
                    fill="#ef4444"
                    name="Cancelled"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Cancelled Models Bar Chart */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Top Cancelled Models</CardTitle>
            <div className="flex gap-2">
              <Button
                variant={sortBy === 'rate' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSortBy('rate')}
              >
                By Rate
              </Button>
              <Button
                variant={sortBy === 'count' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSortBy('count')}
              >
                By Count
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {modelsLoading ? (
            <div className="h-[300px] flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : models.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={models} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" tick={{ fontSize: 12 }} />
                <YAxis 
                  dataKey={(item) => item.productName || item.modelCode} 
                  type="category" 
                  width={150} 
                  tick={{ fontSize: 10 }} 
                />
                <RechartsTooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-popover p-3 rounded-md shadow-md border text-sm">
                          <p className="font-semibold">
                            {data.productName || data.modelCode}
                          </p>
                          {data.productName && (
                            <p className="font-mono text-xs text-muted-foreground">
                              {data.modelCode}
                            </p>
                          )}
                          <p className="text-xs text-muted-foreground">
                            {data.cancelledOrders} / {data.totalOrders} cancelled
                          </p>
                          <p className="text-xs text-red-600 font-semibold">
                            {data.cancellationRate}% cancellation rate
                          </p>
                          <Badge
                            variant={data.alertLevel === 'CRITICAL' ? 'destructive' : 'secondary'}
                            className="mt-1 text-xs"
                          >
                            {data.alertLevel}
                          </Badge>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="cancellationRate" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              No data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Customer Comparison Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Customer Performance Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          {customersLoading ? (
            <div className="h-[400px] flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : customers.length > 0 ? (
            <>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Customer</TableHead>
                      <TableHead>Region</TableHead>
                      <TableHead className="text-right">Orders</TableHead>
                      <TableHead className="text-right">Fulfillment</TableHead>
                      <TableHead className="text-right">Cancellation</TableHead>
                      <TableHead className="text-right">Backorder</TableHead>
                      <TableHead className="text-right">Value</TableHead>
                      <TableHead>Performance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map((customer, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{customer.customerName}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {customer.region}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{customer.totalOrders.toLocaleString()}</TableCell>
                        <TableCell className="text-right">
                          <span className={customer.fulfillmentRate >= 70 ? 'text-green-600' : 'text-red-600'}>
                            {customer.fulfillmentRate.toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={customer.cancellationRate >= 20 ? 'text-red-600' : 'text-muted-foreground'}>
                            {customer.cancellationRate.toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell className="text-right">{customer.backorderRate.toFixed(1)}%</TableCell>
                        <TableCell className="text-right">
                          ${(customer.totalValue / 1000000).toFixed(2)}M
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              customer.performanceCategory === 'EXCELLENT'
                                ? 'default'
                                : customer.performanceCategory === 'GOOD'
                                ? 'secondary'
                                : 'destructive'
                            }
                            className="text-xs"
                          >
                            {customer.performanceCategory}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              
              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <p className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="h-[400px] flex items-center justify-center text-muted-foreground">
              No data available
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
