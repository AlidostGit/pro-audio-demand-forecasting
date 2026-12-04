'use client';

import * as React from 'react';
import { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  BarChart3,
  LineChart,
  PieChart,
  Building2,
  AlertCircle,
  Loader2,
  RefreshCw,
  Users,
  Package,
  Trophy,
  Target,
  DollarSign,
} from 'lucide-react';
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart as RechartsBarChart,
  Bar,
  PieChart as RechartsPieChart,
  Cell,
  Pie,
  Area,
  AreaChart,
  Legend,
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { useToast } from '@/hooks/use-toast';
import { apiFetch } from '@/lib/apiBase';

const chartConfig = {
  quantity: { label: "Quantity", color: "hsl(var(--chart-1))" },
  amount: { label: "Amount", color: "hsl(var(--chart-2))" },
  forecast: { label: "Forecast", color: "hsl(var(--chart-3))" },
  brands: { label: "Brands", color: "hsl(var(--chart-4))" },
};

// Enhanced color palette for charts
const COLORS = [
  '#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d',
  '#ffc658', '#ff7c7c', '#8dd1e1', '#d084d0', '#87d068', '#ffb347'
];

// Brand Analysis Interfaces
interface BrandSummary {
  brandCode: string;
  brandName: string;
  totalModels: number;
  totalSKUs: number;
  totalHistoricalQty: number;
  totalHistoricalAmount: number;
  totalTransactions: number;
  totalForecastQty: number;
  avgConfidence: number;
  performanceScore: number;
  growthRate: number;
  topRegions: string[];
}

interface BrandData {
  brandCode: string;
  brandName: string;
  totalModels: number;
  totalSKUs: number;
  activeSKUs: number;
  totalHistoricalQty: number;
  totalHistoricalAmount: number;
  totalTransactions: number;
  totalForecastQty: number;
  avgConfidence: number;
  performanceScore: number;
  topRegions: string[];
  yearlySales: Array<{
    year: number;
    totalQty: number;
    totalAmount: number;
    transactionCount: number;
  }>;
  monthlySales: Array<{
    year: number;
    month: number;
    monthName: string;
    totalQty: number;
    totalAmount: number;
  }>;
  monthlyForecasts: Array<{
    month: string;
    forecastQty: number;
  }>;
  historicalData: Array<{
    date: string;
    monthName: string;
    totalQuantity: number;
    totalRevenue: number;
  }>;
  insights: {
    totalYearsOfData: number;
    growthRate?: number;
    yearOverYearGrowth?: {
      quantityGrowth: number;
      amountGrowth: number;
      currentYear: number;
      previousYear: number;
    };
    peakYear?: {
      year: number;
      totalQuantity: number;
      totalAmount: number;
    };
    seasonalPatterns?: Array<{
      month: string;
      avgQuantity: number;
      yearCount: number;
    }>;
  };
  modelBreakdown: Array<{
    modelCode: string;
    materialName: string;
    skuCount: number;
    historicalQty: number;
    forecastQty: number;
    confidence: number;
  }>;
  customerBreakdown?: Array<{
    customerName: string;
    quantity: number;
    amount: number;
    percentage: number;
  }>;
}

interface BrandCustomerAnalysis {
  customerPurchases: Array<{
    year: number;
    month: number;
    monthName: string;
    customerName: string;
    orderLines: number;
    totalQuantity: number;
    totalAmount: number;
  }>;
  topCustomers: Array<{
    customerName: string;
    totalOrderLines: number;
    totalQuantity: number;
    totalAmount: number;
    firstPurchase: string | null;
    lastPurchase: string | null;
    activeYears: number;
    activeMonths: number;
  }>;
  totalCustomers: number;
  totalPurchaseRecords: number;
}

interface ForecastVsActualData {
  brandCode: string;
  comparisonData: Array<{
    monthKey: string;
    monthName: string;
    year: number;
    month: number;
    actualSales: number;
    actualRevenue: number;
    forecastSales: number;
    type: 'historical' | 'forecast';
  }>;
  summary: {
    totalHistoricalSales: number;
    totalForecastSales: number;
    historicalMonths: number;
    forecastMonths: number;
    avgHistoricalMonthlySales: number;
    avgForecastMonthlySales: number;
  };
}

