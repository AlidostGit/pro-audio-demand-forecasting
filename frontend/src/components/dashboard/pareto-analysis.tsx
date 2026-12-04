'use client';

import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import {
  AlertCircle,
  TrendingUp,
  Package,
  ChevronLeft,
  ChevronRight,
  Search,
  ArrowUpDown,
  Loader2,
  BarChart3
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ReferenceLine, Cell } from 'recharts';

interface ParetoData {
  ModelCode: string;
  ProductName: string;
  SKUCount: number;
  TotalSalesQty: number;
  TotalRevenue: number;
  RevenueRank: number;
  QtyRank: number;
  CumulativeRevenuePct: number;
  CumulativeQtyPct: number;
  ModelPercentile: number;
  ParetoClass: 'A' | 'B' | 'C';
  ProductTier: 'Flagship' | 'Core' | 'Longtail';
}

interface ParetoSummary {
  totalModels: number;
  totalRevenue: number;
  totalQty: number;
  classA: { models: number; revenue: number; revenuePct: number; modelPct: number };
  classB: { models: number; revenue: number; revenuePct: number; modelPct: number };
  classC: { models: number; revenue: number; revenuePct: number; modelPct: number };
}

interface ParetoAnalysisProps {
  brand?: string;
  category?: string;
}

export default function ParetoAnalysis({ brand = 'all', category = 'all' }: ParetoAnalysisProps) {
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [tierFilter, setTierFilter] = useState<string>('all');
  const [classFilter, setClassFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<string>('RevenueRank');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 25;

  // Fetch data using React Query
  const { data: queryResult, isLoading: loading, error: queryError } = useQuery({
    queryKey: ['pareto-analysis', modelFilter, tierFilter, classFilter, brand, category],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication required');
      }

      // Build query params
      const params = new URLSearchParams();
      if (modelFilter && modelFilter !== 'all') params.append('model', modelFilter);
      if (tierFilter && tierFilter !== 'all') params.append('tier', tierFilter);
      if (classFilter && classFilter !== 'all') params.append('class', classFilter);
      if (brand && brand !== 'all') params.append('brand', brand);
      if (category && category !== 'all') params.append('category', category);

      const response = await fetch(
        `${API_BASE}/supply-chain/pareto-analysis?${params.toString()}`,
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
        console.error('Pareto API error:', result);
        throw new Error(result.error || 'Failed to fetch Pareto analysis data');
      }

      console.log('Pareto data received:', {
        count: result.count,
        total_count: result.total_count,
        summary: result.summary,
        firstRecord: result.data?.[0]
      });

      return result;
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
  });

  const data: ParetoData[] = queryResult?.data || [];
  const summary: ParetoSummary = queryResult?.summary || {
    totalSKUs: 0,
    totalRevenue: 0,
    totalQty: 0,
    classA: { skus: 0, revenue: 0, revenuePct: 0, skuPct: 0 },
    classB: { skus: 0, revenue: 0, revenuePct: 0, skuPct: 0 },
    classC: { skus: 0, revenue: 0, revenuePct: 0, skuPct: 0 }
  };
  const error = queryError ? (queryError instanceof Error ? queryError.message : 'An error occurred') : null;

  // Get unique models for filter dropdown
  const uniqueModels = useMemo(() => {
    const models = new Set(data.map(item => item.ModelCode).filter(Boolean));
    return Array.from(models).sort();
  }, [data]);

  // Filter and sort data
  const filteredAndSortedData = useMemo(() => {
    let filtered = [...data];

    // Apply search filter by ModelCode or ProductName
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        item =>
          item.ModelCode?.toLowerCase().includes(term) ||
          (item.ProductName && item.ProductName.toLowerCase().includes(term))
      );
    }

    // Sort data
    filtered.sort((a, b) => {
      const aValue = a[sortField as keyof ParetoData];
      const bValue = b[sortField as keyof ParetoData];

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
  }, [data, searchTerm, sortField, sortDirection]);

  // Pagination
  const totalPages = Math.ceil(filteredAndSortedData.length / itemsPerPage);
  const paginatedData = filteredAndSortedData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Prepare chart data (top 20 Models for visibility)
  const chartData = useMemo(() => {
    return data.slice(0, 20).map(item => ({
      model: item.ModelCode,
      skuCount: item.SKUCount,
      revenue: item.TotalRevenue,
      cumulativePct: item.CumulativeRevenuePct,
      class: item.ParetoClass
    }));
  }, [data]);

  // Handle sorting
  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  // Class badge color
  const getClassColor = (paretoClass: string) => {
    switch (paretoClass) {
      case 'A':
        return 'bg-emerald-50 text-emerald-700 border-emerald-300';
      case 'B':
        return 'bg-blue-50 text-blue-700 border-blue-300';
      case 'C':
        return 'bg-gray-50 text-gray-700 border-gray-300';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-300';
    }
  };

  // Tier badge color
  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'Flagship':
        return 'bg-amber-50 text-amber-700 border-amber-300';
      case 'Core':
        return 'bg-blue-50 text-blue-700 border-blue-300';
      case 'Longtail':
        return 'bg-gray-50 text-gray-700 border-gray-300';
      default:
        return 'bg-gray-50 text-gray-700 border-gray-300';
    }
  };

  // Chart bar colors
  const getBarColor = (paretoClass: string) => {
    switch (paretoClass) {
      case 'A':
        return '#10b981'; // emerald-500
      case 'B':
        return '#3b82f6'; // blue-500
      case 'C':
        return '#9ca3af'; // gray-400
      default:
        return '#9ca3af';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading Pareto analysis...</span>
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
      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
              Class A - Top 80% Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.classA.models.toLocaleString()} Models</div>
            <p className="text-xs text-muted-foreground mt-1">
              ${(summary.classA.revenue / 1000000).toFixed(1)}M • {summary.classA.modelPct.toFixed(1)}% of models
            </p>
            <div className="mt-2 h-2 w-full bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500" 
                style={{ width: `${summary.classA.revenuePct}%` }}
              ></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-blue-500"></div>
              Class B - Next 15% Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.classB.models.toLocaleString()} Models</div>
            <p className="text-xs text-muted-foreground mt-1">
              ${(summary.classB.revenue / 1000000).toFixed(1)}M • {summary.classB.modelPct.toFixed(1)}% of models
            </p>
            <div className="mt-2 h-2 w-full bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-blue-500" 
                style={{ width: `${summary.classB.revenuePct}%` }}
              ></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-gray-400"></div>
              Class C - Bottom 5% Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.classC.models.toLocaleString()} Models</div>
            <p className="text-xs text-muted-foreground mt-1">
              ${(summary.classC.revenue / 1000000).toFixed(1)}M • {summary.classC.modelPct.toFixed(1)}% of models
            </p>
            <div className="mt-2 h-2 w-full bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gray-400" 
                style={{ width: `${summary.classC.revenuePct}%` }}
              ></div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pareto Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Pareto Chart - Top 20 Models by Revenue
          </CardTitle>
          <CardDescription>
            Bar chart shows model revenue (grouped by SKUs), line shows cumulative percentage. Red line at 80% (Class A/B), amber line at 95% (Class B/C)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <ComposedChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 80 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="model" 
                angle={-45} 
                textAnchor="end" 
                height={100}
                fontSize={11}
              />
              <YAxis 
                yAxisId="left"
                tickFormatter={(value) => `$${(value / 1000000).toFixed(0)}M`}
              />
              <YAxis 
                yAxisId="right"
                orientation="right"
                domain={[0, 100]}
                tickFormatter={(value) => `${value}%`}
              />
              <RechartsTooltip 
                formatter={(value: any, name: string) => {
                  if (name === 'Revenue') return [`$${(Number(value) / 1000000).toFixed(2)}M`, name];
                  if (name === 'Cumulative %') return [`${Number(value).toFixed(1)}%`, name];
                  if (name === 'SKU Count') return [Number(value).toLocaleString(), name];
                  return [value, name];
                }}
                labelFormatter={(label) => `Model: ${label}`}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-white p-3 border rounded shadow-lg">
                        <p className="font-semibold">{data.model}</p>
                        <p className="text-sm text-emerald-600">Revenue: ${(data.revenue / 1000000).toFixed(2)}M</p>
                        <p className="text-sm text-blue-600">Cumulative: {data.cumulativePct.toFixed(1)}%</p>
                        <p className="text-sm text-gray-600">{data.skuCount} SKUs</p>
                        <p className="text-xs text-gray-500 mt-1">Class {data.class}</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <ReferenceLine 
                yAxisId="right"
                y={80} 
                stroke="#ef4444" 
                strokeDasharray="3 3"
                strokeWidth={2}
              />
              <ReferenceLine 
                yAxisId="right"
                y={95} 
                stroke="#f59e0b" 
                strokeDasharray="3 3"
                strokeWidth={2}
              />
              <Bar yAxisId="left" dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} fillOpacity={0.9}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={getBarColor(entry.class)} fillOpacity={0.9} />
                ))}
              </Bar>
              <Line 
                yAxisId="right"
                type="monotone" 
                dataKey="cumulativePct" 
                name="Cumulative %" 
                stroke="#8b5cf6" 
                strokeWidth={3}
                dot={{ r: 4, fill: '#8b5cf6', strokeWidth: 2 }}
              />
              <Legend 
                wrapperStyle={{ paddingTop: '20px' }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle>ABC Classification Table</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {filteredAndSortedData.length} of {data.length} Models
              </p>
            </div>
            
            <div className="flex items-center gap-2 flex-wrap">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search Model or Product..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="pl-8 w-64"
                />
              </div>
              
              {/* Model Filter */}
              <Select value={modelFilter} onValueChange={(value) => {
                setModelFilter(value);
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Models" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Models</SelectItem>
                  {uniqueModels.map((model) => (
                    <SelectItem key={model} value={model}>
                      {model}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Tier Filter */}
              <Select value={tierFilter} onValueChange={(value) => {
                setTierFilter(value);
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="All Tiers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tiers</SelectItem>
                  <SelectItem value="Flagship">Flagship</SelectItem>
                  <SelectItem value="Core">Core</SelectItem>
                  <SelectItem value="Longtail">Longtail</SelectItem>
                </SelectContent>
              </Select>

              {/* Class Filter */}
              <Select value={classFilter} onValueChange={(value) => {
                setClassFilter(value);
                setCurrentPage(1);
              }}>
                <SelectTrigger className="w-32">
                  <SelectValue placeholder="All Classes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Classes</SelectItem>
                  <SelectItem value="A">Class A</SelectItem>
                  <SelectItem value="B">Class B</SelectItem>
                  <SelectItem value="C">Class C</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer" onClick={() => handleSort('RevenueRank')}>
                    <div className="flex items-center">
                      Rank <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer" onClick={() => handleSort('ModelCode')}>
                    <div className="flex items-center">
                      Model <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="cursor-pointer" onClick={() => handleSort('ProductName')}>
                    <div className="flex items-center">
                      Product Name <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => handleSort('SKUCount')}>
                    <div className="flex items-center justify-end">
                      SKU Count <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => handleSort('TotalRevenue')}>
                    <div className="flex items-center justify-end">
                      Revenue <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => handleSort('TotalSalesQty')}>
                    <div className="flex items-center justify-end">
                      Quantity <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right cursor-pointer" onClick={() => handleSort('CumulativeRevenuePct')}>
                    <div className="flex items-center justify-end">
                      Cum. % <ArrowUpDown className="ml-1 h-3 w-3" />
                    </div>
                  </TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Tier</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                      No data available
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedData.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-mono text-sm">{item.RevenueRank}</TableCell>
                      <TableCell className="font-semibold text-sm">{item.ModelCode}</TableCell>
                      <TableCell className="text-sm">{item.ProductName || 'N/A'}</TableCell>
                      <TableCell className="text-right text-sm">
                        <span className="text-muted-foreground">{item.SKUCount} SKUs</span>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${(item.TotalRevenue / 1000000).toFixed(2)}M
                      </TableCell>
                      <TableCell className="text-right">
                        {item.TotalSalesQty.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={cn(
                          "font-medium",
                          item.CumulativeRevenuePct <= 80 ? "text-emerald-600" :
                          item.CumulativeRevenuePct <= 95 ? "text-blue-600" :
                          "text-gray-600"
                        )}>
                          {item.CumulativeRevenuePct.toFixed(1)}%
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(getClassColor(item.ParetoClass))}>
                          {item.ParetoClass}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(getTierColor(item.ProductTier))}>
                          {item.ProductTier}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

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
    </div>
  );
}
