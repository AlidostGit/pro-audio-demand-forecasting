'use client';

import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { extendedApiService, type ForecastTimeSeriesResponse, type FlaggedForecastSKU } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AlertCircle, Download, Search, TrendingUp, TrendingDown, Activity, BarChart3, Info, Package } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip as ChartTooltip,
  Legend,
  Filler,
  ChartOptions
} from 'chart.js';
import { Line } from 'react-chartjs-2';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  ChartTooltip,
  Legend,
  Filler
);

// Helper function to get AlertLevel badge with explanation
function getAlertLevelBadge(alertLevel: string) {
  const alertConfig = {
    'STABLE': { 
      color: 'bg-green-100 text-green-800 border-green-300', 
      label: 'STABLE',
      tooltip: 'No operational alerts - Inventory OK, No critical backorders'
    },
    'LOW': { 
      color: 'bg-yellow-100 text-yellow-800 border-yellow-300', 
      label: 'LOW',
      tooltip: 'Minor concerns - Low inventory or capacity warnings'
    },
    'MEDIUM': { 
      color: 'bg-orange-100 text-orange-800 border-orange-300', 
      label: 'MEDIUM',
      tooltip: 'Moderate issues - Inventory shortages or capacity constraints'
    },
    'HIGH': { 
      color: 'bg-red-100 text-red-700 border-red-300', 
      label: 'HIGH',
      tooltip: 'Urgent attention needed - Critical capacity issues'
    },
    'CRITICAL': { 
      color: 'bg-red-200 text-red-900 border-red-400 font-semibold', 
      label: 'CRITICAL',
      tooltip: 'Severe operational issues - Immediate action required'
    },
    'NO_DATA': { 
      color: 'bg-gray-100 text-gray-800 border-gray-300', 
      label: 'NO DATA',
      tooltip: 'Insufficient data for reliable alert assessment'
    }
  };

  const config = alertConfig[alertLevel as keyof typeof alertConfig] || alertConfig['STABLE'];
  
  return (
    <TooltipProvider>
      <Tooltip delayDuration={300}>
        <TooltipTrigger asChild>
          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${config.color} cursor-help`}>
            {config.label}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-[280px] z-[100] whitespace-normal break-words" sideOffset={8}>
          <p className="font-semibold mb-1">Operational Status</p>
          <p className="text-sm leading-relaxed">{config.tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Helper function to get IsUnstable badge with explanation
function getCapacityBadge(isUnstable: boolean) {
  if (isUnstable) {
    return (
      <TooltipProvider>
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-amber-100 text-amber-800 border-amber-300 cursor-help">
              CAPACITY GAP
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-[280px] z-[100] whitespace-normal break-words" sideOffset={8}>
            <p className="font-semibold mb-1">Capacity Planning Alert</p>
            <p className="text-sm leading-relaxed">Demand exceeds fulfillment capacity. Backlog will grow over time.</p>
            <p className="text-xs mt-1 text-muted-foreground">Utilization &lt; 100%</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  } else {
    return (
      <TooltipProvider>
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 bg-blue-50 text-blue-700 border-blue-200 cursor-help">
              CAPACITY OK
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-[280px] z-[100] whitespace-normal break-words" sideOffset={8}>
            <p className="font-semibold mb-1">Capacity Sufficient</p>
            <p className="text-sm leading-relaxed">Fulfillment capacity meets or exceeds demand.</p>
            <p className="text-xs mt-1 text-muted-foreground">Utilization ≥ 100%</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }
}

export default function ForecastAnalysisPage() {
  // Data states - removed as we'll use React Query
  const [downloading, setDownloading] = useState(false);
  
  // SKU chart states
  const [skuChartData, setSKUChartData] = useState<any>(null);
  const [loadingChart, setLoadingChart] = useState(false);
  const [selectedSKU, setSelectedSKU] = useState<string | null>(null);

  // Page-level filters
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tierFilter, setTierFilter] = useState<string>('all');
  const [alertLevelFilter, setAlertLevelFilter] = useState<string>('all');
  const [capacityFilter, setCapacityFilter] = useState<string>('all');
  const [skuSearchFilter, setSkuSearchFilter] = useState<string>('');
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);

  // React Query: Load available brands with cache
  const { data: availableBrands = [], isLoading: loadingBrands } = useQuery({
    queryKey: ['forecast-brands'],
    queryFn: () => extendedApiService.getBrands(),
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 5 * 60 * 1000, // 5 minutes
  });

  // React Query: Load available categories (cascading - depends on brand) with cache
  const { data: availableCategories = [], isLoading: loadingCategories } = useQuery({
    queryKey: ['forecast-categories', brandFilter],
    queryFn: () => extendedApiService.getCategories(brandFilter !== 'all' ? brandFilter : undefined),
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 5 * 60 * 1000, // 5 minutes
  });

  // React Query: Load forecast time series data with cache
  const { 
    data: timeSeriesData = null, 
    isLoading: loadingTimeSeries,
    error: timeSeriesError,
    refetch: refetchTimeSeries
  } = useQuery({
    queryKey: ['forecast-time-series', brandFilter, categoryFilter],
    queryFn: () => extendedApiService.getForecastTimeSeries({
      brand: brandFilter !== 'all' ? brandFilter : undefined,
      category: categoryFilter !== 'all' ? categoryFilter : undefined,
    }),
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 5 * 60 * 1000, // 5 minutes
  });

  // React Query: Load flagged SKUs with cache
  const { 
    data: flaggedSKUs = [], 
    isLoading: loadingFlagged,
    error: flaggedError,
    refetch: refetchFlagged
  } = useQuery({
    queryKey: ['forecast-flagged-skus', brandFilter, categoryFilter],
    queryFn: () => extendedApiService.getFlaggedForecastSKUs({
      brand: brandFilter !== 'all' ? brandFilter : undefined,
    }),
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 5 * 60 * 1000, // 5 minutes
  });

  // Combine loading states
  const loading = loadingTimeSeries || loadingFlagged;
  const error = timeSeriesError || flaggedError;
  const errorMessage = error ? (error as Error).message || 'Failed to load forecast data' : null;

  // Reset category when brand changes (cascading behavior)
  useEffect(() => {
    if (brandFilter && availableCategories.length > 0) {
      const categoryExists = availableCategories.includes(categoryFilter);
      if (!categoryExists && categoryFilter !== 'all') {
        setCategoryFilter('all');
      }
    }
  }, [brandFilter, availableCategories, categoryFilter]);

  // Load SKU-specific chart data
  const loadSKUChart = async (sku: string) => {
    try {
      setLoadingChart(true);
      setSelectedSKU(sku);
      const data = await extendedApiService.getSKUChartData(sku);
      setSKUChartData(data);
    } catch (err: any) {
      console.error('Error loading SKU chart:', err);
      setSKUChartData(null);
    } finally {
      setLoadingChart(false);
    }
  };

  // Download full forecast data
  const handleDownload = async (forecastType: 'both' | 'demand' | 'fulfillment') => {
    try {
      setDownloading(true);
      const filters = {
        brand: brandFilter !== 'all' ? brandFilter : undefined,
        category: categoryFilter !== 'all' ? categoryFilter : undefined,
        forecast_type: forecastType,
      };
      
      await extendedApiService.downloadForecastData(filters);
    } catch (err: any) {
      console.error('Error downloading forecast data:', err);
      alert('Failed to download forecast data: ' + err.message);
    } finally {
      setDownloading(false);
    }
  };

  // Chart: Demand vs Fulfillment (without Backlog to enable proper comparison)
  const demandFulfillmentChartData = timeSeriesData?.forecastSeries?.length ? {
    labels: timeSeriesData.forecastSeries.map(d => {
      // Format as "2025-12" (Year-Month) matching the production forecast format
      if (d.monthDate) {
        const date = new Date(d.monthDate);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }
      return `Month ${d.forecastMonth}`;
    }),
    datasets: [
      {
        label: 'Demand Forecast',
        data: timeSeriesData.forecastSeries.map(d => d.totalDemandForecast),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true,
      },
      {
        label: 'Fulfillment Forecast',
        data: timeSeriesData.forecastSeries.map(d => d.totalFulfillmentForecast),
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  } : null;

  // Chart: Backlog Projection (separate chart due to different scale)
  const backlogChartData = timeSeriesData?.forecastSeries?.length ? {
    labels: timeSeriesData.forecastSeries.map(d => {
      if (d.monthDate) {
        const date = new Date(d.monthDate);
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }
      return `Month ${d.forecastMonth}`;
    }),
    datasets: [
      {
        label: 'Backlog Projection',
        data: timeSeriesData.forecastSeries.map(d => d.totalBacklogProjection),
        borderColor: 'rgb(239, 68, 68)',
        backgroundColor: 'rgba(239, 68, 68, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  } : null;

  // Chart: Historical Sales Comparison (INCLUDING current month)
  const historicalChartData = timeSeriesData?.historicalSeries?.length ? {
    labels: timeSeriesData.historicalSeries.map(d => 
      `${d.salesYear}-${String(d.salesMonth).padStart(2, '0')}`
    ),
    datasets: [
      {
        label: 'Actual Sales',
        data: timeSeriesData.historicalSeries.map(d => d.totalActualSales),
        borderColor: 'rgb(107, 114, 128)',
        backgroundColor: 'rgba(107, 114, 128, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  } : null;

  // Chart: Historical Backorders (Last 12 Months)
  const historicalBackordersChartData = timeSeriesData?.backorderSeries?.length ? {
    labels: timeSeriesData.backorderSeries.map(d => 
      `${d.salesYear}-${String(d.salesMonth).padStart(2, '0')}`
    ),
    datasets: [
      {
        label: 'Backorder Quantity',
        data: timeSeriesData.backorderSeries.map(d => d.totalBackorderQty),
        borderColor: 'rgb(249, 115, 22)',
        backgroundColor: 'rgba(249, 115, 22, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  } : null;

  const chartOptions: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value) {
            return value.toLocaleString();
          }
        }
      }
    },
  };

  // Flag reason badge styling
  const getFlagBadge = (flagReason: string) => {
    const colors: Record<string, string> = {
      'CRITICAL_ALERT': 'bg-red-100 text-red-800 border-red-300',
      'SYSTEM_UNSTABLE': 'bg-orange-100 text-orange-800 border-orange-300',
      'HIGH_UTILIZATION': 'bg-yellow-100 text-yellow-800 border-yellow-300',
      'LOW_FULFILLMENT_RATE': 'bg-purple-100 text-purple-800 border-purple-300',
      'LARGE_CAPACITY_GAP': 'bg-pink-100 text-pink-800 border-pink-300',
      'LOW_INVENTORY': 'bg-blue-100 text-blue-800 border-blue-300',
      'HIGH_BACKORDERS': 'bg-indigo-100 text-indigo-800 border-indigo-300',
      'OK': 'bg-green-100 text-green-800 border-green-300',
    };

    return (
      <Badge variant="outline" className={`${colors[flagReason] || 'bg-gray-100'} text-xs px-1 py-0`}>
        {flagReason === 'OK' ? '✓ OK' : flagReason.replace(/_/g, ' ')}
      </Badge>
    );
  };

  // Data quality badge with tooltip explanation
  const getDataQualityBadge = (quality: string) => {
    const colors: Record<string, string> = {
      'EXCELLENT': 'bg-green-100 text-green-800 border-green-200',
      'GOOD': 'bg-blue-100 text-blue-800 border-blue-200',
      'FAIR': 'bg-yellow-100 text-yellow-800 border-yellow-200',
      'POOR': 'bg-red-100 text-red-800 border-red-200',
      'INSUFFICIENT': 'bg-red-100 text-red-800 border-red-200',
    };
    
    const tooltips: Record<string, string> = {
      'EXCELLENT': 'High data quality: Sufficient historical data, high confidence',
      'GOOD': 'Good data quality: Adequate historical data, good confidence',
      'FAIR': 'Fair data quality: Limited historical data, moderate confidence',
      'POOR': 'Poor data quality: Insufficient historical data, low confidence',
      'INSUFFICIENT': 'Insufficient data: Minimal historical data, low confidence',
    };

    return (
      <TooltipProvider>
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <Badge 
              className={`${colors[quality] || 'bg-gray-100 text-gray-800'} text-xs px-2 py-0.5 cursor-help border`}
            >
              {quality}
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="top" className="max-w-[280px] z-[100] whitespace-normal break-words" sideOffset={8}>
            <p className="text-sm leading-relaxed">{tooltips[quality] || quality}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  };

  // Client-side filtering for flagged SKUs table
  const filteredSKUs = flaggedSKUs.filter(sku => {
    if (tierFilter !== 'all' && sku.tier !== tierFilter) return false;
    if (alertLevelFilter !== 'all' && sku.alertLevel !== alertLevelFilter) return false;
    if (capacityFilter === 'Capacity OK' && sku.isUnstable !== false) return false;
    if (capacityFilter === 'Capacity Gap' && sku.isUnstable !== true) return false;
    if (skuSearchFilter && !sku.sku.toLowerCase().includes(skuSearchFilter.toLowerCase())) return false;
    return true;
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredSKUs.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedSKUs = filteredSKUs.slice(startIndex, endIndex);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [tierFilter, alertLevelFilter, capacityFilter, skuSearchFilter]);

  return (
    <div className="space-y-6 w-full">
      {/* Header with Download Dropdown */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        <div className="flex-1 min-w-0">
          <h1 className="text-3xl font-bold tracking-tight">Forecast Analysis</h1>
          <p className="text-muted-foreground text-sm">
            Dual forecast projections with historical comparison and system-flagged SKUs
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                size="lg" 
                disabled={downloading}
                className="shrink-0 w-full lg:w-auto"
              >
                <Download className="w-4 h-4 mr-2 shrink-0" />
                {downloading ? 'Downloading...' : 'Download Data'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem 
                onClick={() => handleDownload('both')}
                disabled={downloading}
              >
                Download Both Forecasts
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => handleDownload('demand')}
                disabled={downloading}
              >
                Download Demand Forecast
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => handleDownload('fulfillment')}
                disabled={downloading}
              >
                Download Fulfillment Forecast
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Page-Level Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="w-5 h-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Brand Filter */}
            <Select value={brandFilter} onValueChange={setBrandFilter} disabled={loadingBrands}>
              <SelectTrigger>
                <SelectValue placeholder="Select brand..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Brands</SelectItem>
                {availableBrands.map((brand) => (
                  <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Category Filter (Cascading - depends on brand) */}
            <Select value={categoryFilter} onValueChange={setCategoryFilter} disabled={loadingCategories}>
              <SelectTrigger>
                <SelectValue placeholder="Select category..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {availableCategories.map((category) => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading forecast data...</p>
          </div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center py-12">
          <div className="text-center text-red-600">
            <AlertCircle className="w-12 h-12 mx-auto mb-4" />
            <p className="font-medium">{errorMessage}</p>
            <Button variant="outline" onClick={() => { refetchTimeSeries(); refetchFlagged(); }} className="mt-4">
              Retry
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Row 1: Demand vs Fulfillment and Historical Sales */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Demand vs Fulfillment Chart */}
            <Card className="min-w-0 w-full overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 flex-wrap">
                  <Activity className="w-5 h-5" />
                  Demand vs Fulfillment Forecast (Next 12 Months)
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Compare demand and fulfillment projections on same scale
                </p>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {demandFulfillmentChartData && (
                    <Line data={demandFulfillmentChartData} options={chartOptions} />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Historical Sales Chart */}
            <Card className="min-w-0 w-full overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 flex-wrap">
                  <TrendingUp className="w-5 h-5" />
                  Historical Sales (Last 12 Months + Current)
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Actual delivered sales (Status 3 only) by receipt date
                </p>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {historicalChartData && (
                    <Line data={historicalChartData} options={chartOptions} />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Row 2: Backlog Projection and Historical Backorders */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Backlog Projection Chart */}
            <Card className="min-w-0 w-full overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 flex-wrap">
                  <TrendingDown className="w-5 h-5" />
                  Backlog Projection (Next 12 Months)
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Accumulated backlog forecast trend
                </p>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {backlogChartData && (
                    <Line data={backlogChartData} options={chartOptions} />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Historical Backorders Chart */}
            <Card className="min-w-0 w-full overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 flex-wrap">
                  <AlertCircle className="w-5 h-5" />
                  Historical Backorders (Last 12 Months)
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Actual backorder quantities over time
                </p>
              </CardHeader>
              <CardContent>
                <div className="h-80">
                  {historicalBackordersChartData && (
                    <Line data={historicalBackordersChartData} options={chartOptions} />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Forecast SKUs Analysis Table */}
          <Card className="overflow-hidden w-full max-w-full">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Forecast SKU Analysis</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">
                    Showing {startIndex + 1}-{Math.min(endIndex, filteredSKUs.length)} of {filteredSKUs.length} forecast SKUs (flagged and OK)
                  </p>
                </div>
              </div>
              
              {/* Table Filters */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
                {/* SKU Search Input */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="text"
                    placeholder="Search SKU..."
                    value={skuSearchFilter}
                    onChange={(e) => setSkuSearchFilter(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <Select value={tierFilter} onValueChange={setTierFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Tiers" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Tiers</SelectItem>
                    <SelectItem value="Flagship">Flagship</SelectItem>
                    <SelectItem value="Core">Core</SelectItem>
                    <SelectItem value="Longtail">Longtail</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={alertLevelFilter} onValueChange={setAlertLevelFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Alert Level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Alert Levels</SelectItem>
                    <SelectItem value="STABLE">✓ STABLE</SelectItem>
                    <SelectItem value="LOW">LOW</SelectItem>
                    <SelectItem value="MEDIUM">MEDIUM</SelectItem>
                    <SelectItem value="HIGH">HIGH</SelectItem>
                    <SelectItem value="CRITICAL">CRITICAL</SelectItem>
                    <SelectItem value="NO_DATA">NO_DATA</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={capacityFilter} onValueChange={setCapacityFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Capacity Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Capacity Status</SelectItem>
                    <SelectItem value="Capacity OK">✓ Capacity OK</SelectItem>
                    <SelectItem value="Capacity Gap">⚠ Capacity Gap</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Items per page selector */}
              <div className="mt-4">
                <Select value={itemsPerPage.toString()} onValueChange={(val) => setItemsPerPage(Number(val))}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Items per page" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="10">10 per page</SelectItem>
                    <SelectItem value="20">20 per page</SelectItem>
                    <SelectItem value="50">50 per page</SelectItem>
                    <SelectItem value="100">100 per page</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              {filteredSKUs.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <p className="font-medium">No forecast SKUs found with current filters</p>
                  <p className="text-sm mt-2">Try adjusting your filter criteria</p>
                </div>
              ) : (
                <>
                  {/* Fixed scrollable container - single wrapper for both horizontal and vertical scroll */}
                  <div className="border rounded-md overflow-auto max-h-[700px] relative">
                    <table className="w-full caption-bottom text-sm" style={{ minWidth: '900px' }}>
                      <thead className="sticky top-0 bg-card z-10 border-b shadow-sm [&_tr]:border-b">
                        <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                              <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground w-[120px] whitespace-nowrap text-xs">SKU</th>
                              <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground w-[140px] whitespace-nowrap text-xs">Product</th>
                              <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground w-[60px] whitespace-nowrap text-xs">Tier</th>
                              <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground w-[95px] whitespace-nowrap text-xs">
                                <TooltipProvider>
                                  <Tooltip delayDuration={300}>
                                    <TooltipTrigger className="flex items-center gap-1 cursor-help">
                                      Alert Status
                                      <Info className="h-3 w-3" />
                                    </TooltipTrigger>
                                    <TooltipContent 
                                      side="bottom" 
                                      className="max-w-[320px] z-[100] whitespace-normal break-words" 
                                      sideOffset={10}
                                      align="start"
                                    >
                                      <p className="font-semibold mb-1">Operational Alert Level</p>
                                      <p className="text-sm leading-relaxed">Current operational status based on inventory, backorders, and capacity</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </th>
                              <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground w-[105px] whitespace-nowrap text-xs">
                                <TooltipProvider>
                                  <Tooltip delayDuration={300}>
                                    <TooltipTrigger className="flex items-center gap-1 cursor-help">
                                      Capacity Status
                                      <Info className="h-3 w-3" />
                                    </TooltipTrigger>
                                    <TooltipContent 
                                      side="bottom" 
                                      className="max-w-[320px] z-[100] whitespace-normal break-words" 
                                      sideOffset={10}
                                      align="start"
                                    >
                                      <p className="font-semibold mb-1">Capacity Planning Indicator</p>
                                      <p className="text-sm leading-relaxed">Whether fulfillment capacity can meet forecasted demand</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              </th>
                              <th className="h-10 px-2 text-right align-middle font-medium text-muted-foreground w-[90px] whitespace-nowrap text-xs">Demand (12M)</th>
                              <th className="h-10 px-2 text-right align-middle font-medium text-muted-foreground w-[95px] whitespace-nowrap text-xs">Fulfillment (12M)</th>
                              <th className="h-10 px-2 text-right align-middle font-medium text-muted-foreground w-[70px] whitespace-nowrap text-xs">Gap</th>
                              <th className="h-10 px-2 text-right align-middle font-medium text-muted-foreground w-[70px] whitespace-nowrap text-xs">Fulfill %</th>
                              <th className="h-10 px-2 text-right align-middle font-medium text-muted-foreground w-[70px] whitespace-nowrap text-xs">On Hand</th>
                              <th className="h-10 px-2 text-right align-middle font-medium text-muted-foreground w-[75px] whitespace-nowrap text-xs">Reserved %</th>
                              <th className="h-10 px-2 text-right align-middle font-medium text-muted-foreground w-[75px] whitespace-nowrap text-xs">Available</th>
                              <th className="h-10 px-2 text-right align-middle font-medium text-muted-foreground w-[80px] whitespace-nowrap text-xs">Coverage</th>
                              <th className="h-10 px-2 text-right align-middle font-medium text-muted-foreground w-[80px] whitespace-nowrap text-xs">Backorders</th>
                              <th className="h-10 px-2 text-left align-middle font-medium text-muted-foreground w-[95px] whitespace-nowrap text-xs">Data Quality</th>
                              <th className="h-10 px-2 text-center align-middle font-medium text-muted-foreground w-[60px] whitespace-nowrap text-xs">Chart</th>
                            </tr>
                          </thead>
                    <tbody className="[&_tr:last-child]:border-0">
                      {paginatedSKUs.map((sku) => (
                        <tr key={sku.sku} className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                          <td className="p-2 align-middle font-mono text-xs whitespace-nowrap">{sku.sku}</td>
                          <td className="p-2 align-middle text-xs truncate max-w-[140px]" title={sku.productName}>{sku.productName}</td>
                          <td className="p-2 align-middle whitespace-nowrap text-xs">
                            <Badge variant="outline" className="text-xs px-1 py-0">{sku.tier}</Badge>
                          </td>
                          <td className="p-2 align-middle whitespace-nowrap text-xs">
                            {getAlertLevelBadge(sku.alertLevel || 'STABLE')}
                          </td>
                          <td className="p-2 align-middle whitespace-nowrap text-xs">
                            {getCapacityBadge(sku.isUnstable || false)}
                          </td>
                          <td className="p-2 align-middle text-right font-medium whitespace-nowrap text-xs">
                            {sku.demandForecast12M.toLocaleString()}
                          </td>
                          <td className="p-2 align-middle text-right font-medium whitespace-nowrap text-xs">
                            {sku.fulfillmentForecast12M.toLocaleString()}
                          </td>
                          <td className="p-2 align-middle text-right whitespace-nowrap text-xs">
                            <span className={sku.fulfillmentGap12M > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>
                              {sku.fulfillmentGap12M.toLocaleString()}
                            </span>
                          </td>
                          <td className="p-2 align-middle text-right whitespace-nowrap text-xs">
                            <span className={sku.avgFulfillmentRate < 70 ? 'text-red-600 font-medium' : 'text-green-600'}>
                              {sku.avgFulfillmentRate.toFixed(1)}%
                            </span>
                          </td>
                          <td className="p-2 align-middle text-right whitespace-nowrap text-xs">
                            <span className={sku.onHandQty === 0 ? 'text-red-600 font-bold' : ''}>
                              {sku.onHandQty.toLocaleString()}
                            </span>
                          </td>
                          <td className="p-2 align-middle text-right whitespace-nowrap text-xs">
                            {sku.reservedPct > 0 ? (
                              <Badge 
                                variant="outline" 
                                className={`text-xs px-1.5 py-0 ${
                                  sku.reservedPct > 50 
                                    ? 'bg-orange-100 text-orange-800 border-orange-300' 
                                    : sku.reservedPct > 30
                                    ? 'bg-yellow-100 text-yellow-800 border-yellow-300'
                                    : 'bg-blue-100 text-blue-800 border-blue-300'
                                }`}
                              >
                                {sku.reservedPct.toFixed(1)}%
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">0%</span>
                            )}
                          </td>
                          <td className="p-2 align-middle text-right whitespace-nowrap text-xs">
                            <span className={sku.availableQty <= 0 ? 'text-red-600 font-bold' : 'text-green-600 font-medium'}>
                              {sku.availableQty.toLocaleString()}
                            </span>
                          </td>
                          <td className="p-2 align-middle text-right whitespace-nowrap text-xs">
                            {sku.coverageMonths < 999 ? (
                              <span className={
                                sku.coverageMonths < 3 
                                  ? 'text-red-600 font-bold' 
                                  : sku.coverageMonths < 6
                                  ? 'text-orange-600 font-medium'
                                  : sku.coverageMonths > 18
                                  ? 'text-orange-600 font-medium'
                                  : 'text-green-600'
                              }>
                                {sku.coverageMonths.toFixed(1)}mo
                              </span>
                            ) : (
                              <span className="text-muted-foreground">N/A</span>
                            )}
                          </td>
                          <td className="p-2 align-middle text-right whitespace-nowrap text-xs">
                            <span className={sku.backorderQty > 0 ? 'text-orange-600 font-medium' : 'text-muted-foreground'}>
                              {sku.backorderQty.toLocaleString()}
                            </span>
                          </td>
                          <td className="p-2 align-middle text-xs py-2">
                            {getDataQualityBadge(sku.dataQuality)}
                          </td>
                          <td className="p-2 align-middle text-center whitespace-nowrap">
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button 
                                  variant="outline" 
                                  size="sm" 
                                  className="text-xs py-0.5 px-1.5 h-6"
                                  onClick={() => loadSKUChart(sku.sku)}
                                >
                                  <BarChart3 className="h-3 w-3" />
                                </Button>
                              </PopoverTrigger>
                              <PopoverContent 
                                className="w-[900px]"
                                collisionPadding={20}
                              >
                                <div className="space-y-4">
                                  <div>
                                    <h4 className="font-medium leading-none">Forecast vs Historical Sales for {sku.sku}</h4>
                                    <p className="text-sm text-muted-foreground mt-2">
                                      Compare 12-month forecast with past 12 months of actual sales
                                    </p>
                                    <div className="grid grid-cols-2 gap-4 mt-3 text-sm">
                                      <div>
                                        <span className="text-muted-foreground">Product:</span> <span className="font-medium">{sku.productName}</span>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground">Tier:</span> <span className="font-medium">{sku.tier}</span>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground">12M Demand:</span> <span className="font-medium">{sku.demandForecast12M.toLocaleString()}</span>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground">12M Fulfillment:</span> <span className="font-medium">{sku.fulfillmentForecast12M.toLocaleString()}</span>
                                      </div>
                                    </div>
                                    
                                    {/* Inventory Status Section */}
                                    <div className="grid grid-cols-4 gap-3 mt-4 p-4 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                                      <div>
                                        <div className="text-xs text-muted-foreground mb-1">On Hand</div>
                                        <div className="text-lg font-bold">{sku.onHandQty.toLocaleString()}</div>
                                      </div>
                                      <div>
                                        <div className="text-xs text-muted-foreground mb-1">Reserved</div>
                                        <div className="text-lg font-bold text-orange-600">
                                          {sku.reservedQty.toLocaleString()}
                                          {sku.reservedPct > 0 && (
                                            <span className="text-xs ml-1">({sku.reservedPct.toFixed(1)}%)</span>
                                          )}
                                        </div>
                                      </div>
                                      <div>
                                        <div className="text-xs text-muted-foreground mb-1">Available</div>
                                        <div className={`text-lg font-bold ${sku.availableQty <= 0 ? 'text-red-600' : 'text-green-600'}`}>
                                          {sku.availableQty.toLocaleString()}
                                        </div>
                                      </div>
                                      <div>
                                        <div className="text-xs text-muted-foreground mb-1">Coverage</div>
                                        <div className={`text-lg font-bold ${
                                          sku.coverageMonths < 3 
                                            ? 'text-red-600' 
                                            : sku.coverageMonths < 6 || sku.coverageMonths > 18
                                            ? 'text-orange-600'
                                            : 'text-green-600'
                                        }`}>
                                          {sku.coverageMonths < 999 ? `${sku.coverageMonths.toFixed(1)}mo` : 'N/A'}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                  
                                  {loadingChart ? (
                                    <div className="text-center py-12">
                                      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                                      <p className="text-sm text-muted-foreground">Loading chart data...</p>
                                    </div>
                                  ) : skuChartData && skuChartData.forecast && skuChartData.historical && selectedSKU === sku.sku ? (
                                    <div className="h-80">
                                      <Line
                                        data={{
                                          labels: [
                                            ...skuChartData.historical.map((d: any) => 
                                              `${d.year}-${String(d.month).padStart(2, '0')}`
                                            ),
                                            ...skuChartData.forecast.map((d: any) => {
                                              if (d.monthDate) {
                                                const date = new Date(d.monthDate);
                                                return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
                                              }
                                              return `M${d.month}`;
                                            })
                                          ],
                                          datasets: [
                                            {
                                              label: 'Historical Sales',
                                              data: [
                                                ...skuChartData.historical.map((d: any) => d.sales),
                                                ...Array(skuChartData.forecast.length).fill(null)
                                              ],
                                              borderColor: 'rgb(107, 114, 128)',
                                              backgroundColor: 'rgba(107, 114, 128, 0.1)',
                                              tension: 0.4,
                                              fill: false,
                                              spanGaps: false,
                                            },
                                            {
                                              label: 'Demand Forecast',
                                              data: [
                                                ...Array(skuChartData.historical.length).fill(null),
                                                ...skuChartData.forecast.map((d: any) => d.demand)
                                              ],
                                              borderColor: 'rgb(59, 130, 246)',
                                              backgroundColor: 'rgba(59, 130, 246, 0.1)',
                                              tension: 0.4,
                                              fill: false,
                                              spanGaps: false,
                                            },
                                            {
                                              label: 'Fulfillment Forecast',
                                              data: [
                                                ...Array(skuChartData.historical.length).fill(null),
                                                ...skuChartData.forecast.map((d: any) => d.fulfillment)
                                              ],
                                              borderColor: 'rgb(34, 197, 94)',
                                              backgroundColor: 'rgba(34, 197, 94, 0.1)',
                                              tension: 0.4,
                                              fill: false,
                                              spanGaps: false,
                                            }
                                          ]
                                        }}
                                        options={{
                                          responsive: true,
                                          maintainAspectRatio: false,
                                          plugins: {
                                            legend: {
                                              position: 'top' as const,
                                            },
                                            tooltip: {
                                              mode: 'index' as const,
                                              intersect: false,
                                            },
                                          },
                                          scales: {
                                            y: {
                                              beginAtZero: true,
                                              ticks: {
                                                callback: function(value) {
                                                  if (value === null || value === undefined) return '';
                                                  return Number(value).toLocaleString();
                                                }
                                              }
                                            }
                                          },
                                        }}
                                      />
                                    </div>
                                  ) : (
                                    <div className="text-center text-muted-foreground py-8">
                                      <BarChart3 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                                      <p className="text-sm">Click "View Chart" to load data</p>
                                    </div>
                                  )}
                                </div>
                              </PopoverContent>
                            </Popover>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  </div>

                {/* Pagination Controls */}
                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4 pt-4 border-t">
                    <div className="text-sm text-muted-foreground">
                      Showing {startIndex + 1}-{Math.min(endIndex, filteredSKUs.length)} of {filteredSKUs.length} forecast SKUs
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                        className="hidden sm:flex"
                      >
                        First
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                      >
                        Previous
                      </Button>
                      
                      {/* Page numbers */}
                      <div className="flex gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          
                          return (
                            <Button
                              key={pageNum}
                              variant={currentPage === pageNum ? 'default' : 'outline'}
                              size="sm"
                              onClick={() => setCurrentPage(pageNum)}
                              className="w-10"
                            >
                              {pageNum}
                            </Button>
                          );
                        })}
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(totalPages)}
                        disabled={currentPage === totalPages}
                        className="hidden sm:flex"
                      >
                        Last
                      </Button>
                    </div>
                  </div>
                )}
              </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
