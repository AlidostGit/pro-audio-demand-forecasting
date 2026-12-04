/**
 * Brand Timeline Chart - Interactive line chart showing brand performance over time
 */
import React, { useState, useEffect, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, Calendar, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { apiFetch } from '@/lib/apiBase';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

interface MonthData {
  month: string;
  monthStart: string;
  sales: number;
  quantity: number;
  orders: number;
  growthRate: number;
}

interface BrandTimelineData {
  brands: Record<string, MonthData[]>;
  totalBrands: number;
  monthsRequested: number;
  generatedAt: string;
}

interface BrandTimelineResponse {
  success: boolean;
  data: BrandTimelineData;
  cached?: boolean;
  error?: string;
}

interface BrandTimelineChartProps {
  limit?: number;
  months?: number;
  refreshKey?: number;
}

export default function BrandTimelineChart({ 
  limit = 10, 
  months = 12, 
  refreshKey 
}: BrandTimelineChartProps) {
  const [data, setData] = useState<BrandTimelineData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const { toast } = useToast();

  // Format month for display
  const formatMonth = (monthStr: string) => {
    try {
      const [year, month] = monthStr.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1);
      return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    } catch {
      return monthStr;
    }
  };

  // Prepare chart data for selected brands
  const chartData = useMemo(() => {
    if (!data || selectedBrands.length === 0) return [];
    
    // Get all unique months from selected brands
    const allMonths = new Set<string>();
    selectedBrands.forEach(brand => {
      if (data.brands[brand]) {
        data.brands[brand].forEach(monthData => allMonths.add(monthData.month));
      }
    });
    
    // Sort months chronologically
    const sortedMonths = Array.from(allMonths).sort();
    
    // Build chart data with all brands
    return sortedMonths.map(month => {
      const dataPoint: any = {
        month,
        monthName: formatMonth(month)
      };
      
      // Add data for each selected brand
      selectedBrands.forEach(brand => {
        const brandData = data.brands[brand];
        const monthData = brandData?.find(m => m.month === month);
        dataPoint[brand] = monthData?.sales || 0;
      });
      
      return dataPoint;
    });
  }, [data, selectedBrands]);

  useEffect(() => {
    fetchTimelineData();
  }, [limit, months, refreshKey]);

  const fetchTimelineData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiFetch(`/dashboard/brand-timeline?limit=${limit}&months=${months}`);
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
      const result: BrandTimelineResponse = await response.json();
      
      if (result.success && result.data) {
        setData(result.data);
        // Auto-select first brand only
        const brandNames = Object.keys(result.data.brands);
        if (brandNames.length > 0) {
          setSelectedBrands([brandNames[0]]);
        }
      } else {
        throw new Error(result.error || 'Failed to fetch brand timeline data');
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch brand timeline';
      console.error('Brand Timeline fetch error:', err);
      setError(errorMessage);
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Format currency for tooltips
  const formatCurrency = (value: number) => {
    if (value >= 1000000000) {
      return `$${(value / 1000000000).toFixed(1)}B`;
    } else if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`;
    }
    return `$${value.toLocaleString()}`;
  };

  // Colors for each brand line
  const brandColors = [
    '#2563eb', // Blue
    '#dc2626', // Red  
    '#059669', // Green
    '#7c3aed', // Purple
    '#ea580c', // Orange
    '#0891b2', // Cyan
    '#be185d', // Pink
    '#4338ca', // Indigo
    '#0d9488', // Teal
    '#a21caf'  // Fuchsia
  ];

  const getBrandColor = (brandIndex: number) => {
    return brandColors[brandIndex % brandColors.length];
  };

  const toggleBrand = (brand: string) => {
    // Always select only the clicked brand to show its 12-month history
    setSelectedBrands([brand]);
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Brand Performance Timeline
          </CardTitle>
          <CardDescription>
            Loading brand performance timeline...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-48">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data || Object.keys(data.brands).length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Brand Performance Timeline
          </CardTitle>
          <CardDescription>
            Failed to load brand timeline data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <AlertCircle className="h-8 w-8 text-destructive mb-2" />
            <p className="text-muted-foreground text-sm mb-2">
              {error || 'No timeline data available'}
            </p>
            <Button onClick={fetchTimelineData} variant="outline" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const brandNames = Object.keys(data.brands);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Calendar className="h-5 w-5" />
              Brand Performance Timeline
            </CardTitle>
            <CardDescription>
              {months}-month performance trends for top brands
            </CardDescription>
          </div>
          <Button onClick={fetchTimelineData} variant="outline" size="sm">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Brand Selector */}
        <div className="flex flex-wrap gap-2">
          {brandNames.map((brand, index) => (
            <Badge
              key={brand}
              variant={selectedBrands.includes(brand) ? "default" : "secondary"}
              className={`cursor-pointer transition-all duration-200 flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full ${
                selectedBrands.includes(brand) 
                  ? 'bg-primary text-primary-foreground shadow-lg hover:bg-primary/90 ring-2 ring-primary/20' 
                  : 'bg-secondary/50 text-secondary-foreground hover:bg-secondary shadow-md hover:shadow-lg hover:scale-105'
              }`}
              onClick={() => toggleBrand(brand)}
              style={selectedBrands.includes(brand) ? {
                backgroundColor: getBrandColor(index),
                borderColor: getBrandColor(index),
                color: 'white'
              } : {}}
            >
              {selectedBrands.includes(brand) ? (
                <Eye className="h-3.5 w-3.5" />
              ) : (
                <EyeOff className="h-3.5 w-3.5 opacity-60" />
              )}
              {brand}
            </Badge>
          ))}
        </div>

        {/* Chart */}
        {!data || Object.keys(data.brands).length === 0 ? (
          <div className="h-96 flex items-center justify-center border-2 border-dashed border-muted-foreground/25 rounded-lg">
            <div className="text-center text-muted-foreground">
              <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">No data available</p>
              <p className="text-sm">Failed to load brand timeline data</p>
            </div>
          </div>
        ) : (
          <div className="h-96 bg-card border border-border rounded-lg p-4 shadow-sm">
            <h3 className="text-lg font-semibold mb-4">
              {selectedBrands.length > 0 ? `${selectedBrands[0]} - Monthly Sales Trends` : 'Brand Performance Timeline'}
            </h3>
            <ChartContainer
              config={{
                sales: {
                  label: "Sales",
                  color: "hsl(var(--chart-1))",
                },
              }}
              className="h-[300px]"
            >
              <LineChart
                data={chartData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="monthName" />
                <YAxis 
                  tickFormatter={(value) => {
                    if (value >= 1000000000) return `$${(value / 1000000000).toFixed(1)}B`;
                    if (value >= 1000000) return `$${(value / 1000000).toFixed(0)}M`;
                    if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
                    return `$${value}`;
                  }}
                />
                <ChartTooltip content={<ChartTooltipContent />} />
                {selectedBrands.map((brand, index) => (
                  <Line
                    key={brand}
                    type="monotone"
                    dataKey={brand}
                    stroke={getBrandColor(index)}
                    strokeWidth={3}
                    dot={{ fill: getBrandColor(index), r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                ))}
              </LineChart>
            </ChartContainer>
          </div>
        )}

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-6 p-4 bg-muted/20 border border-border/50 rounded-lg text-center backdrop-blur-sm">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Brands</p>
            <p className="text-lg font-bold text-foreground">{brandNames.length}</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Period</p>
            <p className="text-lg font-bold text-foreground">{months} months</p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Data Points</p>
            <p className="text-lg font-bold text-accent-foreground">{chartData.length}</p>
          </div>
        </div>

        {/* Footer */}
        {data?.generatedAt && (
          <div className="pt-2 border-t text-center text-xs text-muted-foreground">
            Updated: {new Date(data.generatedAt).toLocaleString()}
          </div>
        )}
      </CardContent>
    </Card>
  );
}