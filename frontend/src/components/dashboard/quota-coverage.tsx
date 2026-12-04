"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, ShieldAlert, Loader2, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { API_BASE } from '@/lib/apiBase';
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface RegionData {
  Region: string;
  TotalItems: number;
  CoveragePercent: number;
  PipelineAtRiskPercent: number;
  AvgDaysOfSupply: number;
  ItemsWithAdequateCoverage: number;
  ItemsAtRisk: number;
  TotalAvailableInventory: number;
}

interface QuotaCoverageData {
  regions: RegionData[];
  summary: {
    totalCoverage: number;
    totalPipelineAtRisk: number;
    totalItems: number;
    regionCount: number;
  };
}

interface QuotaCoverageProps {
  brand?: string;
  category?: string;
}

// KPI Card Component with Tooltip
const KpiCard = ({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  iconColor,
  tooltipContent 
}: { 
  title: string; 
  value: string; 
  subtitle: string; 
  icon: any; 
  iconColor: string;
  tooltipContent: string;
}) => (
  <Card className="shadow-sm">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <div className="flex items-center gap-2">
        <CardTitle className="text-sm font-medium text-blue-600">{title}</CardTitle>
        <TooltipProvider>
          <UITooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-[300px]">
              <p className="text-xs">{tooltipContent}</p>
            </TooltipContent>
          </UITooltip>
        </TooltipProvider>
      </div>
      <Icon className={`h-4 w-4 ${iconColor}`} />
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold">{value}</div>
      <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
    </CardContent>
  </Card>
);

// Custom Tooltip
const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border-2 border-gray-200 rounded-lg shadow-lg p-3">
        <p className="font-semibold text-xs mb-1">{payload[0].payload.Region}</p>
        <p className="text-[10px] text-muted-foreground">
          Coverage: {payload[0].value.toFixed(1)}%
        </p>
      </div>
    );
  }
  return null;
};

export default function QuotaCoverage({ brand = 'All', category = 'All' }: QuotaCoverageProps) {
  // Fetch quota coverage data with brand and category filters
  const { data, isLoading, error } = useQuery<{ data: QuotaCoverageData }>({
    queryKey: ['quotaCoverageByRegion', brand, category],
    queryFn: async () => {
      const params = new URLSearchParams({
        brand,
        category,
      });
      const response = await fetch(
        `${API_BASE}/dashboard/quota-coverage-by-region?${params}`
      );
      if (!response.ok) throw new Error('Failed to fetch regional coverage data');
      return response.json();
    },
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 20 * 60 * 1000, // 20 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    retry: 2,
  });

  // Define colors for each region
  const colors = {
    'AMER': '#8b5cf6', // purple
    'EMEA': '#22c55e', // green
    'APAC': '#3b82f6', // blue
    'China': '#eab308' // yellow
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Quota & Coverage
              </CardTitle>
              <TooltipProvider>
                <UITooltip>
                  <TooltipTrigger asChild>
                    <Info className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-[350px]">
                    <p className="text-xs font-semibold mb-1">Coverage Analysis by Region</p>
                    <p className="text-xs">Shows what percentage of active customer demand (Backorder orders) can be fulfilled with current inventory levels across all regions. Only Status 1 (Backorder) orders are counted as demand.</p>
                  </TooltipContent>
                </UITooltip>
              </TooltipProvider>
            </div>
            <CardDescription className="text-xs mt-1">
              Can we meet customer demand with our current supply?
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading && (
          <div className="flex flex-col items-center justify-center h-[200px]">
            <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
            <p className="text-sm text-muted-foreground">Loading regional data...</p>
          </div>
        )}

        {error && (
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4" />
            <AlertDescription>
              Failed to load regional coverage data. Please try again later.
            </AlertDescription>
          </Alert>
        )}

        {data?.data && data.data.regions && data.data.regions.length === 0 && (
          <Alert>
            <AlertDescription>
              No regional coverage data available for the selected filters. 
              Try adjusting your brand and category selection.
            </AlertDescription>
          </Alert>
        )}

        {data?.data && data.data.regions && data.data.regions.length > 0 && (
          <>
            {/* Bar Chart */}
            <div className="h-[200px] w-full mb-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={data.data.regions} 
                  margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="Region" 
                    tickLine={false} 
                    axisLine={false} 
                    tickMargin={8} 
                    fontSize={12} 
                  />
                  <YAxis 
                    domain={[0, 'auto']} 
                    unit="%" 
                    tickLine={false} 
                    axisLine={false} 
                    tickMargin={8} 
                    fontSize={12} 
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="CoveragePercent" radius={4}>
                    {data.data.regions.map((entry, index) => (
                      <Cell 
                        key={`cell-${index}`} 
                        fill={colors[entry.Region as keyof typeof colors] || '#6b7280'} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 gap-4">
              <KpiCard 
                title="Total Coverage" 
                value={`${data.data.summary.totalCoverage.toFixed(0)}%`}
                subtitle="Percentage of demand we can fulfill."
                icon={Target} 
                iconColor="text-green-600"
                tooltipContent="Total Coverage represents the percentage of active customer demand (Backorder orders) that can be fulfilled with current inventory. Calculated as: (Available Inventory ÷ Backorder Demand) × 100. A value over 100% means we have excess inventory to meet demand."
              />
              <KpiCard 
                title="Pipeline at Risk" 
                value={`${data.data.summary.totalPipelineAtRisk.toFixed(0)}%`} 
                subtitle="Sales at risk due to supply gaps."
                icon={ShieldAlert} 
                iconColor="text-red-500"
                tooltipContent="Pipeline at Risk shows the percentage of items with inadequate inventory coverage (less than 100%). Items in this category cannot fulfill their backorder demand, putting sales at risk. Critical threshold: >40% indicates severe supply shortage requiring immediate action."
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
