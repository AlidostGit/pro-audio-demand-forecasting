import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  Package, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  TrendingUp,
  AlertCircle,
  Info
} from 'lucide-react';

interface OrderStatusData {
  status: number;
  statusName: string;
  count: number;
  percentage: number;
  totalQuantity: number;
  avgDaysOld: number;
}

interface OrderStatusBreakdownProps {
  data?: OrderStatusData[];
  loading?: boolean;
  refreshInterval?: number;
}

export function OrderStatusBreakdown({ 
  data, 
  loading = false,
  refreshInterval = 300000 // 5 minutes
}: OrderStatusBreakdownProps) {
  const [statusData, setStatusData] = useState<OrderStatusData[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    if (data) {
      setStatusData(data);
      setLastUpdated(new Date());
    }
  }, [data]);

  // Status configuration with official mappings
  const statusConfig = {
    0: { 
      name: 'None', 
      color: 'bg-gray-100 text-gray-700 border-gray-300',
      icon: AlertCircle,
      iconColor: 'text-gray-500',
      description: 'No status assigned'
    },
    1: { 
      name: 'Backorder', 
      color: 'bg-orange-100 text-orange-700 border-orange-300',
      icon: Clock,
      iconColor: 'text-orange-500',
      description: 'Active orders waiting fulfillment'
    },
    2: { 
      name: 'Delivered', 
      color: 'bg-blue-100 text-blue-700 border-blue-300',
      icon: Package,
      iconColor: 'text-blue-500',
      description: 'Delivered to customer'
    },
    3: { 
      name: 'Invoiced', 
      color: 'bg-green-100 text-green-700 border-green-300',
      icon: CheckCircle2,
      iconColor: 'text-green-500',
      description: 'Invoiced and completed'
    },
    4: { 
      name: 'Canceled', 
      color: 'bg-red-100 text-red-700 border-red-300',
      icon: XCircle,
      iconColor: 'text-red-500',
      description: 'Order cancelled'
    }
  };

  const formatNumber = (num: number): string => {
    return new Intl.NumberFormat('en-US').format(num);
  };

  const formatPercentage = (num: number): string => {
    return `${num.toFixed(1)}%`;
  };

  // Calculate totals
  const totalOrders = statusData.reduce((sum, s) => sum + s.count, 0);
  const activeBackorders = statusData.find(s => s.status === 1)?.count || 0;
  const fulfilledOrders = statusData.filter(s => [2, 3].includes(s.status)).reduce((sum, s) => sum + s.count, 0);
  const canceledOrders = statusData.find(s => s.status === 4)?.count || 0;

  if (loading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order Status Breakdown
          </CardTitle>
          <CardDescription>Loading order status data...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
            <div className="h-20 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full shadow-lg">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-xl">
              <Package className="h-6 w-6 text-blue-600" />
              Order Status Breakdown
            </CardTitle>
            <CardDescription className="mt-1">
              Real-time sales order status distribution
            </CardDescription>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1 text-xs text-gray-500 cursor-help">
                  <Info className="h-3 w-3" />
                  <span>Updated {lastUpdated.toLocaleTimeString()}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>Data synced from Dynamics 365</p>
                <p className="text-xs text-gray-400">Auto-refresh every 5 minutes</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Key Metrics Summary */}
        <div className="grid grid-cols-3 gap-4 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">{formatNumber(activeBackorders)}</div>
            <div className="text-xs text-gray-600 mt-1">Active Backorders</div>
            <div className="text-xs text-gray-500">
              ({((activeBackorders / totalOrders) * 100).toFixed(1)}% of total)
            </div>
          </div>
          <div className="text-center border-x border-blue-200">
            <div className="text-2xl font-bold text-green-600">{formatNumber(fulfilledOrders)}</div>
            <div className="text-xs text-gray-600 mt-1">Fulfilled</div>
            <div className="text-xs text-gray-500">
              ({((fulfilledOrders / totalOrders) * 100).toFixed(1)}% of total)
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{formatNumber(canceledOrders)}</div>
            <div className="text-xs text-gray-600 mt-1">Canceled</div>
            <div className="text-xs text-gray-500">
              ({((canceledOrders / totalOrders) * 100).toFixed(1)}% of total)
            </div>
          </div>
        </div>

        {/* Status Details */}
        <div className="space-y-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-gray-700">Detailed Status Distribution</h3>
            <span className="text-xs text-gray-500">Total: {formatNumber(totalOrders)} orders</span>
          </div>

          {statusData
            .sort((a, b) => a.status - b.status)
            .map((status) => {
              const config = statusConfig[status.status as keyof typeof statusConfig];
              const Icon = config?.icon || AlertCircle;
              
              return (
                <TooltipProvider key={status.status}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className={`
                        p-4 rounded-lg border-2 transition-all duration-200 hover:shadow-md cursor-help
                        ${status.status === 1 ? 'border-orange-300 bg-orange-50' : 'border-gray-200 bg-white'}
                      `}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3 flex-1">
                            <div className={`p-2 rounded-full bg-white shadow-sm ${config?.iconColor}`}>
                              <Icon className="h-5 w-5" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-semibold text-gray-900">
                                  {config?.name || `Status ${status.status}`}
                                </span>
                                <Badge 
                                  variant="outline" 
                                  className={`text-xs ${config?.color || 'bg-gray-100'}`}
                                >
                                  Code: {status.status}
                                </Badge>
                                {status.status === 1 && (
                                  <Badge className="text-xs bg-orange-500 text-white">
                                    <TrendingUp className="h-3 w-3 mr-1" />
                                    Active Demand
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs text-gray-600">{config?.description}</p>
                            </div>
                          </div>

                          <div className="text-right ml-4">
                            <div className="text-2xl font-bold text-gray-900">
                              {formatNumber(status.count)}
                            </div>
                            <div className="text-sm text-gray-600">
                              {formatPercentage(status.percentage)}
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              {formatNumber(status.totalQuantity)} units
                            </div>
                          </div>
                        </div>

                        {/* Progress bar */}
                        <div className="mt-3">
                          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div 
                              className={`h-full transition-all duration-500 ${
                                status.status === 1 ? 'bg-orange-500' :
                                status.status === 3 ? 'bg-green-500' :
                                status.status === 4 ? 'bg-red-500' :
                                status.status === 2 ? 'bg-blue-500' :
                                'bg-gray-400'
                              }`}
                              style={{ width: `${status.percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="max-w-xs">
                      <div className="space-y-2">
                        <p className="font-semibold">{config?.name} Details</p>
                        <div className="text-xs space-y-1">
                          <p>• Total Orders: {formatNumber(status.count)}</p>
                          <p>• Total Quantity: {formatNumber(status.totalQuantity)} units</p>
                          <p>• Average Age: {Math.round(status.avgDaysOld)} days</p>
                          <p>• Percentage: {formatPercentage(status.percentage)}</p>
                        </div>
                        {status.status === 1 && (
                          <p className="text-xs text-orange-200 mt-2 pt-2 border-t border-orange-400">
                            ✅ This status is counted in demand calculations
                          </p>
                        )}
                        {status.status !== 1 && (
                          <p className="text-xs text-gray-300 mt-2 pt-2 border-t border-gray-600">
                            ❌ Excluded from demand calculations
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
        <div className="pt-4 border-t border-gray-200">
          <div className="flex items-start gap-2 text-xs text-gray-600">
            <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
            <p>
              <span className="font-semibold text-orange-600">Backorder (Status 1)</span> represents 
              active customer demand and is used for inventory coverage calculations. 
              All other statuses are excluded as they represent historical or cancelled orders.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default OrderStatusBreakdown;
