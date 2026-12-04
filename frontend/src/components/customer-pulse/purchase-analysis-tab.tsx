'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { API_BASE } from '@/lib/apiBase';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { TrendingUp, TrendingDown, DollarSign, Users, Package, Loader2 } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import type { CustomerPulseFiltersState } from './types';

interface PurchaseTrend {
  monthLabel: string;
  monthDate: string;
  revenue: number;
  orderCount: number;
  quantity: number;
  uniqueCustomers: number;
  avgOrderValue: number;
}

interface TopCustomer {
  customerName: string;
  region: string;
  totalRevenue: number;
  invoicedOrders: number;
  totalQuantity: number;
  uniqueModels: number;
  avgOrderValue: number;
  customerTenureDays: number;
  fulfillmentRate: number;
}

interface CategoryBreakdown {
  category: string;
  revenue: number;
  quantity: number;
  orderCount: number;
  percentage: number;
  avgOrderValue: number;
}

interface PurchaseSummary {
  totalOrders: number;
  uniqueCustomers: number;
  totalOrderValue: number;
  invoicedRevenue: number;
  cancelledValue: number;
  backorderValue: number;
  uniqueRegions: number;
  uniqueModels: number;
  dateRangeDays: number;
}

interface PurchaseAnalysisTabProps {
  filters: CustomerPulseFiltersState;
  lastRefresh: Date;
}

