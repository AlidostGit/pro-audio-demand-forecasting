'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { API_BASE } from '@/lib/apiBase';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertCircle,
  TrendingUp,
  Package,
  AlertTriangle,
  Calendar,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Search,
  ArrowUpDown,
  Loader2,
  Zap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import KpiCard from '@/components/dashboard/kpi-card';
import ParetoAnalysis from '@/components/dashboard/pareto-analysis';

interface SupplyChainData {
  SKU: string;
  ModelCode: string;
  Brand: string;
  ProductName: string;
  Category_L1: string;
  Category_L2: string;
  Category_L3: string;
  Division: string;
  ProductLifecycle: string;
  
  // Core Metrics
  MOS: number; // Months of Supply (Inventory Coverage)
  
  // Historical Sales (12 months)
  Hist_Month_1: number;
  Hist_Month_2: number;
  Hist_Month_3: number;
  Hist_Month_4: number;
  Hist_Month_5: number;
  Hist_Month_6: number;
  Hist_Month_7: number;
  Hist_Month_8: number;
  Hist_Month_9: number;
  Hist_Month_10: number;
  Hist_Month_11: number;
  Hist_Month_12: number;
  Total_Historical_Sales: number;
  
  // Demand Forecast (12 months)
  Demand_Month_1: number;
  Demand_Month_2: number;
  Demand_Month_3: number;
  Demand_Month_4: number;
  Demand_Month_5: number;
  Demand_Month_6: number;
  Demand_Month_7: number;
  Demand_Month_8: number;
  Demand_Month_9: number;
  Demand_Month_10: number;
  Demand_Month_11: number;
  Demand_Month_12: number;
  Total_Demand_Forecast: number;
  
  // Fulfillment Forecast (12 months)
  Fulfillment_Month_1: number;
  Fulfillment_Month_2: number;
  Fulfillment_Month_3: number;
  Fulfillment_Month_4: number;
  Fulfillment_Month_5: number;
  Fulfillment_Month_6: number;
  Fulfillment_Month_7: number;
  Fulfillment_Month_8: number;
  Fulfillment_Month_9: number;
  Fulfillment_Month_10: number;
  Fulfillment_Month_11: number;
  Fulfillment_Month_12: number;
  Total_Fulfillment_Forecast: number;
  
  // Inventory Status
  Current_OnHand_Qty: number;
  Current_Available_Qty: number;
  Current_Reserved_Qty: number;
  Current_OnOrder_Qty: number;
  Warehouse_Locations: number;
  
  // Reserved Inventory Breakdown (using USD Sales Pricing from MT_SKU_SourceOfTruth)
  Reserved_Qty: number;           // Units reserved for customer orders
  Available_Qty: number;          // Units truly available (not reserved)
  Ordered_Qty: number;            // Units on order
  Reserved_Value_USD: number;     // Value of reserved inventory (Quantity × Sales Price USD)
  Truly_Excess_Value_USD: number; // Value of truly excess inventory (Quantity × Sales Price USD)
  Pct_Reserved: number;           // Percentage reserved (0-100)
  
  // Sales Pricing Data (from MT_SKU_SourceOfTruth)
  Unit_Sales_Price_USD: number;   // Market sales price per unit in USD
  Calculated_Inventory_Value_USD: number;  // Total inventory value (Available Qty × Sales Price USD)
  
  // Inventory Aging Breakdown (5 periods)
  Aging_Period_1: number;
  Aging_Period_2: number;
  Aging_Period_3: number;
  Aging_Period_4: number;
  Aging_Period_5: number;
  Aging_Period_6: number;
  
  // Analytics & KPIs
  Inventory_Coverage_Months: number;
  Forecast_vs_Historical_Pct: number;
  Projected_Backlog_Gap: number;
  Risk_Level: string;
  
  // Pricing
  UnitCost: number;
  SalesPrice: number;
  
  // Metadata
  FirstSaleDate?: string;
  LastSaleDate?: string;
  DaysSinceLastSale?: number;
  Lifetime_Orders?: number;
  Lifetime_Quantity_Sold?: number;
  ExecutionID?: string;
  ForecastDate?: string;
}

