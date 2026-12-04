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
import { Input } from '@/components/ui/input';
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
  Search,
  TrendingUp,
  TrendingDown,
  Calendar,
  BarChart3,
  LineChart,
  PieChart,
  Package,
  AlertCircle,
  Loader2,
  RefreshCw,
  Users,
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
import { apiService, AvailableSKU, SKUAnalysis, CustomerAnalysis } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const chartConfig = {
  quantity: { label: "Quantity", color: "hsl(var(--chart-1))" },
  amount: { label: "Amount", color: "hsl(var(--chart-2))" },
  forecast: { label: "Forecast", color: "hsl(var(--chart-3))" },
};

// Enhanced color palette with more distinct colors for pie charts
const COLORS = [
  '#0088FE', // Blue
  '#00C49F', // Green  
  '#FFBB28', // Orange
  '#FF8042', // Red-Orange
  '#8884d8', // Purple
  '#82ca9d', // Light Green
  '#ffc658', // Yellow
  '#ff7c7c', // Light Red
  '#8dd1e1', // Light Blue
  '#d084d0', // Light Purple
  '#87d068', // Bright Green
  '#ffb347'  // Peach
];

export default function AnalysisPage() {
  const [mounted, setMounted] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [availableSKUs, setAvailableSKUs] = useState<AvailableSKU[]>([]);
  const [selectedSKU, setSelectedSKU] = useState<string>('');
  const [skuAnalysis, setSKUAnalysis] = useState<SKUAnalysis | null>(null);
  const [customerAnalysis, setCustomerAnalysis] = useState<CustomerAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [skusLoading, setSKUsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [skusPerPage] = useState(10);
  const { toast } = useToast();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      fetchAvailableSKUs();
    }
  }, [mounted]);

  const fetchAvailableSKUs = async () => {
    try {
      setSKUsLoading(true);
      setError(null);
      const skus = await apiService.getAvailableSKUs({ search: searchTerm, limit: 5000 });
      setAvailableSKUs(skus);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch SKUs';
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setSKUsLoading(false);
    }
  };

  const fetchSKUAnalysis = async (sku: string) => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch both SKU analysis and customer analysis in parallel
      const [analysis, customerData] = await Promise.all([
        apiService.getSKUAnalysis(sku),
        apiService.getCustomerAnalysis(sku)
      ]);
      
      setSKUAnalysis(analysis);
      setCustomerAnalysis(customerData);
      
      // Set default year to the most recent year with data
      if (analysis.yearlySummary.length > 0) {
        setSelectedYear(analysis.yearlySummary[0].year.toString());
      }
      
      toast({
        title: "Success",
        description: `Loaded analysis for SKU: ${sku} with ${customerData.totalCustomers} customers`,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch SKU analysis';
      setError(errorMessage);
      setSKUAnalysis(null);
      setCustomerAnalysis(null);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSKUSelect = (sku: string) => {
    setSelectedSKU(sku);
    fetchSKUAnalysis(sku);
  };

  const handleSearch = () => {
    setCurrentPage(1); // Reset to first page when searching
    fetchAvailableSKUs();
  };

  const handleSearchTermChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1); // Reset to first page when search term changes
  };

  const getYearOverYearTrend = () => {
    if (!skuAnalysis?.insights.yearOverYearGrowth) return null;
    
    const { quantityGrowth, amountGrowth } = skuAnalysis.insights.yearOverYearGrowth;
    return {
      quantity: {
        value: quantityGrowth,
        trend: quantityGrowth > 0 ? 'up' : quantityGrowth < 0 ? 'down' : 'neutral',
        icon: quantityGrowth > 0 ? TrendingUp : quantityGrowth < 0 ? TrendingDown : Calendar
      },
      amount: {
        value: amountGrowth,
        trend: amountGrowth > 0 ? 'up' : amountGrowth < 0 ? 'down' : 'neutral',
        icon: amountGrowth > 0 ? TrendingUp : amountGrowth < 0 ? TrendingDown : Calendar
      }
    };
  };

  const getMonthlyChartData = () => {
    if (!skuAnalysis) return [];
    
    const filteredData = selectedYear === 'all' 
      ? skuAnalysis.historicalData
      : skuAnalysis.historicalData.filter(d => d.year.toString() === selectedYear);
    
    // Group by month and aggregate across years if "all" is selected
    const monthlyData: { [key: string]: { totalQuantity: number; totalAmount: number; count: number } } = {};
    
    filteredData.forEach(record => {
      const key = selectedYear === 'all' 
        ? record.monthName 
        : `${record.monthName} ${record.year}`;
      
      if (!monthlyData[key]) {
        monthlyData[key] = { totalQuantity: 0, totalAmount: 0, count: 0 };
      }
      
      monthlyData[key].totalQuantity += record.totalQuantity;
      monthlyData[key].totalAmount += record.totalAmount;
      monthlyData[key].count += 1;
    });
    
    const result = Object.entries(monthlyData).map(([month, data]) => ({
      month,
      quantity: selectedYear === 'all' 
        ? Math.round(data.totalQuantity / data.count) // Average if showing all years
        : data.totalQuantity,
      amount: selectedYear === 'all' 
        ? Math.round(data.totalAmount / data.count)
        : data.totalAmount,
    }));
    
    // Sort by month order if showing all years, otherwise chronologically
    if (selectedYear === 'all') {
      const monthOrder = ['January', 'February', 'March', 'April', 'May', 'June',
                         'July', 'August', 'September', 'October', 'November', 'December'];
      result.sort((a, b) => monthOrder.indexOf(a.month) - monthOrder.indexOf(b.month));
    } else {
      result.sort((a, b) => {
        const aMonth = new Date(`${a.month} 1, 2000`).getMonth();
        const bMonth = new Date(`${b.month} 1, 2000`).getMonth();
        return aMonth - bMonth;
      });
    }
    
    return result;
  };

  const getYearlyChartData = () => {
    if (!skuAnalysis) return [];
    
    return skuAnalysis.yearlySummary.map(year => ({
      year: year.year.toString(),
      quantity: year.totalQuantity,
      amount: year.totalAmount,
      orders: year.totalOrders,
    })).reverse(); // Show chronologically
  };

  const getSeasonalBarData = () => {
    if (!skuAnalysis?.insights.seasonalPatterns) return [];
    
    return skuAnalysis.insights.seasonalPatterns.map((pattern) => ({
      month: pattern.month,
      quantity: Math.round(pattern.avgQuantity)
    }));
  };

  const getAvailableYears = () => {
    if (!skuAnalysis) return [];
    return skuAnalysis.yearlySummary.map(year => year.year.toString()).sort((a, b) => parseInt(b) - parseInt(a));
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

  const getLifecycleBadgeProps = (lifecycle: string) => {
    switch (lifecycle) {
      case 'In Production':
        return {
          variant: "default" as const,
          className: "bg-green-100 text-green-800 border-green-200 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800"
        };
      case 'Discontinued':
      case 'Obsolete':
        return {
          variant: "destructive" as const,
          className: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800"
        };
      case 'Build-Out':
      case 'Phase Out':
        return {
          variant: "secondary" as const,
          className: "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800"
        };
      case 'New Launch':
      case 'Development':
        return {
          variant: "outline" as const,
          className: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800"
        };
      default:
        return {
          variant: "outline" as const,
          className: "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800"
        };
    }
  };

  if (!mounted) {
    return null;
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          SKU Analysis Dashboard
        </h1>
        <p className="text-muted-foreground text-sm">
          Detailed analysis of individual SKUs with sales history, customer breakdowns, seasonal patterns, and forecast data.
        </p>
      </div>

      {/* SKU Search - Single Interface */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search SKUs by code or name..."
            value={searchTerm}
            onChange={(e) => handleSearchTermChange(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* SKU List Display */}
      {!selectedSKU && availableSKUs.length > 0 && (
        <div className="space-y-6">
          {/* Pagination Info and Controls */}
          {(() => {
            const filteredSKUs = availableSKUs.filter(sku => 
              !searchTerm || 
              sku.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
              sku.productName.toLowerCase().includes(searchTerm.toLowerCase())
            );
            const totalPages = Math.ceil(filteredSKUs.length / skusPerPage);
            const startIndex = (currentPage - 1) * skusPerPage;
            const endIndex = startIndex + skusPerPage;
            const currentSKUs = filteredSKUs.slice(startIndex, endIndex);

            return (
              <>
                {filteredSKUs.length > 0 && (
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Showing {startIndex + 1} to {Math.min(endIndex, filteredSKUs.length)} of {filteredSKUs.length} SKUs
                    </div>
                    {totalPages > 1 && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <span className="text-sm">
                          Page {currentPage} of {totalPages}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </div>
                )}

                <div className="grid gap-4">
                  {loading ? (
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-center">
                          <Loader2 className="h-6 w-6 animate-spin mr-2" />
                          <p className="text-center text-muted-foreground">Loading SKUs...</p>
                        </div>
                      </CardContent>
                    </Card>
                  ) : (
                    currentSKUs.map((sku) => (
                <Card key={sku.sku} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{sku.sku}</h3>
                          <Badge 
                            variant={getLifecycleBadgeProps(sku.lifecycle).variant}
                            className={getLifecycleBadgeProps(sku.lifecycle).className}
                          >
                            {sku.lifecycle}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground mb-3">{sku.productName}</p>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-blue-500" />
                            <div>
                              <p className="text-sm text-muted-foreground">Historical Volume</p>
                              <p className="font-medium">{formatNumber(sku.totalSalesQty)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-green-500" />
                            <div>
                              <p className="text-sm text-muted-foreground">Forecast Volume</p>
                              <p className="font-medium">
                                {sku.forecastVolume ? formatNumber(sku.forecastVolume) : 'N/A'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-purple-500" />
                            <div>
                              <p className="text-sm text-muted-foreground">Avg Confidence</p>
                              <p className="font-medium">
                                {sku.avgConfidence ? `${sku.avgConfidence.toFixed(1)}%` : 'N/A'}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {React.createElement(getTrendIcon(sku.growthRate || 0).icon, {
                              className: `h-4 w-4 ${getTrendIcon(sku.growthRate || 0).color}`
                            })}
                            <div>
                              <p className="text-sm text-muted-foreground">Growth Rate</p>
                              <p className={`font-medium ${getTrendColor(sku.growthRate || 0)}`}>
                                {sku.growthRate ? `${sku.growthRate > 0 ? '+' : ''}${sku.growthRate.toFixed(1)}%` : 'N/A'}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                      <Button 
                        onClick={() => handleSKUSelect(sku.sku)}
                        disabled={loading}
                      >
                        Analyze
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
            
            {!loading && currentSKUs.length === 0 && (
              <Card>
                <CardContent className="pt-6">
                  <p className="text-center text-muted-foreground">
                    {searchTerm ? 'No SKUs found matching your search.' : 'No SKUs available.'}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Bottom Pagination Controls */}
          {filteredSKUs.length > 0 && totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              
              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum
                  if (totalPages <= 5) {
                    pageNum = i + 1
                  } else if (currentPage <= 3) {
                    pageNum = i + 1
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i
                  } else {
                    pageNum = currentPage - 2 + i
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(pageNum)}
                      className="w-8 h-8 p-0"
                    >
                      {pageNum}
                    </Button>
                  )
                })}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </>
      );
    })()}
  </div>
)}

      {/* Analysis Results */}
      {loading && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="flex items-center gap-2">
              <Loader2 className="h-6 w-6 animate-spin" />
              <span>Loading SKU analysis...</span>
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

      {skuAnalysis && !loading && (
        <>
          {/* SKU Overview */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">SKU</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-xl font-bold">{skuAnalysis.basicInfo.sku}</div>
                <p className="text-xs text-muted-foreground mb-2">
                  {skuAnalysis.basicInfo.productName}
                </p>
                <div className={`inline-flex px-2 py-1 rounded text-xs font-semibold uppercase tracking-wide border ${
                  skuAnalysis.basicInfo.lifecycle === 'In Production' 
                    ? 'bg-green-500/20 text-green-400 border-green-400' 
                    : skuAnalysis.basicInfo.lifecycle === 'Obsolete'
                    ? 'bg-red-500/20 text-red-400 border-red-400'
                    : skuAnalysis.basicInfo.lifecycle === 'Discontinued'
                    ? 'bg-orange-500/20 text-orange-400 border-orange-400'
                    : skuAnalysis.basicInfo.lifecycle === 'Phase Out'
                    ? 'bg-yellow-500/20 text-yellow-400 border-yellow-400'
                    : skuAnalysis.basicInfo.lifecycle === 'Development'
                    ? 'bg-blue-500/20 text-blue-400 border-blue-400'
                    : 'bg-gray-500/20 text-gray-400 border-gray-400'
                }`}>
                  {skuAnalysis.basicInfo.lifecycle || 'Unknown Status'}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Years</CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{skuAnalysis.insights.totalYearsOfData}</div>
                <p className="text-xs text-muted-foreground">
                  Years of sales data
                </p>
              </CardContent>
            </Card>

            {skuAnalysis.insights.yearOverYearGrowth && (
              <>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Quantity Growth</CardTitle>
                    {React.createElement(getTrendIcon(skuAnalysis.insights.yearOverYearGrowth.quantityGrowth).icon, {
                      className: `h-4 w-4 ${getTrendIcon(skuAnalysis.insights.yearOverYearGrowth.quantityGrowth).color}`
                    })}
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {skuAnalysis.insights.yearOverYearGrowth.quantityGrowth > 0 ? '+' : ''}
                      {skuAnalysis.insights.yearOverYearGrowth.quantityGrowth.toFixed(1)}%
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {skuAnalysis.insights.yearOverYearGrowth.currentYear} vs {skuAnalysis.insights.yearOverYearGrowth.previousYear}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Revenue Growth</CardTitle>
                    {React.createElement(getTrendIcon(skuAnalysis.insights.yearOverYearGrowth.amountGrowth).icon, {
                      className: `h-4 w-4 ${getTrendIcon(skuAnalysis.insights.yearOverYearGrowth.amountGrowth).color}`
                    })}
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {skuAnalysis.insights.yearOverYearGrowth.amountGrowth > 0 ? '+' : ''}
                      {skuAnalysis.insights.yearOverYearGrowth.amountGrowth.toFixed(1)}%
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
          <Tabs defaultValue="trends" className="space-y-4">
            <TabsList>
              <TabsTrigger value="trends">Trends</TabsTrigger>
              <TabsTrigger value="monthly">Monthly Analysis</TabsTrigger>
              <TabsTrigger value="seasonal">Seasonal Patterns</TabsTrigger>
              <TabsTrigger value="customers">Customer Analysis</TabsTrigger>
              <TabsTrigger value="forecasts">Forecasts</TabsTrigger>
              <TabsTrigger value="tables">Data Tables</TabsTrigger>
            </TabsList>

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
                          <Legend 
                            verticalAlign="bottom" 
                            height={36}
                            formatter={(value) => `${value}`}
                          />
                        </RechartsLineChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      Orders by Year
                    </CardTitle>
                    <CardDescription>
                      Annual order count and volume comparison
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
                          <Bar dataKey="orders" fill="var(--color-quantity)" name="Orders" />
                          <Legend 
                            verticalAlign="bottom" 
                            height={36}
                            formatter={(value) => `${value}`}
                          />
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
                {/* Quantity Chart */}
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
                          <ChartTooltip 
                            content={<ChartTooltipContent />}
                            formatter={(value) => [`${Number(value).toLocaleString()} units`, 'Quantity']}
                          />
                          <Bar dataKey="quantity" fill="var(--color-quantity)" name="Quantity" />
                        </RechartsBarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>

                {/* Revenue Chart */}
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
                          <ChartTooltip 
                            content={<ChartTooltipContent />}
                            formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Revenue']}
                          />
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
              {skuAnalysis.insights.seasonalPatterns && (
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
                      <div className="space-y-4">
                        <ChartContainer config={chartConfig} className="h-[300px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <RechartsBarChart data={getSeasonalBarData()} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey="month" 
                                tick={{ fontSize: 12 }}
                                angle={-45}
                                textAnchor="end"
                                height={60}
                              />
                              <YAxis 
                                tick={{ fontSize: 12 }}
                                tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                              />
                              <ChartTooltip 
                                content={<ChartTooltipContent />}
                                formatter={(value, name) => [
                                  `${Number(value).toLocaleString()} units`,
                                  'Quantity'
                                ]}
                                labelFormatter={(label) => `Month: ${label}`}
                              />
                              <Bar 
                                dataKey="quantity" 
                                fill="hsl(var(--chart-1))"
                                radius={[4, 4, 0, 0]}
                              />
                            </RechartsBarChart>
                          </ResponsiveContainer>
                        </ChartContainer>
                        
                        {/* Custom Legend */}
                        <div className="flex flex-wrap justify-center gap-3 px-4">
                          {getSeasonalBarData().map((entry, index) => (
                            <div key={entry.month} className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded-sm" 
                                style={{ backgroundColor: 'hsl(var(--chart-1))' }}
                              />
                              <span className="text-sm text-muted-foreground">
                                {entry.month}: {entry.quantity.toLocaleString()} units
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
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
                        {skuAnalysis.insights.seasonalPatterns
                          .sort((a, b) => b.avgQuantity - a.avgQuantity)
                          .slice(0, 6)
                          .map((pattern, index) => (
                          <div key={pattern.month} className="flex items-center justify-between p-2 rounded border">
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded"
                                style={{ backgroundColor: 'hsl(var(--chart-1))' }}
                              />
                              <span className="font-medium">{pattern.month}</span>
                            </div>
                            <div className="text-right">
                              <div className="font-semibold">{pattern.avgQuantity.toLocaleString()}</div>
                              <div className="text-xs text-muted-foreground">
                                {pattern.yearCount} order{pattern.yearCount !== 1 ? 's' : ''}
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

            {/* Forecasts Tab */}
            {/* Customer Analysis Tab */}
            <TabsContent value="customers" className="space-y-4">
              {!customerAnalysis ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">Loading customer analysis...</p>
                    </div>
                  </CardContent>
                </Card>
              ) : customerAnalysis.totalCustomers === 0 ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Customer Data Available</h3>
                      <p className="text-sm text-muted-foreground">
                        Customer data is not available for this SKU.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-4">
                  {/* Top Customers Overview */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        Top Customers ({customerAnalysis.totalCustomers || 0} total)
                      </CardTitle>
                      <CardDescription>
                        Leading customers by purchase volume and engagement
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {(customerAnalysis.topCustomers || []).slice(0, 10).map((customer, index) => (
                          <div key={customer.customerName || index} className="flex items-center justify-between border-b pb-2">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold">
                                {index + 1}
                              </div>
                              <div>
                                <p className="font-medium text-sm">{customer.customerName || 'Unknown Customer'}</p>
                                <p className="text-xs text-muted-foreground">
                                  Active {customer.activeYears || 0} years, {customer.activeMonths || 0} months
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-sm">{(customer.totalQuantity || 0).toLocaleString()} units</p>
                              <p className="text-xs text-muted-foreground">
                                ${(customer.totalAmount || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Customer Purchase Charts - Enhanced with Stable Recharts */}
                  <div className="grid gap-4 md:grid-cols-2">
                    {/* Customer Volume Bar Chart */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <BarChart3 className="h-5 w-5" />
                          Customer Purchase Volume
                        </CardTitle>
                        <CardDescription>
                          Top customers by purchase volume
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ChartContainer
                          config={{
                            quantity: {
                              label: "Purchase Volume",
                              color: "hsl(var(--chart-1))",
                            },
                          }}
                          className="h-[340px]"
                        >
                          <RechartsBarChart
                            data={(customerAnalysis?.topCustomers || []).slice(0, 8).map((customer, index) => ({
                              customer: customer.customerName || 'Unknown',
                              quantity: customer.totalQuantity || 0,
                              rank: index + 1
                            }))}
                            margin={{ top: 10, right: 20, left: 20, bottom: 80 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                            <XAxis 
                              dataKey="customer" 
                              angle={-45}
                              textAnchor="end"
                              height={70}
                              fontSize={10}
                              tick={{ fill: 'hsl(var(--muted-foreground))' }}
                              interval={0}
                            />
                            <YAxis 
                              fontSize={12}
                              tick={{ fill: 'hsl(var(--muted-foreground))' }}
                            />
                            <ChartTooltip 
                              content={<ChartTooltipContent />}
                              formatter={(value, name) => [
                                `${Number(value).toLocaleString()} units`,
                                'Purchase Volume'
                              ]}
                              labelFormatter={(label) => `Customer: ${label}`}
                            />
                            <Bar 
                              dataKey="quantity" 
                              fill="hsl(var(--chart-1))" 
                              radius={[4, 4, 0, 0]}
                              name="Purchase Volume"
                            />
                          </RechartsBarChart>
                        </ChartContainer>
                      </CardContent>
                    </Card>

                    {/* Enhanced Purchase Timeline with Line Chart */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <LineChart className="h-5 w-5" />
                          Purchase Timeline
                        </CardTitle>
                        <CardDescription>
                          Monthly purchase trends over time with detailed activity
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          {/* Quick Stats */}
                          <div className="grid grid-cols-3 gap-4 p-3 bg-muted/30 rounded-lg">
                            <div className="text-center">
                              <div className="text-lg font-bold text-primary">
                                {(customerAnalysis?.customerPurchases || []).length}
                              </div>
                              <div className="text-xs text-muted-foreground">Transactions</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-primary">
                                {Array.from(new Set((customerAnalysis?.customerPurchases || []).map(p => p.year))).length}
                              </div>
                              <div className="text-xs text-muted-foreground">Active Years</div>
                            </div>
                            <div className="text-center">
                              <div className="text-lg font-bold text-primary">
                                {(customerAnalysis?.customerPurchases || [])
                                  .reduce((sum, p) => sum + (p.totalQuantity || 0), 0).toLocaleString()}
                              </div>
                              <div className="text-xs text-muted-foreground">Total Units</div>
                            </div>
                          </div>

                          {/* Line Chart */}
                          <ChartContainer
                            config={{
                              quantity: {
                                label: "Purchase Volume",
                                color: "hsl(var(--chart-2))",
                              },
                            }}
                            className="h-[330px]"
                          >
                            <RechartsLineChart
                              data={(() => {
                                // Aggregate by month/year safely
                                const purchaseMap = new Map();
                                (customerAnalysis?.customerPurchases || []).forEach(purchase => {
                                  const key = `${purchase.year}-${String(purchase.month).padStart(2, '0')}`;
                                  const existing = purchaseMap.get(key) || { 
                                    period: `${purchase.monthName || ''} ${purchase.year || ''}`,
                                    quantity: 0,
                                    month: purchase.month || 0,
                                    year: purchase.year || 0,
                                    customers: new Set()
                                  };
                                  existing.quantity += purchase.totalQuantity || 0;
                                  existing.customers.add(purchase.customerName || 'Unknown');
                                  purchaseMap.set(key, existing);
                                });
                                
                                return Array.from(purchaseMap.values())
                                  .sort((a, b) => {
                                    if (a.year !== b.year) return a.year - b.year;
                                    return a.month - b.month;
                                  })
                                  .slice(-12) // Last 12 months
                                  .map(item => ({
                                    ...item,
                                    customerCount: item.customers.size
                                  }));
                              })()}
                              margin={{ top: 20, right: 30, left: 20, bottom: 80 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                              <XAxis 
                                dataKey="period" 
                                fontSize={11}
                                angle={-45}
                                textAnchor="end"
                                height={80}
                                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                              />
                              <YAxis 
                                fontSize={11} 
                                tick={{ fill: 'hsl(var(--muted-foreground))' }}
                              />
                              <ChartTooltip 
                                content={<ChartTooltipContent />}
                                formatter={(value, name, props) => [
                                  `${Number(value).toLocaleString()} units`,
                                  `${props.payload.customerCount} customer${props.payload.customerCount !== 1 ? 's' : ''}`
                                ]}
                                labelFormatter={(label) => `Period: ${label}`}
                              />
                              <Line 
                                type="monotone" 
                                dataKey="quantity" 
                                stroke="var(--color-quantity)" 
                                strokeWidth={3}
                                dot={{ r: 5, strokeWidth: 2, fill: "var(--color-quantity)" }}
                                activeDot={{ r: 7, strokeWidth: 2, fill: "var(--color-quantity)" }}
                                name="Purchase Volume"
                              />
                              <Legend 
                                verticalAlign="bottom" 
                                height={36}
                                formatter={(value) => `${value}`}
                              />
                            </RechartsLineChart>
                          </ChartContainer>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Recent Activity as Separate Card */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        Recent Activity
                      </CardTitle>
                      <CardDescription>
                        Latest customer purchase transactions
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {(customerAnalysis?.customerPurchases || [])
                          .sort((a, b) => {
                            if (a.year !== b.year) return b.year - a.year;
                            return b.month - a.month;
                          })
                          .slice(0, 6)
                          .map((purchase, index) => (
                            <div key={`${purchase.year}-${purchase.month}-${index}`} 
                                 className="flex items-center justify-between p-3 bg-muted/40 rounded-lg hover:bg-muted/60 transition-colors">
                              <div className="flex items-center gap-3">
                                <div className="text-center min-w-16">
                                  <div className="text-sm font-bold text-primary">
                                    {purchase.monthName}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {purchase.year}
                                  </div>
                                </div>
                                <div className="flex-1">
                                  <div className="text-sm font-medium">
                                    {(purchase.customerName || 'Unknown Customer').length > 50 
                                      ? (purchase.customerName || 'Unknown Customer').substring(0, 50) + '...'
                                      : purchase.customerName || 'Unknown Customer'
                                    }
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {purchase.orderLines || 0} order line{(purchase.orderLines || 0) !== 1 ? 's' : ''} • 
                                    ${(purchase.totalAmount || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-lg font-bold text-primary">
                                  {(purchase.totalQuantity || 0).toLocaleString()}
                                </div>
                                <div className="text-xs text-muted-foreground">units</div>
                              </div>
                            </div>
                          ))}
                        {(customerAnalysis?.customerPurchases || []).length > 6 && (
                          <div className="text-center text-xs text-muted-foreground pt-2">
                            Showing 6 of {(customerAnalysis?.customerPurchases || []).length} transactions
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Customer Distribution - Two Column Layout */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <PieChart className="h-5 w-5" />
                        Customer Distribution
                      </CardTitle>
                      <CardDescription>
                        Purchase volume distribution among all customers
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Donut Chart Column */}
                        <div className="flex flex-col">
                          <ChartContainer
                            config={(() => {
                              const customers = customerAnalysis?.topCustomers || [];
                              const config: any = {};
                              
                              // Show top 8 customers individually, group the rest
                              const topCustomers = customers.slice(0, 8);
                              topCustomers.forEach((customer, index) => {
                                config[`customer${index}`] = {
                                  label: customer.customerName || 'Unknown',
                                  color: COLORS[index % COLORS.length]
                                };
                              });
                              
                              if (customers.length > 8) {
                                config.others = {
                                  label: `Other Customers (${customers.length - 8})`,
                                  color: COLORS[8 % COLORS.length]
                                };
                              }
                              
                              return config;
                            })()}
                            className="h-[380px]">
                            <ResponsiveContainer width="100%" height="100%">
                              <RechartsPieChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                                <Pie
                                  data={(() => {
                                    const customers = customerAnalysis?.topCustomers || [];
                                    const topCustomers = customers.slice(0, 8);
                                    const otherCustomers = customers.slice(8);
                                    
                                    const chartData = topCustomers.map((customer, index) => ({
                                      name: customer.customerName || 'Unknown',
                                      fullName: customer.customerName || 'Unknown',
                                      value: customer.totalQuantity || 0,
                                      fill: COLORS[index % COLORS.length],
                                      percentage: 0,
                                      isGroup: false
                                    }));
                                    
                                    // Add "Others" group if there are more than 8 customers
                                    if (otherCustomers.length > 0) {
                                      const othersTotal = otherCustomers.reduce((sum, c) => sum + (c.totalQuantity || 0), 0);
                                      chartData.push({
                                        name: `Others (${otherCustomers.length})`,
                                        fullName: `${otherCustomers.length} other customers`,
                                        value: othersTotal,
                                        fill: COLORS[8 % COLORS.length],
                                        percentage: 0,
                                        isGroup: true,
                                        customers: otherCustomers
                                      } as any);
                                    }
                                    
                                    // Calculate percentages
                                    const total = chartData.reduce((sum, item) => sum + item.value, 0);
                                    chartData.forEach(item => {
                                      item.percentage = total > 0 ? ((item.value / total) * 100) : 0;
                                    });
                                    
                                    return chartData;
                                  })()}
                                  cx="50%"
                                  cy="50%"
                                  labelLine={false}
                                  label={({ percentage, name }) => {
                                    if (percentage > 5) {
                                      return `${percentage.toFixed(1)}%`;
                                    } else if (percentage > 2) {
                                      return `${percentage.toFixed(0)}%`;
                                    }
                                    return '';
                                  }}
                                  outerRadius={120}
                                  innerRadius={60}
                                  fill="#8884d8"
                                  dataKey="value"
                                >
                                  {(() => {
                                    const customers = customerAnalysis?.topCustomers || [];
                                    const topCustomers = customers.slice(0, 8);
                                    const otherCustomers = customers.slice(8);
                                    
                                    const chartData = topCustomers.map((customer, index) => ({
                                      fill: COLORS[index % COLORS.length]
                                    }));
                                    
                                    if (otherCustomers.length > 0) {
                                      chartData.push({
                                        fill: COLORS[8 % COLORS.length]
                                      });
                                    }
                                    
                                    return chartData.map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={entry.fill} />
                                    ));
                                  })()}
                                </Pie>
                                <ChartTooltip 
                                  content={<ChartTooltipContent />}
                                  formatter={(value, name, props) => {
                                    const payload = props.payload;
                                    if (payload?.isGroup && payload?.customers) {
                                      const customersList = payload.customers
                                        .slice(0, 5)
                                        .map((c: any) => c.customerName || 'Unknown')
                                        .join(', ');
                                      const extraCount = payload.customers.length > 5 ? ` and ${payload.customers.length - 5} more...` : '';
                                      return [
                                        `${Number(value).toLocaleString()} units (${payload.percentage?.toFixed(1) || 0}%)`,
                                        `${payload.fullName}: ${customersList}${extraCount}`
                                      ];
                                    }
                                    return [
                                      `${Number(value).toLocaleString()} units (${payload.percentage?.toFixed(1) || 0}%)`,
                                      payload.fullName || name
                                    ];
                                  }}
                                />
                              </RechartsPieChart>
                            </ResponsiveContainer>
                          </ChartContainer>
                        </div>

                        {/* Customer List Column */}
                        <div className="flex flex-col">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="font-semibold text-lg flex items-center gap-2">
                              <Users className="h-4 w-4" />
                              All Customers ({customerAnalysis?.totalCustomers || 0})
                            </h4>
                            <div className="text-xs text-muted-foreground">
                              Top 8 shown individually
                            </div>
                          </div>
                          
                          {/* Top Customers */}
                          <div className="space-y-3">
                            <div className="text-sm font-medium text-muted-foreground border-b pb-1">
                              Top Customers
                            </div>
                            <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
                              {(customerAnalysis?.topCustomers || []).slice(0, 8).map((customer, index) => {
                                const totalQuantity = customerAnalysis?.topCustomers?.reduce((sum, c) => sum + (c.totalQuantity || 0), 0) || 1;
                                const customerPercentage = ((customer.totalQuantity || 0) / totalQuantity) * 100;
                                
                                return (
                                  <div key={index} className="flex items-center justify-between p-2 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                                    <div className="flex items-center gap-3 flex-1 min-w-0">
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-mono text-muted-foreground w-4">#{index + 1}</span>
                                        <div 
                                          className="w-3 h-3 rounded-full flex-shrink-0" 
                                          style={{ backgroundColor: COLORS[index % COLORS.length] }}
                                        />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="font-medium text-sm truncate" title={customer.customerName}>
                                          {customer.customerName || 'Unknown'}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                          {customerPercentage.toFixed(1)}% of total volume
                                        </div>
                                      </div>
                                    </div>
                                    <div className="text-right flex-shrink-0">
                                      <div className="font-semibold text-sm">
                                        {(customer.totalQuantity || 0).toLocaleString()}
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        units
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                            
                            {/* Other Customers Section */}
                            {(customerAnalysis?.topCustomers || []).length > 8 && (
                              <>
                                <div className="text-sm font-medium text-muted-foreground border-b pb-1 pt-2">
                                  Other Customers ({(customerAnalysis?.topCustomers || []).length - 8})
                                </div>
                                <div className="space-y-1 max-h-[120px] overflow-y-auto pr-2">
                                  {(customerAnalysis?.topCustomers || []).slice(8).map((customer, index) => {
                                    const totalQuantity = customerAnalysis?.topCustomers?.reduce((sum, c) => sum + (c.totalQuantity || 0), 0) || 1;
                                    const customerPercentage = ((customer.totalQuantity || 0) / totalQuantity) * 100;
                                    const actualIndex = index + 8;
                                    
                                    return (
                                      <div key={actualIndex} className="flex items-center justify-between p-1.5 bg-muted/20 rounded hover:bg-muted/30 transition-colors">
                                        <div className="flex items-center gap-2 flex-1 min-w-0">
                                          <span className="text-xs font-mono text-muted-foreground w-6">#{actualIndex + 1}</span>
                                          <div className="flex-1 min-w-0">
                                            <div className="text-xs truncate" title={customer.customerName}>
                                              {customer.customerName || 'Unknown'}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                              {customerPercentage.toFixed(1)}%
                                            </div>
                                          </div>
                                        </div>
                                        <div className="text-right flex-shrink-0">
                                          <div className="text-xs font-medium">
                                            {(customer.totalQuantity || 0).toLocaleString()}
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                                
                                {/* Summary for Others */}
                                <div className="mt-2 p-2 bg-muted/40 rounded-lg border">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <div 
                                        className="w-3 h-3 rounded-full" 
                                        style={{ backgroundColor: COLORS[8 % COLORS.length] }}
                                      />
                                      <span className="text-sm font-medium">
                                        Others Combined
                                      </span>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-sm font-semibold">
                                        {(customerAnalysis?.topCustomers || [])
                                          .slice(8)
                                          .reduce((sum, c) => sum + (c.totalQuantity || 0), 0)
                                          .toLocaleString()} units
                                      </div>
                                      <div className="text-xs text-muted-foreground">
                                        {(((customerAnalysis?.topCustomers || [])
                                          .slice(8)
                                          .reduce((sum, c) => sum + (c.totalQuantity || 0), 0) / 
                                          ((customerAnalysis?.topCustomers || [])
                                          .reduce((sum, c) => sum + (c.totalQuantity || 0), 0) || 1)) * 100).toFixed(1)}%
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Detailed Timeline Table */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Calendar className="h-5 w-5" />
                        Detailed Purchase Timeline
                      </CardTitle>
                      <CardDescription>
                        Complete customer purchase history
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4 max-h-96 overflow-y-auto">
                        {customerAnalysis.customerPurchases && customerAnalysis.customerPurchases.length > 0 ? (
                          Array.from(new Set(customerAnalysis.customerPurchases.map(p => p.year)))
                            .sort((a, b) => b - a)
                            .map(year => (
                              <div key={year} className="space-y-2">
                                <h4 className="font-semibold text-lg border-b pb-1 flex items-center gap-2">
                                  {year}
                                  <span className="text-sm font-normal text-muted-foreground">
                                    ({customerAnalysis.customerPurchases.filter(p => p.year === year).length} transactions)
                                  </span>
                                </h4>
                                <div className="grid gap-2">
                                  {customerAnalysis.customerPurchases
                                    .filter(p => p.year === year)
                                    .sort((a, b) => b.month - a.month)
                                    .map((purchase, index) => (
                                      <div key={`${year}-${purchase.month}-${index}`} 
                                           className="flex items-center justify-between py-3 px-4 bg-muted/50 rounded-lg hover:bg-muted/70 transition-colors">
                                        <div className="flex items-center gap-4">
                                          <div className="text-sm font-medium min-w-[80px] text-primary">
                                            {purchase.monthName || 'Unknown'}
                                          </div>
                                          <div className="text-sm">
                                            <span className="font-medium">{purchase.customerName || 'Unknown Customer'}</span>
                                            <div className="text-xs text-muted-foreground">
                                              {purchase.orderLines || 0} order line{(purchase.orderLines || 0) !== 1 ? 's' : ''}
                                            </div>
                                          </div>
                                        </div>
                                        <div className="text-right text-sm">
                                          <div className="font-semibold text-primary">
                                            {(purchase.totalQuantity || 0).toLocaleString()} units
                                          </div>
                                          <div className="text-muted-foreground">
                                            ${(purchase.totalAmount || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                </div>
                              </div>
                            ))
                        ) : (
                          <div className="text-center text-muted-foreground py-8">
                            No customer purchase data available
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            {/* Forecasts Tab */}
            <TabsContent value="forecasts" className="space-y-4">
              {skuAnalysis.forecastData.length > 0 ? (
                <div className="grid gap-4">
                  {skuAnalysis.forecastData.map((forecast, index) => (
                    <Card key={forecast.executionId}>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <span>Forecast Execution {forecast.executionId}</span>
                          <div className="flex items-center gap-2">
                            {forecast.qaFlag && (
                              <Badge variant="destructive">QA Flagged</Badge>
                            )}
                            {forecast.flatForecast && (
                              <Badge variant="secondary">Flat Forecast</Badge>
                            )}
                            <Badge variant="outline">{forecast.tier}</Badge>
                          </div>
                        </CardTitle>
                        <CardDescription>
                          Created: {forecast.createdDate ? new Date(forecast.createdDate).toLocaleDateString() : 'Unknown'} • 
                          Method: {forecast.method} • 
                          MAPE: {forecast.mape.toFixed(2)}% • 
                          Confidence: {forecast.confidenceScore.toFixed(1)}%
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <h4 className="font-semibold mb-2">Forecast Summary</h4>
                            <div className="space-y-2 text-sm">
                              <div className="flex justify-between">
                                <span>Historical Volume:</span>
                                <span className="font-medium">{forecast.totalVolume.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Forecast Volume:</span>
                                <span className="font-medium">{forecast.totalDemandForecast.toLocaleString()}</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Volume Change:</span>
                                <span className={`font-medium ${
                                  forecast.totalDemandForecast > forecast.totalVolume 
                                    ? 'text-green-600' 
                                    : forecast.totalDemandForecast < forecast.totalVolume 
                                    ? 'text-red-600' 
                                    : 'text-gray-600'
                                }`}>
                                  {((forecast.totalDemandForecast - forecast.totalVolume) / forecast.totalVolume * 100).toFixed(1)}%
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          {forecast.monthlyForecasts.length > 0 && (
                            <div>
                              <h4 className="font-semibold mb-2">Monthly Forecasts</h4>
                              <div className="grid grid-cols-3 gap-1 text-xs">
                                {forecast.monthlyForecasts.slice(0, 12).map((monthly, idx) => (
                                  <div key={idx} className="flex justify-between p-1 border rounded">
                                    <span>{monthly.month.substring(0, 3)}</span>
                                    <span className="font-medium">{monthly.forecast.toLocaleString()}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <AlertCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Forecast Data</h3>
                      {skuAnalysis.basicInfo.lifecycle === 'Obsolete' ? (
                        <div className="text-muted-foreground space-y-2">
                          <p className="font-medium text-red-600">This SKU is marked as Obsolete</p>
                          <p>Obsolete SKUs are not included in forecast runs as they are no longer in production or planned for future sales.</p>
                        </div>
                      ) : skuAnalysis.basicInfo.lifecycle !== 'In Production' ? (
                        <div className="text-muted-foreground space-y-2">
                          <p className="font-medium text-yellow-600">This SKU is not currently in production</p>
                          <p>Only SKUs with "In Production" status are included in regular forecast runs.</p>
                        </div>
                      ) : (
                        <p className="text-muted-foreground">
                          No forecast data available for this SKU. It may not have been included in recent forecast runs.
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Data Tables Tab */}
            <TabsContent value="tables" className="space-y-4">
              <div className="grid gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle>Yearly Summary</CardTitle>
                    <CardDescription>
                      Annual totals and statistics for the selected SKU
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Year</TableHead>
                          <TableHead className="text-right">Orders</TableHead>
                          <TableHead className="text-right">Total Quantity</TableHead>
                          <TableHead className="text-right">Total Amount</TableHead>
                          <TableHead className="text-right">Avg per Order</TableHead>
                          <TableHead>Period</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {skuAnalysis.yearlySummary.map((year) => (
                          <TableRow key={year.year}>
                            <TableCell className="font-medium">{year.year}</TableCell>
                            <TableCell className="text-right">{year.totalOrders.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{year.totalQuantity.toLocaleString()}</TableCell>
                            <TableCell className="text-right">${year.totalAmount.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{year.avgQuantity.toFixed(2)}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {year.firstOrder && year.lastOrder && (
                                `${new Date(year.firstOrder).toLocaleDateString()} - ${new Date(year.lastOrder).toLocaleDateString()}`
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Monthly Detail</CardTitle>
                    <CardDescription>
                      Detailed monthly breakdown of sales data
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Month</TableHead>
                          <TableHead>Year</TableHead>
                          <TableHead className="text-right">Orders</TableHead>
                          <TableHead className="text-right">Quantity</TableHead>
                          <TableHead className="text-right">Amount</TableHead>
                          <TableHead className="text-right">Avg/Order</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {skuAnalysis.historicalData.slice(0, 24).map((record, index) => (
                          <TableRow key={index}>
                            <TableCell className="font-medium">{record.monthName}</TableCell>
                            <TableCell>{record.year}</TableCell>
                            <TableCell className="text-right">{record.orderLines.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{record.totalQuantity.toLocaleString()}</TableCell>
                            <TableCell className="text-right">${record.totalAmount.toLocaleString()}</TableCell>
                            <TableCell className="text-right">{record.avgQuantityPerOrder.toFixed(2)}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    {skuAnalysis.historicalData.length > 24 && (
                      <div className="text-center text-sm text-muted-foreground mt-4">
                        Showing first 24 records of {skuAnalysis.historicalData.length} total
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}

      {!selectedSKU && !loading && !error && (
        <Card>
          <CardContent className="flex items-center justify-center py-12">
            <div className="text-center">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">Select a SKU to Begin</h3>
              <p className="text-muted-foreground">
                Search for and select a SKU above to view detailed sales analysis, trends, and forecasting data.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
