"use client"

import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { API_BASE } from '@/lib/apiBase';
import { 
  TrendingDown,
  TrendingUp,
  Activity,
  AlertTriangle,
  Info,
  CheckCircle
} from 'lucide-react';
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
  Label
} from 'recharts';
import ChartSkeleton from './chart-skeleton';

interface MonthlyTrend {
  year: number;
  month: number;
  monthName: string;
  monthStartDate: string;
  orderMetrics: {
    totalOrders: number;
    totalUnits: number;
    totalRevenue: number;
  };
  statusBreakdown: {
    fulfilled: { units: number; revenue: number; percentage: number };
    cancelled: { units: number; revenue: number; percentage: number };
    backorder: { units: number; revenue: number; percentage: number };
  };
  fulfillmentRate: number;
  backorderRate: number;
  healthStatus: string;
  crisisMarker?: string;
}

interface OrderStatusTrendsData {
  timePeriod: {
    startDate: string;
    endDate: string;
    totalMonths: number;
    description: string;
  };
  monthlyTrends: MonthlyTrend[];
  summary: {
    totalPeriod: {
      orders: number;
      units: number;
      revenue: number;
    };
    performance: {
      avgFulfillmentRate: number;
      bestMonth: { date: string; fulfillmentRate: number };
      worstMonth: { date: string; fulfillmentRate: number };
    };
    currentStatus: {
      isInCrisis: boolean;
      crisisLevel: string;
      description: string;
      trend: string;
      recoveryDetected: boolean;
    };
    healthDistribution: {
      healthy: number;
      warning: number;
      critical: number;
      crisis: number;
    };
    crisisEvents: Array<{
      date: string;
      label: string;
      fulfillmentRate: number;
    }>;
  };
}

interface OrderStatusTrendsProps {
  loading?: boolean;
  brand?: string;
  category?: string;
}