export function PurchaseAnalysisTab({
  filters,
  lastRefresh,
}: PurchaseAnalysisTabProps) {
  // Build query params
  const buildParams = () => {
    const params = new URLSearchParams();
    if (filters.brand) params.append('brand', filters.brand);
    if (filters.category) params.append('category', filters.category);
    if (filters.region) params.append('region', filters.region);
    if (filters.customer) params.append('customer', filters.customer);
    if (filters.model) params.append('model', filters.model);
    params.append('time_period', filters.timePeriod);
    return params.toString();
  };

  // Fetch Summary
  const { data: summaryData, isLoading: summaryLoading } = useQuery<{ data: PurchaseSummary }>({
    queryKey: ['customer-pulse-summary', filters, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/summary?${buildParams()}`
      );
      if (!response.ok) throw new Error('Failed to fetch summary');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch Purchase Trends
  const { data: trendsData, isLoading: trendsLoading } = useQuery<{ data: PurchaseTrend[] }>({
    queryKey: ['customer-pulse-purchase-trends', filters, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/purchase-trends?${buildParams()}`
      );
      if (!response.ok) throw new Error('Failed to fetch purchase trends');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch Top Customers
  const { data: customersData, isLoading: customersLoading } = useQuery<{ data: TopCustomer[] }>({
    queryKey: ['customer-pulse-top-customers', filters, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/top-customers?${buildParams()}`
      );
      if (!response.ok) throw new Error('Failed to fetch top customers');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  // Fetch Category Breakdown
  const { data: categoryData, isLoading: categoryLoading } = useQuery<{ data: CategoryBreakdown[] }>({
    queryKey: ['customer-pulse-category', filters, lastRefresh],
    queryFn: async () => {
      const response = await fetch(
        `${API_BASE}/customer-pulse/category-breakdown?${buildParams()}`
      );
      if (!response.ok) throw new Error('Failed to fetch category breakdown');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
  });

  const summary = summaryData?.data;
  const trends = trendsData?.data || [];
  const customers = customersData?.data || [];
  const categories = categoryData?.data || [];

  const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#6366f1', '#14b8a6', '#f97316'];

  return (
    <div className="space-y-6">
      {/* Summary KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {summaryLoading ? (
          <>
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="pt-6">
                  <div className="h-20 bg-muted rounded" />
                </CardContent>
              </Card>
            ))}
          </>
        ) : summary ? (
          <>
            {/* Total Revenue */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                </div>
                <div className="text-2xl font-bold">
                  ${((summary.invoicedRevenue || 0) / 1000000).toFixed(1)}M
                </div>
                <p className="text-xs text-muted-foreground mt-1">Total Revenue</p>
              </CardContent>
            </Card>

            {/* Total Orders */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <Package className="h-5 w-5 text-blue-600" />
                </div>
                <div className="text-2xl font-bold">{(summary.totalOrders || 0).toLocaleString()}</div>
                <p className="text-xs text-muted-foreground mt-1">Total Orders</p>
              </CardContent>
            </Card>

            {/* Avg Order Value */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <DollarSign className="h-5 w-5 text-purple-600" />
                </div>
                <div className="text-2xl font-bold">
                  ${(((summary.invoicedRevenue || 0) / (summary.totalOrders || 1))).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                </div>
                <p className="text-xs text-muted-foreground mt-1">Avg Order Value</p>
              </CardContent>
            </Card>

            {/* Unique Customers */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between mb-2">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <div className="text-2xl font-bold">{(summary.uniqueCustomers || 0).toLocaleString()}</div>
                <p className="text-xs text-muted-foreground mt-1">Unique Customers</p>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>

      {/* Revenue Trends Line Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Revenue & Order Trends</CardTitle>
        </CardHeader>
        <CardContent>
          {trendsLoading ? (
            <div className="h-[350px] flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : trends.length > 0 ? (
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={trends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="monthLabel" tick={{ fontSize: 12 }} />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Revenue ($M)', angle: -90, position: 'insideLeft', fontSize: 12 }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 12 }}
                  label={{ value: 'Orders', angle: 90, position: 'insideRight', fontSize: 12 }}
                />
                <RechartsTooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-popover p-3 rounded-md shadow-md border text-sm">
                          <p className="font-semibold mb-1">{data.monthLabel || 'N/A'}</p>
                          <p className="text-xs text-green-600">
                            Revenue: ${((data.revenue || 0) / 1000000).toFixed(2)}M
                          </p>
                          <p className="text-xs text-blue-600">
                            Orders: {(data.orderCount || 0).toLocaleString()}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Avg Order: ${(data.avgOrderValue || 0).toFixed(0)}
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey={(data) => data.revenue / 1000000}
                  name="Revenue ($M)"
                  stroke="#22c55e"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="orderCount"
                  name="Orders"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[350px] flex items-center justify-center text-muted-foreground">
              No data available
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bottom Row: Category Breakdown + Top Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Revenue by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryLoading ? (
              <div className="h-[350px] flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : categories.length > 0 ? (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart data={categories} layout="vertical" margin={{ left: 10, right: 120, top: 5, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis 
                    type="number" 
                    tick={{ fontSize: 10 }}
                    tickFormatter={(value) => `$${(value / 1000000).toFixed(0)}M`}
                  />
                  <YAxis 
                    type="category" 
                    dataKey="category" 
                    width={130}
                    tick={{ fontSize: 10 }}
                  />
                  <RechartsTooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-popover p-3 rounded-md shadow-md border text-sm">
                            <p className="font-semibold mb-2">{data.category || 'N/A'}</p>
                            <div className="space-y-1">
                              <p className="text-xs">
                                <span className="text-muted-foreground">Revenue: </span>
                                <span className="font-semibold text-green-600">
                                  ${((data.revenue || 0) / 1000000).toFixed(1)}M
                                </span>
                              </p>
                              <p className="text-xs">
                                <span className="text-muted-foreground">Share: </span>
                                <span className="font-semibold">
                                  {(data.percentage || 0).toFixed(1)}%
                                </span>
                              </p>
                              <p className="text-xs">
                                <span className="text-muted-foreground">Orders: </span>
                                <span className="font-semibold">
                                  {(data.orderCount || 0).toLocaleString()}
                                </span>
                              </p>
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar 
                    dataKey="revenue" 
                    radius={[0, 4, 4, 0]}
                    label={{
                      position: 'right',
                      formatter: (value: number, entry: any, index: number) => {
                        if (!value || !entry) return '';
                        const percentage = entry?.percentage || 0;
                        return `$${((value || 0) / 1000000).toFixed(1)}M (${percentage.toFixed(1)}%)`;
                      },
                      fontSize: 10,
                      fill: '#444',
                      fontWeight: 500
                    }}
                  >
                    {categories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[350px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Customers Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top 20 Customers by Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            {customersLoading ? (
              <div className="h-[350px] flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : customers.length > 0 ? (
              <div className="max-h-[350px] overflow-y-auto">
                <Table>
                  <TableHeader className="sticky top-0 bg-background">
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Region</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="text-right">Orders</TableHead>
                      <TableHead className="text-right">Avg Order</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customers.map((customer, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium text-muted-foreground">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-medium">{customer.customerName || 'N/A'}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {customer.region || 'N/A'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          ${((customer.totalRevenue || 0) / 1000000).toFixed(2)}M
                        </TableCell>
                        <TableCell className="text-right">
                          {(customer.invoicedOrders || 0).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right text-muted-foreground">
                          ${(customer.avgOrderValue || 0).toFixed(0)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="h-[350px] flex items-center justify-center text-muted-foreground">
                No data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
