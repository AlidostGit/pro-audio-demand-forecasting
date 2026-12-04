"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, Clock, CheckCircle2, XCircle, AlertCircle, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useQuery } from '@tanstack/react-query';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useState } from 'react';
import { API_BASE } from '@/lib/apiBase';

interface StatusData {
  status: number;
  statusName: string;
  count: number;
  percentage: number;
  totalQuantity: number;
  avgDaysOld: number;
  isActiveDemand: boolean;
}

interface OrderStatusResponse {
  data: StatusData[];
}

interface OrderStatusCompactProps {
  brand?: string;
  category?: string;
}

type TimeRange = '3m' | '6m' | '12m' | 'all';

const OrderStatusCompact = ({ brand = 'All', category = 'All' }: OrderStatusCompactProps) => {
  // Local filter state (time range is specific to this component)
  const [timeRange, setTimeRange] = useState<TimeRange>('all');

  // Fetch order status data with filters (brand and category from props, time range from local state)
  const { data, isLoading, error } = useQuery<{ data: StatusData[] }>({
    queryKey: ['orderStatusBreakdown', timeRange, brand, category],
    queryFn: async () => {
      const params = new URLSearchParams({
        timeRange,
        brand,
        category,
      });
      const response = await fetch(
        `${API_BASE}/dashboard/order-status-breakdown?${params}`
      );
      if (!response.ok) throw new Error('Failed to fetch order status data');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    retry: 2,
  });

  // Status configuration
  const getStatusConfig = (status: number) => {
    const configs = {
      0: { icon: AlertCircle, color: 'text-gray-500', bg: 'bg-gray-50', label: 'Initial State', description: 'Orders with no status assigned (initial draft state)' },
      1: { icon: Clock, color: 'text-orange-500', bg: 'bg-orange-50', label: 'Active Backorder', description: 'Open orders awaiting fulfillment - COUNTS AS DEMAND' },
      2: { icon: Package, color: 'text-blue-500', bg: 'bg-blue-50', label: 'Delivered', description: 'Orders successfully delivered to customers' },
      3: { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-50', label: 'Fulfilled', description: 'Delivered + Invoiced orders - completed sales (historical data)' },
      4: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-50', label: 'Canceled', description: 'Canceled orders - excluded from demand' }
    };
    return configs[status as keyof typeof configs] || configs[0];
  };

  const formatNumber = (num: number) => new Intl.NumberFormat('en-US').format(num);

  if (isLoading) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order Status Breakdown
          </CardTitle>
          <CardDescription className="text-xs">Loading order pipeline data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse h-16 bg-gray-100 rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data?.data) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order Status Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs">Failed to load order status data</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // Handle empty data gracefully
  if (!data.data || data.data.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order Status Breakdown
          </CardTitle>
          <CardDescription className="text-xs mt-1">No data available</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert>
            <AlertDescription className="text-xs">
              No order status data found for the selected filters. 
              Try adjusting your brand and category selection.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  // Calculate totals
  const totalOrders = data.data.reduce((sum, s) => sum + s.count, 0);
  const activeBackorders = data.data.find(s => s.status === 1);
  const canceledOrders = data.data.find(s => s.status === 4);
  
  // Combine Delivered (2) and Invoiced (3) into single Fulfilled category
  const deliveredData = data.data.find(s => s.status === 2);
  const invoicedData = data.data.find(s => s.status === 3);
  const fulfilledCombined = {
    status: 3, // Use status 3 to represent fulfilled
    statusName: 'Fulfilled',
    count: (deliveredData?.count || 0) + (invoicedData?.count || 0),
    totalQuantity: (deliveredData?.totalQuantity || 0) + (invoicedData?.totalQuantity || 0),
    percentage: ((deliveredData?.count || 0) + (invoicedData?.count || 0)) / totalOrders * 100,
    avgDaysOld: 0,
    isActiveDemand: false
  };
  
  // Filter out separate Delivered and Invoiced, add combined Fulfilled
  const displayData = data.data
    .filter(s => s.status !== 2 && s.status !== 3) // Remove individual entries
    .concat([fulfilledCombined]); // Add combined entry

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Order Status Breakdown
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              {timeRange === '3m' && 'Last 3 months'}
              {timeRange === '6m' && 'Last 6 months'}
              {timeRange === '12m' && 'Last 12 months'}
              {timeRange === 'all' && 'All historical data'}
            </CardDescription>
          </div>
          
          {/* Time Period Filter */}
          <div className="flex gap-1 p-1 bg-gray-100 rounded-lg">
            {[
              { value: '3m' as TimeRange, label: '3M' },
              { value: '6m' as TimeRange, label: '6M' },
              { value: '12m' as TimeRange, label: '12M' },
              { value: 'all' as TimeRange, label: 'All' },
            ].map((option) => (
              <button
                key={option.value}
                onClick={() => setTimeRange(option.value)}
                className={`
                  px-3 py-1 text-xs font-medium rounded transition-colors
                  ${timeRange === option.value 
                    ? 'bg-white text-blue-600 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                  }
                `}
              >
                {option.label}
              </button>
            ))}
          </div>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="cursor-help">
                  <Info className="h-4 w-4 text-gray-400" />
                </div>
              </TooltipTrigger>
              <TooltipContent side="left" className="max-w-xs">
                <div className="text-xs space-y-1">
                  <p className="font-semibold">Complete Order History & Current Pipeline</p>
                  <p>Shows ALL {formatNumber(totalOrders)} sales orders (past and present) across their entire lifecycle: active backorders, completed deliveries, invoiced orders, cancellations, and initial drafts.</p>
                  <p className="text-orange-200 pt-1 border-t border-orange-400">
                    Only Status 1 (Backorder) represents active demand requiring inventory coverage
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Key Metrics Summary */}
        <div className="grid grid-cols-3 gap-2 p-3 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="text-center cursor-help">
                  <div className="text-2xl font-bold text-orange-600">
                    {formatNumber(activeBackorders?.count || 0)}
                  </div>
                  <div className="text-sm text-gray-600 leading-tight">Active</div>
                  <div className="text-xs text-gray-500">
                    ({((activeBackorders?.count || 0) / totalOrders * 100).toFixed(1)}%)
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-xs space-y-1">
                  <p className="font-semibold">Active Backorders</p>
                  <p>Open orders requiring fulfillment</p>
                  <p className="text-orange-200 pt-1 border-t border-orange-400">
                    This is the ONLY status counted as demand
                  </p>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="text-center border-x border-blue-200 cursor-help">
                  <div className="text-2xl font-bold text-green-600">
                    {formatNumber(fulfilledCombined.count)}
                  </div>
                  <div className="text-sm text-gray-600 leading-tight">Fulfilled</div>
                  <div className="text-xs text-gray-500">
                    ({fulfilledCombined.percentage.toFixed(1)}%)
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-xs space-y-1">
                  <p className="font-semibold">Fulfilled Orders</p>
                  <p>Delivered + Invoiced orders (completed sales)</p>
                  <p className="text-gray-400">Delivered: {formatNumber(deliveredData?.count || 0)}</p>
                  <p className="text-gray-400">Invoiced: {formatNumber(invoicedData?.count || 0)}</p>
                  <p className="text-gray-400 pt-1 border-t border-gray-600">Historical data - excluded from demand</p>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="text-center cursor-help">
                  <div className="text-2xl font-bold text-red-600">
                    {formatNumber(canceledOrders?.count || 0)}
                  </div>
                  <div className="text-sm text-gray-600 leading-tight">Canceled</div>
                  <div className="text-xs text-gray-500">
                    ({((canceledOrders?.count || 0) / totalOrders * 100).toFixed(1)}%)
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <div className="text-xs space-y-1">
                  <p className="font-semibold">Canceled Orders</p>
                  <p>Orders canceled by customer or system</p>
                  <p className="text-gray-400">Excluded from demand calculations</p>
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Status Details - Compact Version */}
        <div className="space-y-2">
          {displayData
            .filter(s => s.count > 0) // Only show statuses with data
            .sort((a, b) => {
              // Prioritize: Backorder > Fulfilled > Canceled > Others
              const order = { 1: 0, 3: 1, 4: 2, 0: 3 };
              return (order[a.status as keyof typeof order] || 99) - (order[b.status as keyof typeof order] || 99);
            })
            .slice(0, 5) // Top 5 statuses
            .map((status) => {
              const config = getStatusConfig(status.status);
              const Icon = config.icon;
              const isActive = status.status === 1;

              return (
                <TooltipProvider key={status.status}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div 
                        className={`
                          flex items-center justify-between p-2 rounded-lg border cursor-help
                          transition-all duration-200 hover:shadow-sm
                          ${isActive ? 'border-orange-300 bg-orange-50' : 'border-gray-200 bg-white'}
                        `}
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <div className={`p-1.5 rounded-full ${config.bg}`}>
                            <Icon className={`h-3.5 w-3.5 ${config.color}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-semibold text-gray-900 truncate">
                                {status.statusName}
                              </span>
                              {isActive && (
                                <span className="text-[9px] px-1.5 py-0.5 bg-orange-500 text-white rounded font-medium">
                                  DEMAND
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-500 leading-tight">
                              {formatNumber(status.totalQuantity)} units
                            </div>
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-base font-bold text-gray-900">
                            {formatNumber(status.count)}
                          </div>
                          <div className="text-xs text-gray-600">
                            {status.percentage.toFixed(1)}%
                          </div>
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-xs">
                      <div className="text-xs space-y-2">
                        <p className="font-semibold">{config.label}</p>
                        <p className="text-gray-300">{config.description}</p>
                        <div className="pt-2 border-t border-gray-600 space-y-1">
                          <p>Orders: {formatNumber(status.count)}</p>
                          <p>Quantity: {formatNumber(status.totalQuantity)} units</p>
                          <p>Avg Age: {status.avgDaysOld} days</p>
                          <p>% of Total: {status.percentage.toFixed(1)}%</p>
                        </div>
                        {isActive && (
                          <p className="text-orange-200 pt-2 border-t border-orange-400">
                            This status is counted in demand calculations for inventory coverage
                          </p>
                        )}
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              );
            })}
        </div>

        {/* Info Footer */}
        <div className="pt-2 border-t border-gray-200">
          <p className="text-xs text-gray-600 leading-relaxed">
            Total: <span className="font-semibold">{formatNumber(totalOrders)}</span> orders tracked.
            Only <span className="font-semibold text-orange-600">Backorder</span> status represents 
            active demand requiring inventory coverage.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default OrderStatusCompact;