interface SupplyChainAnalyticsProps {
  brand?: string;
  category?: string;
}

export default function SupplyChainAnalytics({ brand, category }: SupplyChainAnalyticsProps) {
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [highRunnersFilter, setHighRunnersFilter] = useState<boolean>(false);
  const [sortField, setSortField] = useState<string>('Risk_Level');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;

  // Fetch data using React Query
  const { data: queryResult, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['supply-chain-analytics', brand, category, highRunnersFilter],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required');
      }

      // Build query params
      const params = new URLSearchParams();
      if (brand && brand !== 'all') params.append('brand', brand);
      if (category && category !== 'all') params.append('category', category);
      if (highRunnersFilter) params.append('high_runners', 'yes');

      const response = await fetch(
        `${API_BASE}/supply-chain/analytics?${params.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Failed to fetch supply chain data');
      }

      // Only parse fields that are actively used.
      const parsedData = (result.data || []).map((item: any) => {
        // Helper function to parse number lazily
        const parseNum = (val: any) => val != null ? (typeof val === 'number' ? val : parseFloat(val) || 0) : 0;
        
        return {
          ...item,
          // 9 Essential columns (always displayed)
          OnHand: parseNum(item.OnHand),
          MOS: parseNum(item.MOS),
          OnOrder: parseNum(item.OnOrder),
          Demand_3M: parseNum(item.Demand_3M),
          Gap_12M: parseNum(item.Gap_12M),
          Unreserved_Value: parseNum(item.Unreserved_Value),
          
          // KPI calculations
          Total_Demand_Forecast: parseNum(item.Total_Demand_Forecast),
          Total_Fulfillment_Forecast: parseNum(item.Total_Fulfillment_Forecast),
          Total_Historical_Sales: parseNum(item.Total_Historical_Sales),
          Current_Available_Qty: parseNum(item.Current_Available_Qty),
          Current_OnHand_Qty: parseNum(item.Current_OnHand_Qty),
          Current_Reserved_Qty: parseNum(item.Current_Reserved_Qty),
          Reserved_Value_USD: parseNum(item.Reserved_Value_USD),
          Calculated_Inventory_Value_USD: parseNum(item.Calculated_Inventory_Value_USD),
          Inventory_Coverage_Months: parseNum(item.Inventory_Coverage_Months),
          Projected_Backlog_Gap: parseNum(item.Gap_12M), // Map Gap_12M to Projected_Backlog_Gap
          
          // Additional fields used in tooltips/display
          Pct_Reserved: parseNum(item.Pct_Reserved),
          Reserved_Qty: parseNum(item.Reserved_Qty),
          Available_Qty: parseNum(item.Available_Qty),
          Ordered_Qty: parseNum(item.Ordered_Qty),
          Current_OnOrder_Qty: parseNum(item.OnOrder), // Map OnOrder to Current_OnOrder_Qty
          Truly_Excess_Value_USD: parseNum(item.Truly_Excess_Value_USD),
          Unit_Sales_Price_USD: parseNum(item.Unit_Sales_Price_USD),
          
          // Monthly demand (for demand chart)
          Demand_Month_1: parseNum(item.Demand_Month_1),
          Demand_Month_2: parseNum(item.Demand_Month_2),
          Demand_Month_3: parseNum(item.Demand_Month_3),
          
          // Monthly fulfillment (for health score and fulfillment rate)
          Fulfillment_Month_1: parseNum(item.Fulfillment_Month_1),
          Fulfillment_Month_2: parseNum(item.Fulfillment_Month_2),
          Fulfillment_Month_3: parseNum(item.Fulfillment_Month_3),
          
          // Keep other fields as-is (parsed on-demand when displayed)
        };
      });

      return parsedData;
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    retry: 2,
  });

  const data = queryResult || [];
  const error = queryError ? (queryError instanceof Error ? queryError.message : 'An error occurred') : null;

  // Filter and sort data
  const filteredAndSortedData = useMemo(() => {
    let filtered = [...data];

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        item =>
          item.SKU.toLowerCase().includes(term) ||
          item.ProductName.toLowerCase().includes(term) ||
          item.Brand.toLowerCase().includes(term)
      );
    }

    // Apply risk filter
    if (riskFilter !== 'all') {
      filtered = filtered.filter(item => item.Risk_Level === riskFilter);
    }

    // Sort data
    filtered.sort((a, b) => {
      const aValue = a[sortField as keyof SupplyChainData];
      const bValue = b[sortField as keyof SupplyChainData];

      if (aValue === null || aValue === undefined) return 1;
      if (bValue === null || bValue === undefined) return -1;

      let comparison = 0;
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        comparison = aValue.localeCompare(bValue);
      } else if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue;
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return filtered;
  }, [data, searchTerm, riskFilter, sortField, sortDirection]);

  // Pagination
  const totalPages = Math.ceil(filteredAndSortedData.length / itemsPerPage);
  const paginatedData = filteredAndSortedData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Calculate GLOBAL Health Score from ALL data (unfiltered) - stays constant regardless of filters
  const globalHealthScore = useMemo(() => {
    if (data.length === 0) return 0;

    const globalTotalDemand3M = data.reduce((sum: number, item: SupplyChainData) => 
      sum + (item.Demand_Month_1 || 0) + (item.Demand_Month_2 || 0) + (item.Demand_Month_3 || 0), 0
    );
    
    const globalTotalFulfillment3M = data.reduce((sum: number, item: SupplyChainData) => 
      sum + (item.Fulfillment_Month_1 || 0) + (item.Fulfillment_Month_2 || 0) + (item.Fulfillment_Month_3 || 0), 0
    );

    const globalFulfillmentRate = globalTotalDemand3M > 0 
      ? (globalTotalFulfillment3M / globalTotalDemand3M) * 100 
      : 0;

    const globalCriticalSKUs = data.filter((item: SupplyChainData) => item.Risk_Level === 'CRITICAL').length;
    const globalCriticalPct = (globalCriticalSKUs / data.length) * 100;

    const globalAvgCoverage = data.reduce((sum: number, item: SupplyChainData) => {
      const mos = item.MOS || 0;
      return sum + (mos >= 999 ? 12 : mos); // Cap infinity at 12 months for averaging
    }, 0) / data.length;

    // Calculate global health score (0-100)
    const score = 100 - (
      (globalCriticalPct * 0.4) +  // 40% weight on critical SKUs
      (Math.max(0, 100 - globalFulfillmentRate) * 0.3) +  // 30% weight on fulfillment gap
      (Math.min(100, (globalAvgCoverage < 2 ? (2 - globalAvgCoverage) * 50 : 0)) * 0.3)  // 30% weight on low coverage
    );

    return Math.max(0, Math.min(100, score));
  }, [data]);

  // Calculate KPIs from filtered data (for other metrics)
  const kpis = useMemo(() => {
    const totalDemand3M = filteredAndSortedData.reduce((sum, item) => 
      sum + (item.Demand_Month_1 || 0) + (item.Demand_Month_2 || 0) + (item.Demand_Month_3 || 0), 0
    );
    
    const totalFulfillment3M = filteredAndSortedData.reduce((sum, item) => 
      sum + (item.Fulfillment_Month_1 || 0) + (item.Fulfillment_Month_2 || 0) + (item.Fulfillment_Month_3 || 0), 0
    );

    const weightedFulfillmentRate = totalDemand3M > 0 
      ? (totalFulfillment3M / totalDemand3M) * 100 
      : 0;

    // Calculate total inventory value using USD Sales Price from MT_SKU_SourceOfTruth
    const totalInventoryValue = filteredAndSortedData.reduce((sum, item) => 
      sum + (item.Calculated_Inventory_Value_USD || 0), 0
    );

    // Calculate sales pricing data coverage
    const skusWithCost = filteredAndSortedData.filter(item => 
      item.Calculated_Inventory_Value_USD > 0 || item.Unit_Sales_Price_USD > 0
    ).length;
    const costCoveragePct = filteredAndSortedData.length > 0 
      ? (skusWithCost / filteredAndSortedData.length) * 100 
      : 0;

    const criticalSKUs = filteredAndSortedData.filter(item => item.Risk_Level === 'CRITICAL').length;
    const criticalPct = filteredAndSortedData.length > 0 
      ? (criticalSKUs / filteredAndSortedData.length) * 100 
      : 0;

    const avgCoverage = filteredAndSortedData.length > 0
      ? filteredAndSortedData.reduce((sum, item) => {
          const mos = item.MOS || 0;
          return sum + (mos >= 999 ? 12 : mos); // Cap infinity at 12 months for averaging
        }, 0) / filteredAndSortedData.length
      : 0;

    const totalBacklog = filteredAndSortedData.reduce((sum, item) => 
      sum + Math.max(0, item.Gap_12M || 0), 0
    );

    // NEW: Calculate reserved inventory metrics
    const totalReservedQty = filteredAndSortedData.reduce((sum, item) => 
      sum + (item.Reserved_Qty || 0), 0
    );
    const totalReservedValue = filteredAndSortedData.reduce((sum, item) => 
      sum + (item.Reserved_Value_USD || 0), 0
    );
    const totalOnHandQty = filteredAndSortedData.reduce((sum, item) => 
      sum + (item.Current_OnHand_Qty || 0), 0
    );
    const overallPctReserved = totalOnHandQty > 0 
      ? (totalReservedQty / totalOnHandQty) * 100 
      : 0;

    return {
      healthScore: globalHealthScore,  // Use global health score (fixed)
      inventoryValue: totalInventoryValue,
      fulfillmentRate: weightedFulfillmentRate,
      criticalSKUs: criticalSKUs,
      criticalPct: criticalPct,
      avgCoverage: avgCoverage,
      totalBacklog: totalBacklog,
      skusWithCost: skusWithCost,
      costCoveragePct: costCoveragePct,
      // NEW: Reserved inventory KPIs
      totalReservedQty: totalReservedQty,
      totalReservedValue: totalReservedValue,
      overallPctReserved: overallPctReserved
    };
  }, [filteredAndSortedData, globalHealthScore]);

  // Handle sorting
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
    setCurrentPage(1); // Reset to first page
  };

  // Risk level badge color
  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'CRITICAL':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'LOW':
        return 'bg-green-100 text-green-800 border-green-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  // Health score color
  const getHealthColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading supply chain data...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96">
        <AlertCircle className="h-8 w-8 text-red-500 mr-2" />
        <span className="text-red-500">Error: {error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7">
        <KpiCard
          title="Health Score"
          value={`${kpis.healthScore.toFixed(1)}%`}
          subtitle={
            kpis.healthScore >= 80 ? 'Excellent' :
            kpis.healthScore >= 60 ? 'Good' :
            kpis.healthScore >= 40 ? 'Concerning' : 'Critical'
          }
          tooltip="Overall supply chain health across entire portfolio. Calculated from critical SKUs (40%), fulfillment rate (30%), and inventory coverage (30%). This metric stays constant regardless of filters."
          icon={TrendingUp}
          iconColor={getHealthColor(kpis.healthScore)}
          className="col-span-1"
        />
        
        <KpiCard
          title="Inventory Value"
          value={`$${(kpis.inventoryValue / 1000000).toFixed(1)}M`}
          subtitle={`${kpis.skusWithCost} of ${filteredAndSortedData.length} SKUs (${kpis.costCoveragePct.toFixed(0)}%)`}
          tooltip="Total inventory value calculated using USD Sales Price from MT_SKU_SourceOfTruth (market pricing, not manufacturing cost). Reflects true market value of available inventory. Coverage shows SKUs with pricing data."
          icon={DollarSign}
          iconColor="text-blue-600"
          className="col-span-1"
        />
        
        <KpiCard
          title="Reserved Value"
          value={`$${(kpis.totalReservedValue / 1000000).toFixed(1)}M`}
          subtitle={`${kpis.overallPctReserved.toFixed(1)}% of on-hand`}
          tooltip="Value of inventory reserved for customer orders, calculated using USD Sales Price from MT_SKU_SourceOfTruth. This inventory is committed and cannot be optimized/reduced. High percentages indicate strong order pipeline."
          icon={Package}
          iconColor="text-blue-600"
          className="col-span-1"
        />
        
        <KpiCard
          title="Fulfillment Rate"
          value={`${kpis.fulfillmentRate.toFixed(1)}%`}
          subtitle="Next 3 months capacity"
          tooltip="Percentage of forecasted demand that can be fulfilled based on production/procurement capacity. Calculated as (Total Fulfillment Forecast ÷ Total Demand Forecast) × 100 for the next 3 months."
          icon={TrendingUp}
          iconColor="text-purple-600"
          className="col-span-1"
        />
        
        <KpiCard
          title="Critical SKUs"
          value={kpis.criticalSKUs.toString()}
          subtitle={`${kpis.criticalPct.toFixed(1)}% of portfolio`}
          tooltip="Number of SKUs with CRITICAL risk level. A SKU is critical when: inventory is zero AND demand exists for next 3 months, indicating immediate stockout risk requiring urgent action."
          icon={AlertTriangle}
          iconColor="text-red-600"
          className="col-span-1"
        />
        
        <KpiCard
          title="Avg Coverage"
          value={`${kpis.avgCoverage.toFixed(1)} mo`}
          subtitle="Inventory months of supply"
          tooltip="Average inventory coverage in months across filtered SKUs. Calculated as (Available Inventory ÷ Average Monthly Demand for next 6 months). Values >6 months indicate excess inventory, <2 months indicate potential stockout risk."
          icon={Calendar}
          iconColor="text-indigo-600"
          className="col-span-1"
        />
        
        <KpiCard
          title="Projected Backlog"
          value={kpis.totalBacklog.toLocaleString()}
          subtitle="Units shortfall (12mo)"
          tooltip="Total units where demand exceeds fulfillment capacity over the next 12 months. Indicates production or procurement gaps requiring additional capacity."
          icon={AlertCircle}
          iconColor="text-orange-600"
          className="col-span-1"
        />
      </div>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle>Supply Chain Overview</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {filteredAndSortedData.length} of {data.length} SKUs
              </p>
            </div>
            
            <div className="flex items-center gap-2 flex-wrap">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search SKU, Product..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-8 w-64"
                />
              </div>
              
              {/* Risk Filter */}
              <Select value={riskFilter} onValueChange={(value) => {
                setRiskFilter(value);
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Risks" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Risks</SelectItem>
                  <SelectItem value="CRITICAL">Critical</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="LOW">Low</SelectItem>
                </SelectContent>
              </Select>
              
              {/* High Runners Filter */}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 px-3 py-2 border rounded-md bg-card hover:bg-accent cursor-pointer transition-colors">
                      <Switch 
                        id="high-runners"
                        checked={highRunnersFilter}
                        onCheckedChange={(checked) => {
                          setHighRunnersFilter(checked);
                          setCurrentPage(1);
                        }}
                      />
                      <Label htmlFor="high-runners" className="cursor-pointer flex items-center gap-1.5 text-sm font-medium">
                        <Zap className="h-4 w-4 text-yellow-500" />
                        High Runners
                      </Label>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-md">
                    <p className="font-semibold mb-2">High Runners Filter</p>
                    <p className="text-xs text-muted-foreground mb-2">
                      Shows only top-performing SKUs that meet BOTH criteria:
                    </p>
                    <div className="space-y-1 text-xs">
                      <div>• <strong>Top 20% by Revenue:</strong> Highest sales value (last 12 months)</div>
                      <div>• <strong>Top 20% by Quantity:</strong> Highest unit sales (last 12 months)</div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 pt-2 border-t">
                      These are your best sellers that drive both volume and value.
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <TooltipProvider>
            <div className="rounded-md border overflow-x-auto">
              <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer" onClick={() => handleSort('SKU')}>
                    <div className="flex items-center">
                      SKU <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => handleSort('Brand')}>
                    <div className="flex items-center">
                      Brand <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => handleSort('OnHand')}>
                    <div className="flex items-center justify-end">
                      <span>On Hand</span>
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="ml-1 text-xs text-muted-foreground/50 cursor-help">ⓘ</span>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="w-80 p-3 bg-gray-900 text-white border-gray-700">
                          <div className="space-y-2 text-xs">
                            <div className="font-semibold">Inventory Breakdown:</div>
                            <div className="space-y-1">
                              <div>• <strong>Total On-Hand:</strong> Current warehouse stock</div>
                              <div>• <strong>Reserved:</strong> Units allocated to customer orders</div>
                              <div>• <strong>Truly Excess:</strong> Units available to reduce/optimize</div>
                            </div>
                            <div className="pt-2 border-t border-gray-700 italic">
                              Hover over individual cells for SKU-specific breakdown and values.
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => handleSort('MOS')}>
                    <div className="flex items-center justify-end">
                      MOS <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => handleSort('OnOrder')}>
                    <div className="flex items-center justify-end">
                      Production Order <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => handleSort('Gap_12M')}>
                    <div className="flex items-center justify-end">
                      Gap (12 mo) <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right">Demand (3 mo)</TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => handleSort('Unreserved_Value')}>
                    <div className="flex items-center justify-end">
                      <span>Unreserved Value</span>
                      <ArrowUpDown className="ml-1 h-3 w-3" />
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="ml-1 text-xs text-muted-foreground/50 cursor-help">ⓘ</span>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="w-80 p-3 bg-gray-900 text-white border-gray-700">
                          <div className="space-y-2 text-xs">
                            <div className="font-semibold border-b border-gray-700 pb-1">USD Sales Price Method</div>
                            <div>
                              Inventory value is calculated from available quantity and sales price.
                            </div>
                            <div className="space-y-1 pt-2 border-t border-gray-700">
                              <div><strong>Formula:</strong> Available Qty × Sales Price USD</div>
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer" onClick={() => handleSort('Risk_Level')}>
                    <div className="flex items-center">
                      Risk <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center text-muted-foreground py-8">
                      No data available
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedData.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-mono text-xs">{item.SKU}</TableCell>
                      <TableCell className="max-w-xs truncate" title={item.ProductName}>
                        {item.ProductName}
                      </TableCell>
                      <TableCell>{item.Brand}</TableCell>
                      <TableCell className="text-right">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex flex-col items-end gap-1 cursor-help min-w-[90px]">
                              <div className="font-semibold text-sm">
                                {item.Current_OnHand_Qty.toLocaleString()}
                              </div>
                              {item.Current_OnHand_Qty > 0 && (
                                <div className="flex items-center justify-end gap-1.5 w-full">
                                  {item.Reserved_Qty > 0 && (
                                    <div className="flex items-center gap-0.5">
                                      <span className="text-[10px] text-blue-600 font-medium">
                                        {item.Reserved_Qty.toLocaleString()}
                                      </span>
                                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 px-1 py-0 h-3.5 text-[9px] font-semibold">
                                        R
                                      </Badge>
                                    </div>
                                  )}
                                  {item.Available_Qty > 0 && (
                                    <div className="flex items-center gap-0.5">
                                      <span className="text-[10px] text-green-600 font-medium">
                                        {item.Available_Qty.toLocaleString()}
                                      </span>
                                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 px-1 py-0 h-3.5 text-[9px] font-semibold">
                                        E
                                      </Badge>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent side="bottom" className="w-72 p-3 bg-gray-900 text-white border-gray-700">
                            <div className="space-y-2">
                              <div className="font-semibold border-b border-gray-700 pb-1">Inventory Breakdown</div>
                              <div className="space-y-1.5 text-xs">
                                <div className="flex justify-between">
                                  <span className="text-gray-300">Total On-Hand:</span>
                                  <span className="font-medium">{item.Current_OnHand_Qty.toLocaleString()} units</span>
                                </div>
                                <div className="flex justify-between text-blue-300">
                                  <span>Reserved (Orders):</span>
                                  <span className="font-medium">{item.Reserved_Qty.toLocaleString()} units ({item.Pct_Reserved.toFixed(1)}%)</span>
                                </div>
                                <div className="flex justify-between text-green-300">
                                  <span>Truly Excess:</span>
                                  <span className="font-medium">{item.Available_Qty.toLocaleString()} units</span>
                                </div>
                                {item.Ordered_Qty > 0 && (
                                  <div className="flex justify-between text-purple-300 pt-1 border-t border-gray-700">
                                    <span>On Order:</span>
                                    <span className="font-medium">{item.Ordered_Qty.toLocaleString()} units</span>
                                  </div>
                                )}
                                {(item.Reserved_Value_USD > 0 || item.Truly_Excess_Value_USD > 0) && (
                                  <>
                                    <div className="border-t border-gray-700 my-1.5 pt-1.5">
                                      <div className="font-semibold text-gray-300 mb-1">Value Breakdown (USD Sales Price):</div>
                                    </div>
                                    {item.Reserved_Value_USD > 0 && (
                                      <div className="flex justify-between text-blue-300">
                                        <span>Reserved Value:</span>
                                        <span className="font-medium">${item.Reserved_Value_USD.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}</span>
                                      </div>
                                    )}
                                    {item.Truly_Excess_Value_USD > 0 && (
                                      <div className="flex justify-between text-green-300">
                                        <span>Excess Value:</span>
                                        <span className="font-medium">${item.Truly_Excess_Value_USD.toLocaleString(undefined, {minimumFractionDigits: 0, maximumFractionDigits: 0})}</span>
                                      </div>
                                    )}
                                    {item.Unit_Sales_Price_USD > 0 && (
                                      <div className="flex justify-between text-gray-400 text-[10px] pt-1 border-t border-gray-700 mt-1">
                                        <span>Unit Price (Market):</span>
                                        <span>${item.Unit_Sales_Price_USD.toFixed(2)}</span>
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell className="text-right">
                        {item.MOS >= 999 
                          ? '∞' 
                          : `${item.MOS.toFixed(1)} mo`}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.Current_OnOrder_Qty.toLocaleString()}
                      </TableCell>
                      <TableCell className={cn(
                        "text-right font-medium",
                        item.Projected_Backlog_Gap > 0 ? "text-red-600" : "text-green-600"
                      )}>
                        {item.Projected_Backlog_Gap > 0 ? '+' : ''}
                        {item.Projected_Backlog_Gap.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {(
                          (item.Demand_Month_1 || 0) + 
                          (item.Demand_Month_2 || 0) + 
                          (item.Demand_Month_3 || 0)
                        ).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.Calculated_Inventory_Value_USD > 0 ? (
                          <span 
                            className="font-medium text-blue-600 cursor-help" 
                            title={`${item.Current_Available_Qty.toLocaleString()} units × $${item.Unit_Sales_Price_USD.toFixed(2)} = $${item.Calculated_Inventory_Value_USD.toLocaleString()}\n\nUSD Sales Price from MT_SKU_SourceOfTruth (market pricing, not manufacturing cost)`}
                          >
                            ${item.Calculated_Inventory_Value_USD.toLocaleString(undefined, {
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0
                            })}
                          </span>
                        ) : (
                          <span 
                            className="text-gray-400 text-xs cursor-help" 
                            title="Sales pricing data is not available for this SKU."
                          >
                            N/A
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={cn(getRiskColor(item.Risk_Level), "cursor-help")}
                          title={
                            item.Risk_Level === 'CRITICAL' ? 'CRITICAL: Zero inventory with demand in next 3 months. Immediate stockout risk!' :
                            item.Risk_Level === 'HIGH' ? 'HIGH: Inventory coverage less than 1 month. Stockout risk within 30 days.' :
                            item.Risk_Level === 'MEDIUM' ? 'MEDIUM: Demand-fulfillment gap >50 units over 6 months. Monitor capacity.' :
                            'LOW: Adequate inventory and fulfillment capacity. Normal operations.'
                          }
                        >
                          {item.Risk_Level}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          </TooltipProvider>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
                {Math.min(currentPage * itemsPerPage, filteredAndSortedData.length)} of{' '}
                {filteredAndSortedData.length} results
              </p>
              
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                
                <span className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </span>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pareto Analysis Section */}
      <div className="mt-8">
        <ParetoAnalysis brand={brand} category={category} />
      </div>
    </div>
  );
}
