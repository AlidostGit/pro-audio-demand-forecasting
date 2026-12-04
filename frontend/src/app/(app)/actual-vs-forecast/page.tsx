"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChevronLeft, ChevronRight, Search, TrendingUp, TrendingDown, Minus, Music, Radio, Volume2 } from 'lucide-react';
import { apiFetch } from '@/lib/apiBase';

interface MonthlyComparison {
  month: string;
  forecast_qty: number;
  actual_qty: number;
  accuracy: number;
  variance: number;
  notes: string;
}

interface ActualVsForecast {
  model_code: string;
  material_name: string;
  tier: 'Flagship' | 'Core' | 'LongTail';
  total_forecast: number;
  total_actual: number;
  overall_accuracy: number;
  monthly_comparisons: MonthlyComparison[];
  months_compared: number;
}

interface SummaryStats {
  total_skus_compared: number;
  total_forecast_volume: number;
  total_actual_volume: number;
  average_accuracy: number;
  volume_variance: number;
}

interface ActualVsForecastResponse {
  success: boolean;
  data: {
    comparisons: ActualVsForecast[];
    summary_stats: SummaryStats;
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
    filters: {
      search: string;
      tier: string;
    };
  };
  error?: string;
}

// Helper function to get tier badge color with dark theme support
const getTierBadgeColor = (tier: string) => {
  switch (tier) {
    case 'Flagship':
      return 'bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800';
    case 'Core':
      return 'bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
    case 'LongTail':
      return 'bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800';
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800';
  }
};

// Helper function to get accuracy badge color with dark theme support
const getAccuracyBadgeColor = (accuracy: number) => {
  if (accuracy >= 80) return 'bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800';
  if (accuracy >= 60) return 'bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800';
  return 'bg-red-100 text-red-800 border-red-200 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
};

// Helper function to get variance icon with improved colors
const getVarianceIcon = (variance: number) => {
  if (variance > 5) return <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
  if (variance < -5) return <TrendingDown className="h-4 w-4 text-red-600 dark:text-red-400" />;
  return <Minus className="h-4 w-4 text-muted-foreground" />;
};