export default function BrandAnalysisPage() {
  const [mounted, setMounted] = useState(false);
  const [availableBrands, setAvailableBrands] = useState<BrandSummary[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<string>('');
  const [brandAnalysis, setBrandAnalysis] = useState<BrandData | null>(null);
  const [customerAnalysis, setCustomerAnalysis] = useState<BrandCustomerAnalysis | null>(null);
  const [forecastVsActual, setForecastVsActual] = useState<ForecastVsActualData | null>(null);
  const [loading, setLoading] = useState(false);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const { toast } = useToast();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      fetchAvailableBrands();
    }
  }, [mounted]);

  const fetchAvailableBrands = async () => {
    try {
      setBrandsLoading(true);
      setError(null);
      
      const response = await apiFetch('/brand-analysis/brands');
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      
      if (result.success && result.data) {
        setAvailableBrands(result.data);
      } else {
        throw new Error(result.error || 'Failed to fetch brands');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch brands';
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setBrandsLoading(false);
    }
  };

  const fetchBrandAnalysis = async (brandCode: string) => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch brand analysis, customer analysis, and forecast vs actual data in parallel
      const [analysisResponse, customerResponse, forecastVsActualResponse] = await Promise.all([
        apiFetch(`/brand-analysis/brand/${encodeURIComponent(brandCode)}`),
        apiFetch(`/brand-analysis/brand/${encodeURIComponent(brandCode)}/customers`),
        apiFetch(`/brand-analysis/brand/${encodeURIComponent(brandCode)}/forecast-vs-actual`)
      ]);
      
      if (!analysisResponse.ok) {
        throw new Error(`Failed to fetch brand analysis: ${analysisResponse.status}`);
      }
      
      if (!customerResponse.ok) {
        throw new Error(`Failed to fetch customer analysis: ${customerResponse.status}`);
      }
      
      if (!forecastVsActualResponse.ok) {
        throw new Error(`Failed to fetch forecast vs actual data: ${forecastVsActualResponse.status}`);
      }
      
      const [analysisResult, customerResult, forecastVsActualResult] = await Promise.all([
        analysisResponse.json(),
        customerResponse.json(),
        forecastVsActualResponse.json()
      ]);
      
      if (analysisResult.success && analysisResult.data) {
        setBrandAnalysis(analysisResult.data);
      } else {
        throw new Error(analysisResult.error || 'Failed to fetch brand analysis');
      }
      
      if (customerResult.success && customerResult.data) {
        setCustomerAnalysis(customerResult.data);
      } else {
        // Customer analysis is optional, don't fail if it's not available
        setCustomerAnalysis(null);
      }
      
      if (forecastVsActualResult.success && forecastVsActualResult.data) {
        setForecastVsActual(forecastVsActualResult.data);
      } else {
        // Forecast vs actual is optional
        setForecastVsActual(null);
      }
      
      // Set default year to the most recent year with data
      if (analysisResult.data.yearlySales && analysisResult.data.yearlySales.length > 0) {
        setSelectedYear(analysisResult.data.yearlySales[0].year.toString());
      }
      
      toast({
        title: "Success",
        description: `Loaded analysis for brand: ${brandCode} with ${analysisResult.data.totalModels} models`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch brand analysis';
      setError(errorMessage);
      setBrandAnalysis(null);
      setCustomerAnalysis(null);
      setForecastVsActual(null);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleBrandSelect = (brandCode: string) => {
    setSelectedBrand(brandCode);
    fetchBrandAnalysis(brandCode);
  };



  const getYearlyChartData = () => {
    if (!brandAnalysis) return [];
    
    return brandAnalysis.yearlySales.map(year => ({
      year: year.year.toString(),
      quantity: year.totalQty,
      amount: year.totalAmount,
      transactions: year.transactionCount,
    })).reverse(); // Show chronologically
  };

  const getMonthlyChartData = () => {
    if (!brandAnalysis) return [];
    
    const filteredData = selectedYear === 'all' 
      ? brandAnalysis.monthlySales
      : brandAnalysis.monthlySales.filter(d => d.year.toString() === selectedYear);
    
    // Group by month and aggregate across years if "all" is selected
    const monthlyData: { [key: string]: { totalQuantity: number; totalAmount: number; count: number } } = {};
    
    filteredData.forEach(record => {
      const key = selectedYear === 'all' 
        ? record.monthName 
        : `${record.monthName} ${record.year}`;
      
      if (!monthlyData[key]) {
        monthlyData[key] = { totalQuantity: 0, totalAmount: 0, count: 0 };
      }
      
      monthlyData[key].totalQuantity += record.totalQty;
      monthlyData[key].totalAmount += record.totalAmount;
      monthlyData[key].count += 1;
    });
    
    const result = Object.entries(monthlyData).map(([month, data]) => ({
      month,
      quantity: selectedYear === 'all' 
        ? Math.round(data.totalQuantity / data.count)
        : data.totalQuantity,
      amount: selectedYear === 'all' 
        ? Math.round(data.totalAmount / data.count)
        : data.totalAmount,
    }));
    
    // Sort by month order if showing all years
    if (selectedYear === 'all') {
      const monthOrder = ['January', 'February', 'March', 'April', 'May', 'June',
                         'July', 'August', 'September', 'October', 'November', 'December'];
      result.sort((a, b) => monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month));
    }
    
    return result;
  };

  const getSeasonalBarData = () => {
    if (!brandAnalysis?.insights.seasonalPatterns) return [];
    
    return brandAnalysis.insights.seasonalPatterns.map((pattern) => ({
      month: pattern.month,
      quantity: Math.round(pattern.avgQuantity)
    }));
  };

  const getForecastVsActualChartData = () => {
    if (!forecastVsActual?.comparisonData) return [];
    
    return forecastVsActual.comparisonData.map((item) => ({
      month: `${item.monthName} ${item.year}`,
      monthKey: item.monthKey,
      actualSales: item.actualSales,
      forecastSales: item.forecastSales,
      type: item.type
    }));
  };

  const getAvailableYears = () => {
    if (!brandAnalysis) return [];
    return brandAnalysis.yearlySales.map(year => year.year.toString()).sort((a, b) => parseInt(b) - parseInt(a));
  };

  const getTrendIcon = (growth: number) => {
    if (growth > 5) return { icon: TrendingUp, color: 'text-green-600', label: 'Growing' };
    if (growth < -5) return { icon: TrendingDown, color: 'text-red-600', label: 'Declining' };
    return { icon: Calendar, color: 'text-gray-600', label: 'Stable' };
  };

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toLocaleString()
  };

  const getTrendColor = (growthRate: number) => {
    if (growthRate > 5) return 'text-green-600'
    if (growthRate < -5) return 'text-red-600'
    return 'text-gray-600'
  };

  const getPerformanceBadgeProps = (score: number) => {
    if (score >= 80) {
      return {
        variant: "default" as const,
        className: "bg-green-100 text-green-800 border-green-200 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800"
      };
    } else if (score >= 60) {
      return {
        variant: "secondary" as const,
        className: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800"
      };
    } else if (score >= 40) {
      return {
        variant: "outline" as const,
        className: "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800"
      };
    } else {
      return {
        variant: "destructive" as const,
        className: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800"
      };
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="flex flex-col gap-8 p-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-purple-600 via-blue-600 to-teal-600 bg-clip-text text-transparent mb-3">
          Brand Analysis Dashboard
        </h1>
        <p className="text-muted-foreground text-lg max-w-3xl mx-auto">
          Comprehensive analysis of brand performance including models, SKUs, sales history, customer breakdowns, and forecast data.
        </p>
      </div>



      {/* Brand List Display */}
      {!selectedBrand && availableBrands.length > 0 && (
        <div className="space-y-6">
          <div className="text-sm text-muted-foreground">
            Showing all {availableBrands.length} brands
          </div>
          
          <div className="grid gap-4">
            {brandsLoading ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin mr-2" />
                    <p className="text-center text-muted-foreground">Loading brands...</p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              availableBrands.map((brand) => (
                      <Card key={brand.brandCode} className="card-enhanced cursor-pointer hover:scale-[1.02] transition-all duration-300 border-0">
                        <CardContent className="pt-6">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-3">
                                <h3 className="text-xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">{brand.brandCode}</h3>
                                <Badge 
                                  variant={getPerformanceBadgeProps(brand.performanceScore).variant}
                                  className={`${getPerformanceBadgeProps(brand.performanceScore).className} px-3 py-1 font-semibold shadow-lg`}
                                >
                                  Score: {brand.performanceScore.toFixed(0)}
                                </Badge>
                              </div>
                              <p className="text-muted-foreground mb-3">{brand.brandName}</p>
                              
                              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                <div className="flex items-center gap-2">
                                  <Building2 className="h-4 w-4 text-blue-500" />
                                  <div>
                                    <p className="text-sm text-muted-foreground">Models</p>
                                    <p className="font-medium">{brand.totalModels}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Package className="h-4 w-4 text-purple-500" />
                                  <div>
                                    <p className="text-sm text-muted-foreground">SKUs</p>
                                    <p className="font-medium">{brand.totalSKUs}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <BarChart3 className="h-4 w-4 text-green-500" />
                                  <div>
                                    <p className="text-sm text-muted-foreground">Historical Volume</p>
                                    <p className="font-medium">{formatNumber(brand.totalHistoricalQty)}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  <TrendingUp className="h-4 w-4 text-orange-500" />
                                  <div>
                                    <p className="text-sm text-muted-foreground">Forecast Volume</p>
                                    <p className="font-medium">{formatNumber(brand.totalForecastQty)}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {React.createElement(getTrendIcon(brand.growthRate || 0).icon, {
                                    className: `h-4 w-4 ${getTrendIcon(brand.growthRate || 0).color}`
                                  })}
                                  <div>
                                    <p className="text-sm text-muted-foreground">Growth Rate</p>
                                    <p className={`font-medium ${getTrendColor(brand.growthRate || 0)}`}>
                                      {brand.growthRate ? `${brand.growthRate > 0 ? '+' : ''}${brand.growthRate.toFixed(1)}%` : 'N/A'}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                            <Button 
                              onClick={() => handleBrandSelect(brand.brandCode)}
                              disabled={loading}
                            >
                              <Target className="h-4 w-4 mr-2" />
                              Analyze
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                  
                  {!brandsLoading && availableBrands.length === 0 && (
                    <Card>
                      <CardContent className="pt-6">
                        <p className="text-center text-muted-foreground">
                          No brands available.
                        </p>
                      </CardContent>
                    </Card>
                  )}
                </div>
        </div>
      )}

      {/* Analysis Results */}
      {loading && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="flex items-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span>Loading brand analysis...</span>
            </div>
          </CardContent>
        </Card>
      )}

      {error && !loading && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-6 w-6" />
              <span>{error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {brandAnalysis && !loading && (
        <>
          {/* Brand Overview */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Brand</CardTitle>
                <Building2 className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">{brandAnalysis.brandCode}</div>
                <p className="text-xs text-muted-foreground mb-2">
                  {brandAnalysis.brandName}
                </p>
                <Badge 
                  variant={getPerformanceBadgeProps(brandAnalysis.performanceScore).variant}
                  className={getPerformanceBadgeProps(brandAnalysis.performanceScore).className}
                >
                  Performance: {brandAnalysis.performanceScore.toFixed(0)}
                </Badge>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Portfolio</CardTitle>
                <Trophy className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{brandAnalysis.totalModels}</div>
                <p className="text-xs text-muted-foreground">
                  Models • {brandAnalysis.totalSKUs} SKUs
                </p>
              </CardContent>
            </Card>

            {brandAnalysis.insights.yearOverYearGrowth && (
              <>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Volume Growth</CardTitle>
                    {React.createElement(getTrendIcon(brandAnalysis.insights.yearOverYearGrowth.quantityGrowth).icon, {
                      className: `h-4 w-4 ${getTrendIcon(brandAnalysis.insights.yearOverYearGrowth.quantityGrowth).color}`
                    })}
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {brandAnalysis.insights.yearOverYearGrowth.quantityGrowth > 0 ? '+' : ''}
                      {brandAnalysis.insights.yearOverYearGrowth.quantityGrowth.toFixed(1)}%
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {brandAnalysis.insights.yearOverYearGrowth.currentYear} vs {brandAnalysis.insights.yearOverYearGrowth.previousYear}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Revenue Growth</CardTitle>
                    {React.createElement(getTrendIcon(brandAnalysis.insights.yearOverYearGrowth.amountGrowth).icon, {
                      className: `h-4 w-4 ${getTrendIcon(brandAnalysis.insights.yearOverYearGrowth.amountGrowth).color}`
                    })}
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {brandAnalysis.insights.yearOverYearGrowth.amountGrowth > 0 ? '+' : ''}
                      {brandAnalysis.insights.yearOverYearGrowth.amountGrowth.toFixed(1)}%
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Year-over-year revenue change
                    </p>
                  </CardContent>
                </Card>
              </>
            )}
          </div>

          {/* Charts and Data Tabs */}
          <Tabs defaultValue="forecast-comparison" className="space-y-4">
            <TabsList>
              <TabsTrigger value="forecast-comparison">Forecast vs Actual</TabsTrigger>
              <TabsTrigger value="trends">Trends</TabsTrigger>
              <TabsTrigger value="monthly">Monthly Analysis</TabsTrigger>
              <TabsTrigger value="seasonal">Seasonal Patterns</TabsTrigger>
              <TabsTrigger value="models">Model Analysis</TabsTrigger>
              <TabsTrigger value="customers">Customer Analysis</TabsTrigger>
              <TabsTrigger value="tables">Data Tables</TabsTrigger>
            </TabsList>

            {/* Forecast vs Actual Tab */}
            <TabsContent value="forecast-comparison" className="space-y-4">
              {!forecastVsActual ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <LineChart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Forecast Data Available</h3>
                      <p className="text-sm text-muted-foreground">
                        Forecast comparison data is not available for this brand.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {/* Summary Cards */}
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Historical Sales</CardTitle>
                        <BarChart3 className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{formatNumber(forecastVsActual.summary.totalHistoricalSales)}</div>
                        <p className="text-xs text-muted-foreground">
                          Over {forecastVsActual.summary.historicalMonths} months
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Forecast Sales</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{formatNumber(forecastVsActual.summary.totalForecastSales)}</div>
                        <p className="text-xs text-muted-foreground">
                          Over {forecastVsActual.summary.forecastMonths} months
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Avg Monthly (Historical)</CardTitle>
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{formatNumber(forecastVsActual.summary.avgHistoricalMonthlySales)}</div>
                        <p className="text-xs text-muted-foreground">
                          Average per month
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Avg Monthly (Forecast)</CardTitle>
                        <Target className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold">{formatNumber(forecastVsActual.summary.avgForecastMonthlySales)}</div>
                        <p className="text-xs text-muted-foreground">
                          Projected per month
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Forecast vs Actual Chart */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <LineChart className="h-5 w-5" />
                        Forecast vs Actual Sales Comparison
                      </CardTitle>
                      <CardDescription>
                        Historical sales data compared with future forecasts for {brandAnalysis?.brandCode}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ChartContainer config={chartConfig} className="h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsLineChart data={getForecastVsActualChartData()}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="month" 
                              angle={-45}
                              textAnchor="end"
                              height={80}
                              fontSize={12}
                            />
                            <YAxis />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Line 
                              type="monotone" 
                              dataKey="actualSales" 
                              stroke="#3b82f6" 
                              strokeWidth={3}
                              name="Actual Sales"
                              connectNulls={false}
                              dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                            />
                            <Line 
                              type="monotone" 
                              dataKey="forecastSales" 
                              stroke="#f59e0b" 
                              strokeWidth={3}
                              strokeDasharray="5 5"
                              name="Forecast Sales"
                              connectNulls={false}
                              dot={{ fill: '#f59e0b', strokeWidth: 2, r: 4 }}
                            />
                            <Legend />
                          </RechartsLineChart>
                        </ResponsiveContainer>
                      </ChartContainer>
                    </CardContent>
                  </Card>

                  {/* Tier Performance Table - Moved Down */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <PieChart className="h-5 w-5" />
                        Tier Performance Breakdown
                      </CardTitle>
                      <CardDescription>
                        Performance metrics categorized by SKU tier.
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Tier</TableHead>
                            <TableHead className="text-right">SKUs</TableHead>
                            <TableHead className="text-right">Confidence %</TableHead>
                            <TableHead className="text-right">MAPE %</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          <TableRow>
                            <TableCell>
                              <Badge className="bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200">
                                Flagship
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">276 (8.5%)</TableCell>
                            <TableCell className="text-right">86.4%</TableCell>
                            <TableCell className="text-right">29.7%</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell>
                              <Badge className="bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200">
                                Core
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">886 (27.4%)</TableCell>
                            <TableCell className="text-right">80.3%</TableCell>
                            <TableCell className="text-right">40.7%</TableCell>
                          </TableRow>
                          <TableRow>
                            <TableCell>
                              <Badge className="bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200">
                                LongTail
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">2069 (64.0%)</TableCell>
                            <TableCell className="text-right">65.3%</TableCell>
                            <TableCell className="text-right">48.3%</TableCell>
                          </TableRow>
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            {/* Trends Tab */}
            <TabsContent value="trends" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <LineChart className="h-5 w-5" />
                      Yearly Sales Trends
                    </CardTitle>
                    <CardDescription>
                      Year-over-year sales quantity and revenue progression
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[330px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsLineChart data={getYearlyChartData()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="year" />
                          <YAxis yAxisId="left" />
                          <YAxis yAxisId="right" orientation="right" />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Line 
                            yAxisId="left"
                            type="monotone" 
                            dataKey="quantity" 
                            stroke="var(--color-quantity)" 
                            strokeWidth={2}
                            name="Quantity"
                          />
                          <Line 
                            yAxisId="right"
                            type="monotone" 
                            dataKey="amount" 
                            stroke="var(--color-amount)" 
                            strokeWidth={2}
                            name="Revenue"
                          />
                          <Legend />
                        </RechartsLineChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Transactions by Year
                    </CardTitle>
                    <CardDescription>
                      Annual transaction count and volume comparison
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[330px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={getYearlyChartData()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="year" />
                          <YAxis />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="transactions" fill="var(--color-quantity)" name="Transactions" />
                          <Legend />
                        </RechartsBarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Monthly Analysis Tab */}
            <TabsContent value="monthly" className="space-y-4">
              <div className="flex items-center gap-4 mb-4">
                <Label htmlFor="year-select">Year:</Label>
                <Select value={selectedYear} onValueChange={setSelectedYear}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Years (Average)</SelectItem>
                    {getAvailableYears().map(year => (
                      <SelectItem key={year} value={year}>{year}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Monthly Quantity Analysis
                      {selectedYear === 'all' ? ' (Average)' : ` - ${selectedYear}`}
                    </CardTitle>
                    <CardDescription>
                      {selectedYear === 'all' 
                        ? 'Average monthly quantity sold across all years'
                        : `Monthly quantity breakdown for ${selectedYear}`
                      }
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={getMonthlyChartData()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            dataKey="month" 
                            angle={-45}
                            textAnchor="end"
                            height={80}
                            fontSize={12}
                          />
                          <YAxis />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="quantity" fill="var(--color-quantity)" name="Quantity" />
                        </RechartsBarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Monthly Revenue Analysis
                      {selectedYear === 'all' ? ' (Average)' : ` - ${selectedYear}`}
                    </CardTitle>
                    <CardDescription>
                      {selectedYear === 'all' 
                        ? 'Average monthly revenue across all years'
                        : `Monthly revenue breakdown for ${selectedYear}`
                      }
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={getMonthlyChartData()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            dataKey="month" 
                            angle={-45}
                            textAnchor="end"
                            height={80}
                            fontSize={12}
                          />
                          <YAxis />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="amount" fill="var(--color-amount)" name="Revenue" />
                        </RechartsBarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Seasonal Patterns Tab */}
            <TabsContent value="seasonal" className="space-y-4">
              {brandAnalysis.insights.seasonalPatterns && (
                <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart3 className="h-5 w-5" />
                        Seasonal Distribution
                      </CardTitle>
                      <CardDescription>
                        Average monthly sales distribution across all years
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ChartContainer config={chartConfig} className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <RechartsBarChart data={getSeasonalBarData()}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="month" 
                              angle={-45}
                              textAnchor="end"
                              height={60}
                              fontSize={12}
                            />
                            <YAxis />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Bar dataKey="quantity" fill="var(--color-quantity)" />
                          </RechartsBarChart>
                        </ResponsiveContainer>
                      </ChartContainer>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Seasonal Insights</CardTitle>
                      <CardDescription>
                        Monthly performance patterns and trends
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {brandAnalysis.insights.seasonalPatterns
                          .sort((a, b) => b.avgQuantity - a.avgQuantity)
                          .slice(0, 6)
                          .map((pattern, index) => (
                          <div key={pattern.month} className="flex items-center justify-between p-2 rounded border">
                            <div className="flex items-center gap-2">
                              <div className="w-3 h-3 rounded bg-primary" />
                              <span className="font-medium">{pattern.month}</span>
                            </div>
                            <div className="text-right">
                              <div className="font-semibold">{pattern.avgQuantity.toLocaleString()}</div>
                              <div className="text-xs text-muted-foreground">
                                {pattern.yearCount} year{pattern.yearCount !== 1 ? 's' : ''}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            {/* Model Analysis Tab */}
            <TabsContent value="models" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Package className="h-5 w-5" />
                    Model Breakdown ({brandAnalysis.totalModels} models)
                  </CardTitle>
                  <CardDescription>
                    Performance breakdown by individual models within this brand
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {brandAnalysis.modelBreakdown.slice(0, 10).map((model, index) => (
                      <div key={model.modelCode} className="flex items-center justify-between border-b pb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold">
                            {index + 1}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{model.modelCode}</p>
                            <p className="text-xs text-muted-foreground">
                              {model.skuCount} SKUs • {model.confidence.toFixed(1)}% confidence
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-sm">{formatNumber(model.historicalQty)} units</p>
                          <p className="text-xs text-muted-foreground">
                            Forecast: {formatNumber(model.forecastQty)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Customer Analysis Tab */}
            <TabsContent value="customers" className="space-y-4">
              {!customerAnalysis ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Customer Data Available</h3>
                      <p className="text-sm text-muted-foreground">
                        Customer data is not available for this brand.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Users className="h-5 w-5" />
                        Top Customers ({customerAnalysis.totalCustomers} total)
                      </CardTitle>
                      <CardDescription>
                        Leading customers by purchase volume and engagement
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {customerAnalysis.topCustomers.slice(0, 10).map((customer, index) => (
                          <div key={customer.customerName} className="flex items-center justify-between border-b pb-2">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold">
                                {index + 1}
                              </div>
                              <div>
                                <p className="font-medium text-sm">{customer.customerName}</p>
                                <p className="text-xs text-muted-foreground">
                                  Active {customer.activeYears} years
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-sm">{customer.totalQuantity.toLocaleString()} units</p>
                              <p className="text-xs text-muted-foreground">
                                ${customer.totalAmount.toLocaleString()}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            {/* Data Tables Tab */}
            <TabsContent value="tables" className="space-y-4">
              <div className="grid gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Yearly Summary</CardTitle>
                    <CardDescription>
                      Annual totals and statistics for the selected brand
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Year</TableHead>
                          <TableHead className="text-right">Transactions</TableHead>
                          <TableHead className="text-right">Total Quantity</TableHead>
                          <TableHead className="text-right">Total Amount</TableHead>
                          <TableHead className="text-right">Avg per Transaction</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {brandAnalysis.yearlySales.map((year) => (
                          <TableRow key={year.year}>
                            <TableCell className="font-medium">{year.year}</TableCell>
                            <TableCell className="text-right">{year.transactionCount.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{year.totalQty.toLocaleString()}</TableCell>
                            <TableCell className="text-right">${year.totalAmount.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{(year.totalQty / year.transactionCount).toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Model Breakdown</CardTitle>
                    <CardDescription>
                      Detailed breakdown of models within this brand
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Model Code</TableHead>
                          <TableHead>Material Name</TableHead>
                          <TableHead className="text-right">SKUs</TableHead>
                          <TableHead className="text-right">Historical Qty</TableHead>
                          <TableHead className="text-right">Forecast Qty</TableHead>
                          <TableHead className="text-right">Confidence</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {brandAnalysis.modelBreakdown.slice(0, 20).map((model) => (
                          <TableRow key={model.modelCode}>
                            <TableCell className="font-medium">{model.modelCode}</TableCell>
                            <TableCell>{model.materialName}</TableCell>
                            <TableCell className="text-right">{model.skuCount}</TableCell>
                            <TableCell className="text-right">{model.historicalQty.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{model.forecastQty.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{model.confidence.toFixed(1)}%</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {brandAnalysis.modelBreakdown.length > 20 && (
                      <div className="text-center text-sm text-muted-foreground mt-4">
                        Showing first 20 models of {brandAnalysis.modelBreakdown.length} total
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}

      {!selectedBrand && !loading && !error && !brandsLoading && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Select a Brand to Begin</h3>
              <p className="text-muted-foreground">
                Search for and select a brand above to view comprehensive analysis including models, SKUs, sales trends, and forecasting data.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}