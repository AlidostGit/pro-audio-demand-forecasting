'use client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import KpiCard from './kpi-card';
import { TrendingDown, PackageX, Banknote, Loader2, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { API_BASE } from '@/lib/apiBase';

interface FinancialImpactData {
  marginAtRisk: number;
  inventoryVariancePercent: number;
  cashflowImpact: number;
  metrics: {
    totalSKUs: number;
    outOfStockSKUs: number;
    criticalLowSKUs: number;
    excessInventorySKUs: number;
  };
}

export default function FinancialImpact({ brand, category }: { brand?: string; category?: string }) {
  // Fetch financial impact data from API with brand/category filters
  const { data, isLoading, error } = useQuery<{ data: FinancialImpactData }>({
    queryKey: ['financialImpact', brand, category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (brand && brand !== 'All') params.append('brand', brand);
      if (category && category !== 'All') params.append('category', category);
      
      const url = `${API_BASE}/dashboard/financial-impact${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch financial impact data');
      }
      return response.json();
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Financial Impact</CardTitle>
          <CardDescription>Monetary effects of demand-supply alignment</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading financial data...</span>
        </CardContent>
      </Card>
    );
  }

  if (error || !data?.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Financial Impact</CardTitle>
          <CardDescription>Monetary effects of demand-supply alignment</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>Failed to load financial impact data</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const financialData = data.data;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <CardTitle>Financial Impact</CardTitle>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-4 w-4 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent className="max-w-[400px]">
                <p className="text-sm font-semibold mb-1">Financial Impact Analysis</p>
                <p className="text-sm mb-2">Monetary effects of inventory imbalances based on 90-day sales velocity:</p>
                <ul className="text-sm space-y-1 list-disc list-inside">
                  <li><strong>Margin at Risk:</strong> Lost profit from stockouts</li>
                  <li><strong>Inventory Variance:</strong> Deviation from optimal (30-day) stock levels</li>
                  <li><strong>Cashflow Impact:</strong> Capital tied up in excess inventory (&gt;60 days)</li>
                </ul>
                <p className="text-sm mt-2">All values use USD Sales Price from MT_SKU_SourceOfTruth (market pricing).</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <CardDescription>Monetary effects of demand-supply alignment</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <KpiCard 
                  title="Margin at Risk" 
                  value={`$${(financialData.marginAtRisk / 1000000).toFixed(1)}M`}
                  subtitle={`Driven by ${financialData.metrics.outOfStockSKUs} out-of-stock + ${financialData.metrics.criticalLowSKUs} critical SKUs.`}
                  icon={TrendingDown}
                  iconColor="text-destructive"
                />
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-[400px]">
              <p className="text-sm font-semibold mb-1">Estimated Gross Margin Lost from Inventory Shortages</p>
              <p className="text-sm mb-2">Calculation:</p>
              <ul className="text-sm space-y-1 list-disc list-inside">
                <li>OUT_OF_STOCK items ({financialData.metrics.outOfStockSKUs}): 30 days of lost sales × actual margin</li>
                <li>CRITICAL_LOW items ({financialData.metrics.criticalLowSKUs}): 7 days of potential lost sales × actual margin</li>
                <li>Actual Margin = Sales Price (USD) - Sales Price (market value)</li>
              </ul>
              <p className="text-sm mt-2">Based on 90-day sales velocity and USD Sales Price from MT_SKU_SourceOfTruth.</p>
            </TooltipContent>
          </Tooltip>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <KpiCard 
                  title="Inventory Variance" 
                  value={`${financialData.inventoryVariancePercent > 0 ? '+' : ''}${financialData.inventoryVariancePercent.toFixed(1)}%`}
                  subtitle={financialData.inventoryVariancePercent > 0 
                    ? "Holding more stock than optimal (30 days supply)." 
                    : "Holding less stock than optimal (30 days supply)."}
                  icon={PackageX}
                  iconColor={financialData.inventoryVariancePercent > 0 ? 'text-destructive' : 'text-green-600'}
                />
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-[400px]">
              <p className="text-sm font-semibold mb-1">Percentage Difference: Actual vs Optimal Inventory Value</p>
              <p className="text-sm mb-2">Optimal Inventory = 30 days of supply based on 90-day sales velocity</p>
              <p className="text-sm mb-2">Formula: ((Actual Value - Optimal Value) / Optimal Value) × 100</p>
              <ul className="text-sm space-y-1 list-disc list-inside">
                <li>Positive %: Overstocked (capital tied up in excess inventory)</li>
                <li>Negative %: Understocked (higher risk of stockouts)</li>
                <li>Target Range: -10% to +10% (healthy inventory balance)</li>
              </ul>
              <p className="text-sm mt-2">Uses USD Sales Price from MT_SKU_SourceOfTruth (market value).</p>
            </TooltipContent>
          </Tooltip>
          
          <Tooltip>
            <TooltipTrigger asChild>
              <div>
                <KpiCard 
                  title="Cashflow Impact" 
                  value={`$${(financialData.cashflowImpact / 1000000).toFixed(1)}M`}
                  subtitle={`${financialData.metrics.excessInventorySKUs} SKUs with excess inventory (>60 days supply).`}
                  icon={Banknote}
                  iconColor="text-amber-600"
                />
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-[400px]">
              <p className="text-sm font-semibold mb-1">USD Value of Excess Inventory Beyond 60 Days of Supply</p>
              <p className="text-sm mb-2">Calculation for each SKU with &gt;60 days supply:</p>
              <ul className="text-sm space-y-1 list-disc list-inside mb-2">
                <li>Excess Units = Current Inventory - (Daily Sales Rate × 60)</li>
                <li>USD Value = Excess Units × Sales Price (USD from MT_SKU_SourceOfTruth)</li>
              </ul>
              <p className="text-sm">Currently: {financialData.metrics.excessInventorySKUs} SKUs holding excess inventory. This working capital could be freed up through demand optimization or redeployed to address {financialData.metrics.outOfStockSKUs} out-of-stock items.</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
}