export default function ActualVsForecastPage() {
  const [data, setData] = useState<ActualVsForecast[]>([]);
  const [summaryStats, setSummaryStats] = useState<SummaryStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [expandedSku, setExpandedSku] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: '20'
      });
      
      if (searchTerm) params.append('search', searchTerm);
      if (tierFilter !== 'all') params.append('tier', tierFilter);
      
      const response = await apiFetch(`/api/actual-vs-forecast?${params}`);
      const result: ActualVsForecastResponse = await response.json();
      
      if (result.success && result.data) {
        setData(result.data.comparisons);
        setSummaryStats(result.data.summary_stats);
        setTotalPages(result.data.pagination.pages);
      } else {
        setError(result.error || 'Failed to fetch data');
      }
    } catch (err) {
      setError('Error connecting to server');
      console.error('Error fetching actual vs forecast data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mounted) {
      fetchData();
    }
  }, [currentPage, mounted]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchData();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const toggleSkuExpansion = (modelCode: string) => {
    setExpandedSku(expandedSku === modelCode ? null : modelCode);
  };

  if (!mounted) {
    return (
      <div className="flex items-center justify-center h-64">
        <Music className="h-8 w-8 animate-pulse text-muted-foreground" />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Volume2 className="h-6 w-6 animate-pulse text-muted-foreground" />
              <Radio className="h-8 w-8 animate-bounce text-muted-foreground" />
            </div>
            <div className="text-lg">Loading actual vs forecast data...</div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Card className="border-red-200">
          <CardHeader>
            <CardTitle className="text-red-800">Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-600">{error}</p>
            <Button 
              onClick={fetchData} 
              className="mt-4"
              variant="outline"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="border-b pb-4">
        <h1 className="text-2xl font-semibold tracking-tight">Actual Sales vs Forecast</h1>
        <p className="text-sm text-gray-600 mt-1">
          Compare monthly actual sales quantities against forecasted quantities for accuracy analysis
        </p>
      </div>

      {/* Summary Cards */}
      {summaryStats && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">SKUs Compared</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.total_skus_compared.toLocaleString()}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Forecast</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.total_forecast_volume.toLocaleString()}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Actual</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summaryStats.total_actual_volume.toLocaleString()}</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Average Accuracy</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{summaryStats.average_accuracy}%</div>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Volume Variance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${summaryStats.volume_variance > 0 ? 'text-emerald-600 dark:text-emerald-400' : summaryStats.volume_variance < 0 ? 'text-red-600 dark:text-red-400' : 'text-muted-foreground'}`}>
                {summaryStats.volume_variance > 0 ? '+' : ''}{summaryStats.volume_variance}%
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search by SKU or Material Name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="pl-10"
                />
              </div>
            </div>
            
            <Select value={tierFilter} onValueChange={setTierFilter}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter by Tier" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tiers</SelectItem>
                <SelectItem value="Flagship">Flagship</SelectItem>
                <SelectItem value="Core">Core</SelectItem>
                <SelectItem value="LongTail">LongTail</SelectItem>
              </SelectContent>
            </Select>
            
            <Button onClick={handleSearch} className="md:w-auto w-full">
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Comparison Results</CardTitle>
          <CardDescription>
            Click on any row to view detailed monthly comparison
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.length > 0 ? (
            <div className="space-y-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU</TableHead>
                    <TableHead>Material Name</TableHead>
                    <TableHead>Tier</TableHead>
                    <TableHead className="text-right">Total Forecast</TableHead>
                    <TableHead className="text-right">Total Actual</TableHead>
                    <TableHead className="text-right">Accuracy</TableHead>
                    <TableHead className="text-right">Months</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((item) => (
                    <>
                      <TableRow 
                        key={item.model_code}
                        className="cursor-pointer hover:bg-muted/50 transition-colors"
                        onClick={() => toggleSkuExpansion(item.model_code)}
                      >
                        <TableCell className="font-medium">{item.model_code}</TableCell>
                        <TableCell className="max-w-xs truncate">{item.material_name}</TableCell>
                        <TableCell>
                          <Badge className={getTierBadgeColor(item.tier)}>
                            {item.tier}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{item.total_forecast.toLocaleString()}</TableCell>
                        <TableCell className="text-right">{item.total_actual.toLocaleString()}</TableCell>
                        <TableCell className="text-right">
                          <Badge className={getAccuracyBadgeColor(item.overall_accuracy)}>
                            {item.overall_accuracy}%
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{item.months_compared}</TableCell>
                      </TableRow>
                      
                      {/* Expanded monthly details */}
                      {expandedSku === item.model_code && (
                        <TableRow style={{ backgroundColor: '#18181b', color: '#e4e4e7' }} className="bg-[#18181b] text-foreground">
                          <TableCell colSpan={7} style={{ backgroundColor: '#18181b', color: '#e4e4e7' }} className="bg-[#18181b] p-0 text-foreground">
                            <div className="p-4 space-y-4 text-foreground" style={{ color: '#e4e4e7' }}>
                              <h4 className="font-medium text-foreground">Monthly Breakdown for {item.model_code}</h4>
                              
                              {/* Monthly Chart */}
                              <div className="h-64">
                                <ResponsiveContainer width="100%" height="100%">
                                  <BarChart data={item.monthly_comparisons}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                    <XAxis 
                                      dataKey="month" 
                                      className="stroke-muted-foreground text-xs"
                                      fontSize={12}
                                    />
                                    <YAxis 
                                      className="stroke-muted-foreground text-xs"
                                      fontSize={12}
                                    />
                                    <Tooltip 
                                      contentStyle={{
                                        backgroundColor: 'hsl(var(--popover))',
                                        border: '1px solid hsl(var(--border))',
                                        borderRadius: '6px',
                                        color: 'hsl(var(--popover-foreground))',
                                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                                      }}
                                    />
                                    <Legend 
                                      wrapperStyle={{
                                        color: 'hsl(var(--muted-foreground))'
                                      }}
                                    />
                                    <Bar dataKey="forecast_qty" fill="hsl(var(--primary))" name="Forecast" radius={[4, 4, 0, 0]} />
                                    <Bar dataKey="actual_qty" fill="hsl(var(--accent))" name="Actual" radius={[4, 4, 0, 0]} />
                                  </BarChart>
                                </ResponsiveContainer>
                              </div>
                              
                              {/* Monthly Table */}
                              <Table>
                                <TableHeader>
                                  <TableRow>
                                    <TableHead>Month</TableHead>
                                    <TableHead className="text-right">Forecast Qty</TableHead>
                                    <TableHead className="text-right">Actual Qty</TableHead>
                                    <TableHead className="text-right">Accuracy</TableHead>
                                    <TableHead className="text-right">Variance</TableHead>
                                    <TableHead>Notes</TableHead>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {item.monthly_comparisons.map((month, index) => (
                                    <TableRow key={index}>
                                      <TableCell className="font-medium">{month.month}</TableCell>
                                      <TableCell className="text-right">{month.forecast_qty.toLocaleString()}</TableCell>
                                      <TableCell className="text-right">{month.actual_qty.toLocaleString()}</TableCell>
                                      <TableCell className="text-right">
                                        <Badge className={getAccuracyBadgeColor(month.accuracy)}>
                                          {month.accuracy}%
                                        </Badge>
                                      </TableCell>
                                      <TableCell className="text-right">
                                        <div className="flex items-center justify-end gap-1">
                                          {getVarianceIcon(month.variance)}
                                          <span>{month.variance > 0 ? '+' : ''}{month.variance}%</span>
                                        </div>
                                      </TableCell>
                                      <TableCell className="text-sm text-gray-600">{month.notes}</TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between">
                  <div className="text-sm text-gray-600">
                    Page {currentPage} of {totalPages}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-600">No comparison data available. Please ensure forecasts have been run and actual sales data exists.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
