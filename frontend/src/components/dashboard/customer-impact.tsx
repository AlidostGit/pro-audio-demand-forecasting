'use client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import KpiCard from './kpi-card';
import { PackageCheck, Smile, Star, TrendingDown, Info, Loader2, Frown, Meh } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { API_BASE } from '@/lib/apiBase';

interface ServiceLevelData {
  serviceLevel: {
    percent: number;
    assessment: string;
    target: number;
    period: string;
  };
  inFullRate: {
    percent: number;
    target: number;
  };
  historicalOrders: {
    total: number;
    fulfilled: number;
    backorders: number;
    canceled: number;
  };
  currentBacklog: {
    total: number;
    avgAge: number;
    criticalAgedPercent: number;
    ageDistribution: {
      days_0_30: number;
      days_31_90: number;
      days_91_180: number;
      over_180: number;
    };
  };
}

export default function CustomerImpact({ brand, category }: { brand?: string; category?: string }) {
  // Fetch service level data from API with brand/category filters
  const { data: serviceLevelData, isLoading, error } = useQuery<{ data: ServiceLevelData }>({
    queryKey: ['serviceLevel', brand, category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (brand && brand !== 'All') params.append('brand', brand);
      if (category && category !== 'All') params.append('category', category);
      
      const url = `${API_BASE}/dashboard/service-level${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch service level data');
      return response.json();
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    retry: 2,
  });

  const formatNumber = (num: number) => new Intl.NumberFormat('en-US').format(num);

  const getServiceLevelColor = (percent: number) => {
    if (percent >= 95) return 'text-green-600';
    if (percent >= 90) return 'text-blue-600';
    if (percent >= 85) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getServiceLevelIcon = (percent: number) => {
    if (percent >= 95) return Smile; // Green - Excellent (Smiling Face)
    if (percent >= 85) return Meh;   // Yellow - Needs Improvement (Poker Face)
    return Frown;                     // Red - Critical (Sad Face)
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Customer Impact</CardTitle>
          <CardDescription>How our planning performance affects customer satisfaction</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading customer metrics...</span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Customer Impact</CardTitle>
          <CardDescription>How our planning performance affects customer satisfaction</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>Failed to load customer impact data</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const serviceLevel = serviceLevelData?.data.serviceLevel.percent ?? 0;
  const inFullRate = serviceLevelData?.data.inFullRate.percent ?? 0;
  const backlogData = serviceLevelData?.data.currentBacklog;
  const historicalData = serviceLevelData?.data.historicalOrders;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Customer Impact</CardTitle>
        <CardDescription>How our planning performance affects customer satisfaction</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4">
        {/* Service Level - Real Data with Comprehensive Tooltip */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="space-y-3">
                <KpiCard 
                  title="Service Level" 
                  value={`${serviceLevel.toFixed(1)}%`}
                  subtitle={`Target: 95% • Status: ${serviceLevelData?.data.serviceLevel.assessment || 'Critical'}`}
                  icon={getServiceLevelIcon(serviceLevel)}
                  iconColor={getServiceLevelColor(serviceLevel)}
                />
                
                {/* Last 90 Days Performance Breakdown */}
                {historicalData && (
                  <div className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg">
                    <p className="text-xs font-semibold text-gray-700 mb-2">Last 90 Days Performance:</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Total Orders:</span>
                        <span className="text-gray-900 font-semibold">{formatNumber(historicalData.total)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Fulfilled:</span>
                        <span className="text-green-600 font-semibold">{formatNumber(historicalData.fulfilled)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Still Backorder:</span>
                        <span className="text-orange-600 font-semibold">{formatNumber(historicalData.backorders)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Canceled:</span>
                        <span className="text-red-600 font-semibold">{formatNumber(historicalData.canceled)}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </TooltipTrigger>
            <TooltipContent side="right" className="max-w-md bg-white text-gray-900 border-gray-200">
              <div className="text-xs space-y-3">
                <div>
                  <p className="font-semibold text-sm mb-1 text-gray-900">Service Level: {serviceLevel.toFixed(1)}%</p>
                  <p className="text-gray-700">
                    Measures order fulfillment success rate - the percentage of orders successfully delivered or invoiced within the last 90 days.
                  </p>
                </div>
                
                <div className="pt-2 border-t border-gray-300">
                  <p className="font-semibold mb-1 text-gray-900">Calculation:</p>
                  <p className="text-gray-700 font-mono text-[10px] bg-gray-100 p-2 rounded border border-gray-300">
                    Service Level = Fulfilled Orders ÷ (Total Orders - Canceled)
                  </p>
                  <p className="text-gray-600 mt-1 text-[11px]">
                    Fulfilled = Status 2 (Delivered) + Status 3 (Invoiced)<br/>
                    Period: Last 90 days by order creation date<br/>
                    Excludes canceled orders from denominator
                  </p>
                </div>

                {/* Last 90 Days Performance moved inline into the card to keep tooltip concise */}

                {backlogData && (
                  <div className="pt-2 border-t border-gray-300">
                    <p className="font-semibold mb-1 text-gray-900">Current Backlog Pressure:</p>
                    <div className="text-[11px] space-y-1">
                      <p>
                        <span className="text-gray-600">Active Backorders:</span>
                        <span className="text-orange-600 ml-1 font-semibold">{formatNumber(backlogData.total)}</span>
                      </p>
                      <p>
                        <span className="text-gray-600">Avg Wait Time:</span>
                        <span className="text-yellow-700 ml-1 font-semibold">{backlogData.avgAge} days</span>
                      </p>
                      <p>
                        <span className="text-gray-600">Critical Aged (&gt;180d):</span>
                        <span className="text-red-600 ml-1 font-semibold">{backlogData.criticalAgedPercent.toFixed(1)}%</span>
                        <span className="text-gray-600 ml-1">
                          ({formatNumber(backlogData.ageDistribution.over_180)} orders)
                        </span>
                      </p>
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-gray-300">
                  <p className="font-semibold mb-1 text-gray-900">Industry Benchmarks:</p>
                  <div className="text-[11px] space-y-0.5">
                    <p className="text-green-600">Excellent: &gt;95% (Industry Standard)</p>
                    <p className="text-blue-600">Good: 90-95%</p>
                    <p className="text-yellow-700">Needs Improvement: 85-90%</p>
                    <p className="text-red-600">Critical: &lt;85%</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-orange-300 bg-orange-50 -mx-3 -mb-3 px-3 pb-3 rounded-b">
                  <p className="text-orange-900 text-[11px] leading-relaxed">
                    <strong>Key Insight:</strong> Service Level measures historical fulfillment success. 
                    Current performance of {serviceLevel.toFixed(1)}% indicates 
                    {serviceLevel >= 95 ? ' excellent ' : serviceLevel >= 85 ? ' moderate ' : ' significant '}
                    fulfillment challenges with {backlogData ? formatNumber(backlogData.total) : 'many'} active 
                    backorders requiring attention.
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-300">
                  <p className="text-gray-600 text-[11px]">
                    <strong>Note:</strong> In-Full Rate (quantity-based) is {inFullRate.toFixed(1)}% 
                    vs Order-based Service Level of {serviceLevel.toFixed(1)}%
                  </p>
                </div>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>

        {/* OTIF - Placeholder (cannot calculate without ship dates) */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="opacity-50 cursor-not-allowed">
                <KpiCard 
                  title="On-Time In-Full (OTIF)" 
                  value="Placeholder" 
                  subtitle="Target: >98%"
                  icon={PackageCheck}
                  iconColor="text-gray-400"
                />
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <div className="text-xs space-y-2">
                <p className="font-semibold">On-Time In-Full (OTIF)</p>
                <p className="text-gray-300">
                  Percentage of customer orders delivered complete (in-full) and on the date they requested (on-time).
                </p>
                <div className="pt-2 border-t border-gray-600">
                  <p className="text-yellow-300 font-semibold">⚠️ Cannot Calculate</p>
                  <p className="text-gray-400 text-[10px] mt-1">
                    Requires ACTUALSHIPDATE or DELIVERYDATE columns in database. 
                    Currently not available in MT_DemandForeCastCorrected table.
                  </p>
                  <p className="text-gray-400 text-[10px] mt-1">
                    Only REQUESTEDRECEIPTDATE (customer's desired delivery date) is available, 
                    which cannot measure actual on-time performance.
                  </p>
                </div>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        
        {/* CSAT - Placeholder (no survey data) */}
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="opacity-50 cursor-not-allowed">
                <KpiCard 
                  title="CSAT Score" 
                  value="Placeholder" 
                  subtitle="Target: >4.5"
                  icon={Star}
                  iconColor="text-gray-400"
                />
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">
              <div className="text-xs space-y-2">
                <p className="font-semibold">Customer Satisfaction Score (CSAT)</p>
                <p className="text-gray-300">
                  Customer satisfaction score related to delivery and product availability, typically measured through surveys.
                </p>
                <div className="pt-2 border-t border-gray-600">
                  <p className="text-yellow-300 font-semibold">⚠️ Cannot Calculate</p>
                  <p className="text-gray-400 text-[10px] mt-1">
                    Requires customer satisfaction survey data or feedback scores. 
                    No survey data available in current database.
                  </p>
                  <p className="text-gray-400 text-[10px] mt-1">
                    CSAT typically collected through post-delivery surveys, customer feedback forms, 
                    or NPS (Net Promoter Score) systems.
                  </p>
                </div>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
}
