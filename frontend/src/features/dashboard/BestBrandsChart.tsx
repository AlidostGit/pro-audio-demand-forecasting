/**
 * Enhanced Demand Forecast Engine V8.5.8 Best Performing Brands Chart - Displays top performing brands with Enhanced Engine metrics
 */
import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw, Trophy, Building2, AlertCircle, TrendingUp, InfoIcon, Target, Zap, Crown, Star, Circle, Award } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { apiFetch } from '@/lib/apiBase';

interface BestBrandData {
  brandCode: string;
  brandName: string;
  skuCount: number;
  totalSales: number;
  avgOrderSize: number;
  orderCount: number;
  avgConfidence: number;
  avgMape: number;
  totalForecast: number;
  performanceScore: number;
  brandTier?: 'Flagship' | 'Core' | 'LongTail';
  modelCount?: number;
  enhancedQualityScore?: number;
  seasonalStrength?: number;
  patternConfidence?: number;
}

interface BestBrandsResponse {
  success: boolean;
  data: {
    bestBrands: BestBrandData[];
    totalRetrieved: number;
    requestedLimit: number;
    generatedAt: string;
  };
  cached?: boolean;
  error?: string;
}

interface BestBrandsChartProps {
  limit?: number;
  refreshKey?: number;
}

export default function BestBrandsChart({ limit = 8, refreshKey }: BestBrandsChartProps) {
  const [data, setData] = useState<BestBrandData[] | null>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchBestBrands();
  }, [limit, refreshKey]);

  const fetchBestBrands = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiFetch(`/dashboard/best-brands?limit=${limit}`);
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
      const result: BestBrandsResponse = await response.json();
      
      if (result.success && result.data) {
        setData(result.data.bestBrands);
        setMetadata({
          totalRetrieved: result.data.totalRetrieved,
          requestedLimit: result.data.requestedLimit,
          generatedAt: result.data.generatedAt
        });
      } else {
        throw new Error(result.error || 'Failed to fetch best brands data');
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch best brands';
      console.error('Best Brands fetch error:', err);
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

  const getPerformanceScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400';
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getPerformanceScoreBadge = (score: number) => {
    if (score >= 80) return { color: 'bg-green-100 text-green-800 border-green-200', label: 'Top Performer' };
    if (score >= 60) return { color: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Good' };
    return { color: 'bg-gray-100 text-gray-800 border-gray-200', label: 'Average' };
  };

  const formatVolume = (volume: number) => {
    if (volume >= 1000000) {
      return `${(volume / 1000000).toFixed(1)}M`;
    } else if (volume >= 1000) {
      return `${(volume / 1000).toFixed(1)}K`;
    }
    return volume.toLocaleString();
  };

  const getTierBadgeProps = (tier?: string) => {
    switch(tier) {
      case 'Flagship':
        return {
          icon: Crown,
          className: "bg-gradient-to-r from-yellow-100 to-amber-100 text-amber-900 border-amber-300 font-semibold"
        };
      case 'Core': 
        return {
          icon: Star,
          className: "bg-gradient-to-r from-blue-100 to-indigo-100 text-blue-900 border-blue-300 font-semibold"
        };
      case 'LongTail':
        return {
          icon: Circle,
          className: "bg-gradient-to-r from-gray-100 to-slate-100 text-slate-700 border-slate-300"
        };
      default:
        return {
          icon: Building2,
          className: "bg-gray-100 text-gray-700 border-gray-300"
        };
    }
  };

  if (loading) {
    return (
      <Card className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/50 dark:to-orange-950/50 border-l-4 border-l-amber-600">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-amber-600" />
            Best Performing Brands
            <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-200 ml-2">
              <Zap className="h-3 w-3 mr-1" />
              Enhanced Demand Forecast Engine V8.5.8
            </Badge>
          </CardTitle>
          <CardDescription>
            Loading Enhanced Demand Forecast Engine V8.5.8 brand performance analysis...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-48 gap-3">
            <RefreshCw className="h-8 w-8 animate-spin text-amber-600" />
            <span className="text-muted-foreground font-medium">Analyzing brand performance with Enhanced Demand Forecast Engine V8.5.8...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5" />
            Best Performing Brands
          </CardTitle>
          <CardDescription>
            Failed to load brand performance data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <AlertCircle className="h-8 w-8 text-destructive mb-2" />
            <p className="text-muted-foreground text-sm mb-2">
              {error || 'Unable to load brand performance data'}
            </p>
            <Button onClick={fetchBestBrands} variant="outline" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const maxScore = Math.max(...data.map(brand => brand.performanceScore));

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-5 w-5" />
              Best Performing Brands
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <InfoIcon className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-sm">
                    <p className="text-sm">
                      <strong>Performance Score Formula:</strong><br/>
                      Combines sales volume (logarithmic) + forecast confidence.<br/>
                      Higher scores = better overall performance.<br/>
                      Range: 0-2000+ points
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
            <CardDescription>
              Ranked by Performance Score: sales volume + forecast reliability
            </CardDescription>
          </div>
          <Button onClick={fetchBestBrands} variant="outline" size="sm">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {data.map((brand, index) => {
            const performanceBadge = getPerformanceScoreBadge(brand.performanceScore);
            
            return (
              <div key={brand.brandCode} className="group border rounded-lg p-3 hover:bg-muted/50 transition-colors">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary font-semibold text-xs">
                      {index + 1}
                    </div>
                    <div>
                      <h4 className="font-semibold text-sm">{brand.brandName}</h4>
                      <p className="text-xs text-muted-foreground">{brand.brandCode}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`${performanceBadge.color} text-xs py-0`}>
                      {performanceBadge.label}
                    </Badge>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className={`text-sm font-bold ${getPerformanceScoreColor(brand.performanceScore)} cursor-help border-b border-dotted`}>
                            {brand.performanceScore.toFixed(0)}
                          </span>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm">
                          <p className="text-xs">
                            <strong>Brand Performance Score: {brand.performanceScore.toFixed(0)}</strong><br/>
                            <strong>Formula:</strong> Logarithmic Sales Volume + Average Forecast Confidence<br/>
                            <strong>Components:</strong><br/>
                            • Sales Volume (log-transformed for fair comparison)<br/>
                            • Forecast Confidence (0-100%)<br/>
                            • Order Consistency Rating<br/>
                            <strong>Calculation:</strong> log10(sales) × 1000 + confidence<br/>
                            <strong>Range:</strong> 0-2000+ points, higher = better overall performance
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
                
                {/* Performance Bar */}
                <div className="mb-2">
                  <div className="w-full bg-muted rounded-full h-1.5">
                    <div
                      className="bg-primary h-1.5 rounded-full transition-all duration-300"
                      style={{ width: `${(brand.performanceScore / maxScore) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Enhanced Brand Stats with Tooltips */}
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="text-center">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="text-muted-foreground text-xs cursor-help border-b border-dotted">SKUs</p>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="text-xs">
                            <strong>SKU Count: {brand.skuCount}</strong><br/>
                            Total Stock Keeping Units under this brand<br/>
                            More SKUs = broader product portfolio
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <p className="font-semibold text-xs">
                      {brand.skuCount}
                    </p>
                  </div>
                  <div className="text-center">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="text-muted-foreground text-xs cursor-help border-b border-dotted">Orders</p>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="text-xs">
                            <strong>Total Orders: {brand.orderCount.toLocaleString()}</strong><br/>
                            Historical order transaction count<br/>
                            Used for demand pattern analysis
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <p className="font-semibold text-xs">
                      {brand.orderCount.toLocaleString()}
                    </p>
                  </div>
                  <div className="text-center">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="text-muted-foreground text-xs cursor-help border-b border-dotted">Sales</p>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="text-xs">
                            <strong>Total Sales Volume: {formatVolume(brand.totalSales)}</strong><br/>
                            Historical sales units across all brand SKUs<br/>
                            Key input for Enhanced Demand Forecast Engine forecasting
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <p className="font-semibold text-xs">
                      {formatVolume(brand.totalSales)}
                    </p>
                  </div>
                </div>

                {/* Enhanced Performance Metrics with Tooltips */}
                <div className="grid grid-cols-2 gap-2 text-xs mt-2 pt-2 border-t">
                  <div className="flex justify-between">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-muted-foreground cursor-help border-b border-dotted">Confidence:</span>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm">
                          <p className="text-xs">
                            <strong>Average Brand Confidence</strong><br/>
                            Weighted average of all SKU confidence scores<br/>
                            Based on data history, tier classification, and pattern stability<br/>
                            Range: 0-95%, higher = more reliable forecasts
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <span className="font-semibold">
                      {brand.avgConfidence.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="text-muted-foreground cursor-help border-b border-dotted">MAPE:</span>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm">
                          <p className="text-xs">
                            <strong>Average Brand MAPE</strong><br/>
                            Weighted average prediction accuracy across brand SKUs<br/>
                            Enhanced calculation using multiple methods<br/>
                            Range: 0-100%, lower = better accuracy
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <span className="font-semibold">
                      {brand.avgMape.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        
        {metadata && (
          <div className="mt-4 pt-3 border-t text-center text-xs text-muted-foreground">
            <div className="flex items-center justify-center gap-4">
              <span>Top {metadata.totalRetrieved} brands</span>
              <span>•</span>
              <span>Performance-ranked</span>
            </div>
            {metadata.generatedAt && (
              <div className="mt-1">
                Updated: {new Date(metadata.generatedAt).toLocaleString()}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}