export function OrderStatusTrends({ loading = false, brand, category }: OrderStatusTrendsProps) {
  const { data: queryResult, isLoading, error: queryError } = useQuery({
    queryKey: ['orderStatusTrends', brand, category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (brand && brand !== 'All') params.append('brand', brand);
      if (category && category !== 'All') params.append('category', category);
      
      const url = `${API_BASE}/dashboard/order-status-trends${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      
      if (result.success && result.data) {
        return result.data;
      } else {
        throw new Error(result.error || 'Failed to load data');
      }
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
  });

  const data = queryResult;
  const error = queryError ? (queryError instanceof Error ? queryError.message : 'Unknown error') : null;

  if (loading || isLoading) {
    return (
      <ChartSkeleton
        title="Order Status Trends & Crisis Detection"
        description="Loading fulfillment timeline..."
        showStats={true}
      />
    );
  }

  if (error || !data) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-500" />
            Order Status Trends
          </CardTitle>
          <CardDescription className="text-red-600">
            {error || 'No data available'}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const { monthlyTrends, summary } = data;

  // Format chart data
  const chartData = monthlyTrends.map((trend: MonthlyTrend) => ({
    date: `${trend.monthName.substring(0, 3)} ${trend.year}`,
    fulfilled: Math.round(trend.statusBreakdown.fulfilled.units),
    cancelled: Math.round(trend.statusBreakdown.cancelled.units),
    backorder: Math.round(trend.statusBreakdown.backorder.units),
    fulfillmentRate: trend.fulfillmentRate,
    crisisMarker: trend.crisisMarker,
    healthStatus: trend.healthStatus
  }));

  // Get crisis level styling
  const getCrisisLevelStyle = (level: string) => {
    switch (level) {
      case 'Healthy':
        return { bg: 'bg-green-100', text: 'text-green-700', border: 'border-green-300', icon: CheckCircle, iconColor: 'text-green-600' };
      case 'Warning':
        return { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-300', icon: AlertTriangle, iconColor: 'text-yellow-600' };
      case 'Critical':
        return { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-300', icon: AlertTriangle, iconColor: 'text-orange-600' };
      case 'Crisis':
        return { bg: 'bg-red-100', text: 'text-red-700', border: 'border-red-300', icon: AlertTriangle, iconColor: 'text-red-600' };
      default:
        return { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-300', icon: Info, iconColor: 'text-gray-600' };
    }
  };

  const currentStatusStyle = getCrisisLevelStyle(summary.currentStatus.crisisLevel);
  const StatusIcon = currentStatusStyle.icon;

  // Custom tooltip
  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload.length) return null;

    const data = payload[0].payload;
    
    return (
      <div className="bg-white p-4 rounded-lg shadow-lg border-2 border-gray-200">
        <p className="font-semibold text-gray-900 mb-2">{data.date}</p>
        <div className="space-y-1 text-sm">
          <div className="flex items-center justify-between gap-4">
            <span className="text-green-600">Fulfilled:</span>
            <span className="font-semibold">{data.fulfilled.toLocaleString()} units</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-red-600">Cancelled:</span>
            <span className="font-semibold">{data.cancelled.toLocaleString()} units</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-orange-600">Backorder:</span>
            <span className="font-semibold">{data.backorder.toLocaleString()} units</span>
          </div>
          <div className="pt-2 mt-2 border-t border-gray-200">
            <div className="flex items-center justify-between gap-4">
              <span className="text-blue-600">Fulfillment Rate:</span>
              <span className="font-bold text-blue-700">{data.fulfillmentRate.toFixed(2)}%</span>
            </div>
          </div>
          {data.crisisMarker && (
            <div className="pt-2 mt-2 border-t border-red-200">
              <Badge className="bg-red-500 text-white text-xs">
                {data.crisisMarker}
              </Badge>
            </div>
          )}
        </div>
      </div>
    );
  };

  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat('en-US').format(Math.round(num));
  };

  const formatCurrency = (num: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(num);
  };

  return (
    <Card className="w-full shadow-lg">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="h-5 w-5 text-blue-600" />
              Order Status Trends & Crisis Detection
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-gray-400 cursor-help ml-1" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">
                    <div className="space-y-2">
                      <p className="font-semibold text-gray-900">Operational Fulfillment View</p>
                      <p className="text-xs text-gray-700">
                        "Fulfilled" includes <span className="font-mono bg-gray-100 px-1 rounded">SALESSTATUS 2+3</span> (Delivered + Invoiced).
                      </p>
                      <p className="text-[10px] text-blue-700 bg-blue-50 p-2 rounded italic">
                        💡 <span className="font-semibold">Note:</span> Historical Sales shows only Status 3 (Invoiced) for revenue recognition.
                        Different cards serve different purposes!
                      </p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs">
              {data.timePeriod.description} • {data.timePeriod.totalMonths} months
            </CardDescription>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge 
                  variant="outline" 
                  className={`text-sm px-3 py-1 cursor-help ${currentStatusStyle.bg} ${currentStatusStyle.text} ${currentStatusStyle.border} border-2`}
                >
                  <StatusIcon className={`h-4 w-4 mr-1 ${currentStatusStyle.iconColor}`} />
                  {summary.currentStatus.crisisLevel}
                </Badge>
              </TooltipTrigger>
              <TooltipContent>
                <div className="space-y-1">
                  <p className="font-semibold">{summary.currentStatus.description}</p>
                  <p className="text-xs">Trend: {summary.currentStatus.trend}</p>
                  {summary.currentStatus.recoveryDetected && (
                    <p className="text-xs text-green-400 mt-2 pt-2 border-t">
                      Recovery detected - fulfillment improving
                    </p>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Performance Summary */}
        <div className="grid grid-cols-4 gap-3 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <div className="text-center">
            <div className="text-xl font-bold text-blue-600">
              {summary.performance.avgFulfillmentRate.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-600 mt-0.5">Avg Fulfillment</div>
          </div>
          <div className="text-center border-x border-blue-200">
            <div className="text-xl font-bold text-green-600">
              {summary.performance.bestMonth.fulfillmentRate.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-600 mt-0.5">
              Best: {summary.performance.bestMonth.date}
            </div>
          </div>
          <div className="text-center border-r border-blue-200">
            <div className="text-xl font-bold text-red-600">
              {summary.performance.worstMonth.fulfillmentRate.toFixed(1)}%
            </div>
            <div className="text-xs text-gray-600 mt-0.5">
              Worst: {summary.performance.worstMonth.date}
            </div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-orange-600">
              {summary.crisisEvents.length}
            </div>
            <div className="text-xs text-gray-600 mt-0.5">Crisis Events</div>
          </div>
        </div>

        {/* Stacked Area Chart + Line Chart */}
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis 
                dataKey="date" 
                tick={{ fontSize: 11 }}
                angle={-45}
                textAnchor="end"
                height={80}
              />
              <YAxis 
                yAxisId="left"
                tick={{ fontSize: 11 }}
                label={{ value: 'Units', angle: -90, position: 'insideLeft', style: { fontSize: 12 } }}
              />
              <YAxis 
                yAxisId="right" 
                orientation="right"
                tick={{ fontSize: 11 }}
                label={{ value: 'Fulfillment Rate (%)', angle: 90, position: 'insideRight', style: { fontSize: 12 } }}
                domain={[0, 100]}
              />
              <RechartsTooltip content={<CustomTooltip />} />
              <Legend 
                wrapperStyle={{ paddingTop: '20px' }}
                iconType="rect"
              />
              
              {/* Stacked Areas - Draw first so they're behind */}
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="fulfilled"
                stackId="1"
                stroke="#16a34a"
                fill="#86efac"
                name="Fulfilled"
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="cancelled"
                stackId="1"
                stroke="#dc2626"
                fill="#fca5a5"
                name="Cancelled"
              />
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="backorder"
                stackId="1"
                stroke="#ea580c"
                fill="#fdba74"
                name="Backorder"
              />
              
              {/* Crisis markers - Draw on top with labels */}
              {summary.crisisEvents.map((event: { date: string; label: string; fulfillmentRate: number }, idx: number) => {
                const markerDate = data.monthlyTrends.find(
                  (month: MonthlyTrend) => month.monthStartDate === event.date
                );
                if (!markerDate) return null;
                return (
                  <ReferenceLine
                    key={idx}
                    x={`${markerDate.monthName.substring(0, 3)} ${markerDate.year}`}
                    yAxisId="right"
                    stroke="#dc2626"
                    strokeDasharray="5 5"
                    strokeWidth={3}
                    ifOverflow="extendDomain"
                  >
                    <Label 
                      value={event.label}
                      position="top"
                      fill="#dc2626"
                      fontSize={11}
                      fontWeight="bold"
                      offset={10}
                    />
                  </ReferenceLine>
                );
              })}
              
              {/* Fulfillment Rate Line - Draw last so it's on top */}
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="fulfillmentRate"
                stroke="#2563eb"
                strokeWidth={3}
                dot={{ fill: '#2563eb', r: 4 }}
                name="Fulfillment Rate %"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        {/* Dynamic Performance Summary Banner */}
        <div className={`p-4 rounded-lg border-2 ${currentStatusStyle.border} ${currentStatusStyle.bg}`}>
          <div className="flex items-center gap-2 mb-3">
            <StatusIcon className={`h-5 w-5 ${currentStatusStyle.iconColor}`} />
            <h3 className={`font-bold text-lg ${currentStatusStyle.text}`}>
              CURRENT STATUS: {summary.currentStatus.crisisLevel.toUpperCase()}
            </h3>
          </div>
          
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div>
              <p className="text-sm text-gray-700 font-semibold">Last 3 Months Average:</p>
              <p className="text-2xl font-bold text-gray-900">
                {summary.performance.avgFulfillmentRate.toFixed(1)}% fulfillment
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-700 font-semibold">Trend:</p>
              <p className="text-2xl font-bold flex items-center gap-2">
                {summary.currentStatus.trend === 'Declining' ? (
                  <><TrendingDown className="h-6 w-6 text-red-600" /><span className="text-red-600">Declining</span></>
                ) : summary.currentStatus.trend === 'Improving' ? (
                  <><TrendingUp className="h-6 w-6 text-green-600" /><span className="text-green-600">Improving</span></>
                ) : (
                  <span className="text-gray-600">Stable</span>
                )}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-gray-300">
            <p className="text-sm font-semibold text-gray-700 mb-1">Historical Performance ({data.timePeriod.totalMonths} months):</p>
            <p className="text-sm text-gray-700">
              <span className="font-bold text-green-700">{Math.round((summary.healthDistribution.healthy / data.timePeriod.totalMonths) * 100)}%</span> of months were healthy • {' '}
              <span className="font-bold text-red-700">{Math.round(((summary.healthDistribution.warning + summary.healthDistribution.critical + summary.healthDistribution.crisis) / data.timePeriod.totalMonths) * 100)}%</span> below target
            </p>
          </div>
        </div>

        {/* Info Footer */}
        <div className="pt-3 border-t border-gray-200">
          <div className="flex items-start gap-2 text-xs text-gray-600">
            <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <div>
              <p className="mb-2">
                Timeline shows order fulfillment performance for the selected period.
                Crisis detection monitors fulfillment rates and automatically identifies recovery trends. 
                Health Status: Healthy (&ge;90%), Warning (&ge;50%), Critical (&ge;10%), Crisis (&lt;10%).
              </p>
              <p className="text-[10px] text-gray-500 italic border-t border-gray-200 pt-2 mt-2">
                <span className="font-semibold text-blue-600">Date Field:</span> Uses <span className="font-mono bg-blue-100 px-1 rounded text-blue-900">REQUESTEDRECEIPTDATE</span> (delivery due date).
                Historical Sales uses CREATEDDATE (order creation date), which is why numbers differ.
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default OrderStatusTrends;
