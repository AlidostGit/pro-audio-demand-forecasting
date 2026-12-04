'use client';

import { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { apiService, DashboardMetrics } from '@/lib/api';
import { format } from 'date-fns';
import { AlertCircle, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

// Import new components
import ForecastQualityGrid from '@/components/dashboard/forecast-quality-grid';
import CustomerImpact from '@/components/dashboard/customer-impact';
import FinancialImpact from '@/components/dashboard/financial-impact';
import HistoricalSalesChart from '@/components/dashboard/historical-sales-chart';
import ForecastProjectionChart from '@/components/dashboard/forecast-projection-chart';
import ForecastAccuracyChart from '@/components/dashboard/forecast-accuracy-chart';
import QuotaCoverage from '@/components/dashboard/quota-coverage';
import OrderStatusCompact from '@/components/dashboard/order-status-compact';
import OrderStatusTrends from '@/components/dashboard/order-status-trends';
import AgedInventoryHeatmap from '@/components/dashboard/aged-inventory-heatmap';
import BackorderDashboard from '@/components/dashboard/backorder-dashboard';
import ForecastOverridesImpact from '@/components/dashboard/forecast-overrides-impact';
import DataQualityScore from '@/components/dashboard/data-quality-score';
import { ActualVsForecastTimeline } from '@/components/dashboard/actual-vs-forecast-timeline';

// Import SKU Drill-Down page component
import SKUDrillDownPage from '@/app/(app)/sku-drilldown/page';
import SubmittedOverridesCard from '@/components/sku-drilldown/submitted-overrides-card';

// Import Live What-If Scenario Planner
import LiveWhatIf from '@/components/dashboard/simulation/live-what-if';

// Import Supply Chain Analytics
import SupplyChainAnalytics from '@/components/dashboard/supply-chain-analytics';

// Import Customer Pulse Card
import { CustomerPulseCard } from '@/components/customer-pulse/customer-pulse-card';

// Placeholder for components we'll create
import DashboardFilters from '@/components/dashboard/dashboard-filters';
import PlaceholderCard from '@/components/dashboard/placeholder-card';
import SkeletonCard from '@/components/dashboard/skeleton-card';

export default function DashboardPage() {
  // State management
  const [mounted, setMounted] = useState(false);
  const [currentDate, setCurrentDate] = useState('');
  
  // Individual loading states for each data source
  const [dashboardData, setDashboardData] = useState<DashboardMetrics | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  
  const [forecastAccuracyData, setForecastAccuracyData] = useState<any>(null);
  const [forecastAccuracyLoading, setForecastAccuracyLoading] = useState(true);
  
  const [qaMetrics, setQaMetrics] = useState<any>(null);
  const [qaMetricsLoading, setQaMetricsLoading] = useState(true);
  
  const [enhancedQualityMetrics, setEnhancedQualityMetrics] = useState<any>(null);
  const [enhancedQualityLoading, setEnhancedQualityLoading] = useState(true);
  
  const [maseComplianceData, setMaseComplianceData] = useState<any>(null);
  const [maseComplianceLoading, setMaseComplianceLoading] = useState(true);
  
  const { toast } = useToast();

  // Filter state
  const [brand, setBrand] = useState('All');
  const [category, setCategory] = useState('All');

  // Sync brand/category to URL query params so SKU Drill-Down can read them
  useEffect(() => {
    if (!mounted) return;
    
    const params = new URLSearchParams(window.location.search);
    let updated = false;
    
    if (brand && brand !== 'All') {
      if (params.get('brand') !== brand) {
        params.set('brand', brand);
        updated = true;
      }
    } else {
      if (params.has('brand')) {
        params.delete('brand');
        updated = true;
      }
    }
    
    if (category && category !== 'All') {
      if (params.get('category') !== category) {
        params.set('category', category);
        updated = true;
      }
    } else {
      if (params.has('category')) {
        params.delete('category');
        updated = true;
      }
    }
    
    if (updated) {
      const newUrl = params.toString() ? `${window.location.pathname}?${params.toString()}` : window.location.pathname;
      window.history.replaceState({}, '', newUrl);
    }
  }, [brand, category, mounted]);

  // Mount and initial data fetch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      setCurrentDate(format(new Date(), "EEEE, MMMM do, yyyy"));
      // DISABLED: fetchAllData() - old APIs incompatible with V7.1
      // New components (ForecastProjectionChart, HistoricalSalesChart) fetch their own data
      console.log('✅ Dashboard mounted - new components will fetch V7.1 data independently');
    }
  }, [mounted]);

  // API calls to fetch dashboard data - TEMPORARILY DISABLED (old APIs incompatible with V7.1 table structure)
  const fetchDashboardMetrics = async () => {
    try {
      setDashboardLoading(true);
      setDashboardError(null);
      console.log('⚠️ Dashboard metrics fetch DISABLED - old API incompatible with V7.1');
      
      // DISABLED: const dashboardMetrics = await apiService.getDashboardMetrics();
      // Using mock data temporarily
      setDashboardData(null);
    } catch (err: any) {
      console.error('Dashboard metrics fetch error:', err);
      const errorMessage = err.message || 'Failed to load dashboard metrics';
      setDashboardError(errorMessage);
    } finally {
      setDashboardLoading(false);
    }
  };

  const fetchEnhancedQualityMetrics = async () => {
    try {
      setEnhancedQualityLoading(true);
      console.log('⚠️ Enhanced quality metrics fetch DISABLED - old API incompatible with V7.1');
      
      // DISABLED: const enhancedQuality = await apiService.getEnhancedQualityMetrics();
      setEnhancedQualityMetrics(null);
    } catch (err: any) {
      console.warn('Enhanced quality metrics fetch failed:', err);
      setEnhancedQualityMetrics(null);
    } finally {
      setEnhancedQualityLoading(false);
    }
  };

  const fetchForecastAccuracy = async () => {
    try {
      setForecastAccuracyLoading(true);
      console.log('⚠️ Forecast accuracy fetch DISABLED - old API incompatible with V7.1');
      
      // DISABLED: const accuracyMetrics = await apiService.getForecastAccuracyMetrics();
      setForecastAccuracyData(null);
    } catch (err: any) {
      console.warn('Forecast accuracy fetch failed:', err);
      setForecastAccuracyData(null);
    } finally {
      setForecastAccuracyLoading(false);
    }
  };

  const fetchQAMetrics = async () => {
    try {
      setQaMetricsLoading(true);
      console.log('⚠️ QA metrics fetch DISABLED - old API incompatible with V7.1');
      
      // DISABLED: const qaMetricsData = await apiService.getForecastSummary(false);
      setQaMetrics(null);
    } catch (err: any) {
      console.warn('QA metrics fetch failed:', err);
      setQaMetrics(null);
    } finally {
      setQaMetricsLoading(false);
    }
  };

  const fetchMaseCompliance = async () => {
    try {
      setMaseComplianceLoading(true);
      console.log('[MASE] Fetching MASE compliance metrics from /api/dashboard/mase-compliance...');
      
      const maseData = await apiService.getMaseCompliance();
      console.log('[MASE] MASE compliance data received:', maseData);
      console.log('[MASE] Overall compliance:', maseData?.overall?.compliance_percentage);
      setMaseComplianceData(maseData);
    } catch (err: any) {
      console.error('[MASE] MASE compliance fetch FAILED:', err);
      console.error('[MASE] Error details:', err.message);
      setMaseComplianceData(null);
      
      // Show error toast
      toast({
        title: 'Warning: MASE Data Unavailable',
        description: `Failed to load MASE compliance metrics: ${err.message}`,
        variant: 'destructive',
      });
    } finally {
      setMaseComplianceLoading(false);
    }
  };

  const fetchAllData = () => {
    // Fetch all APIs independently - no blocking!
    fetchDashboardMetrics();
    fetchEnhancedQualityMetrics();
    fetchForecastAccuracy();
    fetchQAMetrics();
    fetchMaseCompliance(); // NEW: Fetch MASE compliance
  };

  const handleRefresh = () => {
    fetchAllData();
  };

  const retryDashboardMetrics = () => {
    fetchDashboardMetrics();
  };

  // Show minimal loading only on initial mount
  if (!mounted) {
    return (
      <div className="flex h-screen items-center justify-center bg-muted/20">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Initializing dashboard...</p>
        </div>
      </div>
    );
  }

  // DISABLED: Error screen for old API failures
  // New components handle their own errors gracefully
  // if (dashboardError && !dashboardData && !dashboardLoading) {
  //   return <div>Error screen...</div>
  // }

  return (
    <div className="flex h-screen flex-col">
      {/* Header - Compact with refresh only */}
      <header className="flex h-16 shrink-0 items-center justify-between border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-lg font-semibold">Executive Dashboard</h1>
            <p className="text-xs text-muted-foreground">{currentDate}</p>
          </div>
          {/* DISABLED: Old execution timestamp - components now fetch independently */}
          {/* {dashboardData?.execution_info?.execution_timestamp_utc && (...)} */}
        </div>
        <div className="flex items-center gap-3">
          {/* Dashboard Filters */}
          <DashboardFilters 
            brand={brand} 
            setBrand={setBrand} 
            category={category} 
            setCategory={setCategory} 
          />
          
          <Button onClick={handleRefresh} variant="outline" size="sm" className="shadow-sm">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </header>

      {/* Main content with tabs */}
      <main className="flex-1 overflow-auto bg-muted/20 p-6">
        {/* Low Accuracy Warning Banner */}
        {forecastAccuracyData && (
          (() => {
            const accuracy = forecastAccuracyData.mape != null ? 100 - forecastAccuracyData.mape : null;
            if (accuracy != null && accuracy < 20) {
              return (
                <Alert variant="destructive" className="mb-6">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>Low Forecast Accuracy Warning</AlertTitle>
                  <AlertDescription>
                    Current forecast accuracy is {accuracy.toFixed(1)}% (MAPE: {forecastAccuracyData.mape.toFixed(1)}%). 
                    Use forecasts with caution. Manual review recommended for critical SKUs.
                    <Badge variant="destructive" className="ml-2">Critical</Badge>
                  </AlertDescription>
                </Alert>
              );
            }
            return null;
          })()
        )}
        
        <Tabs defaultValue="executive" className="flex h-full flex-col">
          <TabsList className="shrink-0 mb-6">
            <TabsTrigger value="executive">Governance, Commercial</TabsTrigger>
            <TabsTrigger value="planner">Partner Relationship</TabsTrigger>
            <TooltipProvider>
              <TabsTrigger value="supply-chain">
                Supply Chain
              </TabsTrigger>
            </TooltipProvider>
          </TabsList>
          
          {/* Executive Insights Tab */}
          <TabsContent value="executive" className="flex-1 overflow-y-auto mt-4">
            <section className="space-y-6">
              
              {/* Forecast Quality Grid - 4-card grid (full width with internal responsive grid) */}
              <ForecastQualityGrid brand={brand} category={category} />

              {/* Customer Impact & Financial Impact - Side by side */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-6 xl:gap-8">
                <CustomerImpact brand={brand} category={category} />
                <FinancialImpact brand={brand} category={category} />
              </div>

              {/* Order Status Trends & Crisis Detection - Full width */}
              <OrderStatusTrends brand={brand} category={category} />

              {/* Historical Sales & Forecast Projection - Side by side */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-6 xl:gap-8">
                <div>
                  {/* Historical Sales Performance - Self-fetching */}
                  <HistoricalSalesChart brand={brand} category={category} />
                </div>
                
                <div>
                  {/* 12-Month Forecast Projection - Demand vs Fulfillment */}
                  <ForecastProjectionChart brand={brand} category={category} />
                </div>
              </div>

              {/* Forecast vs Actual - Full width with dual modes */}
              {/* DISABLED: Forecast accuracy calculation is invalid - compares past actuals vs future forecasts */}
              {/* <ForecastAccuracyChart brand={brand} category={category} /> */}
              
              {/* Actual vs Forecast Timeline - Full width */}
              <ActualVsForecastTimeline 
                brand={brand !== 'All' ? brand : undefined}
                category={category !== 'All' ? category : undefined}
                metric="units"
              />
              
              {/* Quota Coverage & Order Status - Side by side */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-6 xl:gap-8">
                <QuotaCoverage brand={brand} category={category} />
                <OrderStatusCompact brand={brand} category={category} />
              </div>

              {/* Backorder Operations Dashboard - Full width */}
              <BackorderDashboard brand={brand} category={category} />

              {/* Aged Inventory Heatmap - Full width */}
              <AgedInventoryHeatmap brand={brand} category={category} />

              {/* Forecast Overrides Impact - Full width */}
              <ForecastOverridesImpact brand={brand} category={category} />
            </section>
          </TabsContent>

          {/* Partner Relationship Tab */}
          <TabsContent value="planner" className="flex-1 overflow-auto mt-4">
            <section className="w-full space-y-6">
              {/* SKU Drill-Down Component - Full Width */}
              <SKUDrillDownPage />
              
              {/* Submitted Overrides Card - Full Width */}
              <SubmittedOverridesCard brand={brand} category={category} />
              
              {/* Customer Pulse Card - Full Width */}
              <CustomerPulseCard brand={brand} category={category} />
              
              {/* Live What-If Scenario Planner - Disabled */}
              <TooltipProvider>
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <div className="opacity-30 pointer-events-none relative">
                      <div className="absolute inset-0 bg-gray-100 bg-opacity-50 z-10 cursor-not-allowed rounded-lg" />
                      <LiveWhatIf />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="bg-gray-900 text-white px-3 py-2">
                    <p>No data available for this card</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </section>
          </TabsContent>

          {/* Supply Chain Tab */}
          <TabsContent value="supply-chain" className="mt-4 flex-1">
            <SupplyChainAnalytics brand={brand} category={category} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
