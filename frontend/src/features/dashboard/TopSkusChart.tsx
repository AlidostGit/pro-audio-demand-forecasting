/**
 * Enhanced Demand Forecast Engine V8.5.8 Top SKUs Chart - Displays top performing SKUs by volume with Enhanced Engine metrics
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
import { RefreshCw, TrendingUp, Package, AlertCircle, Target, Zap, Crown, Star, Circle, Box } from 'lucide-react';
import { apiService } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { apiFetch } from '@/lib/apiBase';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface TopSkuData {
  modelCode: string;
  materialName: string;
  tier: 'Flagship' | 'Core' | 'LongTail';
  method: string;
  totalForecast: number;
  confidence: number;
  mape: number;
  status: string;
  qaFlag: boolean;
  flatForecast: boolean;
  waprScore: number;
  brandName?: string;
  modelFamily?: string;
  enhancedQualityScore?: number;
  seasonalStrength?: number;
  patternConfidence?: number;
}

interface TopSkusResponse {
  topSkus: TopSkuData[];
  totalRetrieved: number;
  requestedLimit: number;
  generatedAt: string;
}

interface TopSkusChartProps {
  limit?: number;
  refreshKey?: number;
}

export default function TopSkusChart({ limit = 10, refreshKey }: TopSkusChartProps) {
  const [data, setData] = useState<TopSkusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchTopSkus();
  }, [limit, refreshKey]);

  const fetchTopSkus = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiFetch(`/dashboard/top-skus?limit=${limit}`);
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      
      if (result.success && result.data) {
        setData(result.data);
      } else {
        throw new Error(result.error || 'Failed to fetch top SKUs data');
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch top SKUs';
      console.error('Top SKUs fetch error:', err);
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

  const getTierBadgeProps = (tier: string) => {
    switch (tier) {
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
          icon: Box,
          className: "bg-gray-100 text-gray-700 border-gray-300"
        };
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 80) return 'text-green-600 dark:text-green-400';
    if (confidence >= 60) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getWaprColor = (waprScore: number) => {
    if (waprScore >= 70) return 'text-green-600 dark:text-green-400';
    if (waprScore >= 50) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const formatVolume = (volume: number) => {
    if (volume >= 1000000) {
      return `${(volume / 1000000).toFixed(1)}M`;
    } else if (volume >= 1000) {
      return `${(volume / 1000).toFixed(1)}K`;
    }
    return volume.toLocaleString();
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Top {limit} SKUs by Volume
          </CardTitle>
          <CardDescription>
            Loading top performing SKUs...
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

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Top {limit} SKUs by Volume
          </CardTitle>
          <CardDescription>
            Failed to load top SKUs data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <p className="text-muted-foreground mb-4">
              {error || 'Unable to load top SKUs data'}
            </p>
            <Button onClick={fetchTopSkus} variant="outline" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const maxVolume = Math.max(...data.topSkus.map(sku => sku.totalForecast));

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Top {limit} SKUs by Volume
            </CardTitle>
            <CardDescription>
              Highest forecasted volume SKUs with performance metrics
            </CardDescription>
          </div>
          <Button onClick={fetchTopSkus} variant="outline" size="sm">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {data.topSkus.map((sku, index) => (
            <div key={sku.modelCode} className="group border rounded-lg p-4 hover:bg-muted/50 transition-colors">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary font-semibold text-sm">
                    {index + 1}
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm">{sku.modelCode}</h4>
                    <p className="text-xs text-muted-foreground">{sku.materialName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge variant="outline" {...getTierBadgeProps(sku.tier)} className="cursor-help">
                          {sku.tier}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-xs">
                          <strong>SKU Tier: {sku.tier}</strong><br/>
                          <strong>Flagship:</strong> High-volume strategic SKUs<br/>
                          <strong>Core:</strong> Steady performers with reliable demand<br/>
                          <strong>LongTail:</strong> Specialized, lower-volume products<br/>
                          Determines forecast confidence bonuses and analysis priority
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  {sku.qaFlag && (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="destructive" className="text-xs cursor-help">
                            QA
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="text-xs">
                            <strong>Quality Assurance Flag</strong><br/>
                            This forecast requires manual review<br/>
                            Triggered by unusual patterns or quality thresholds
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </div>
              </div>
              
              {/* Volume Bar */}
              <div className="mb-3">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Forecast Volume</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="font-semibold cursor-help border-b border-dotted">{formatVolume(sku.totalForecast)}</span>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-xs">
                          <strong>Enhanced Demand Forecast Engine V8.5.8 Forecast</strong><br/>
                          Individual SKU volume prediction<br/>
                          Based on: Historical patterns + Seasonal analysis + Quality assessment
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ width: `${(sku.totalForecast / maxVolume) * 100}%` }}
                  />
                </div>
              </div>

              {/* Enhanced Metrics with Tooltips */}
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div className="text-center">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="text-muted-foreground cursor-help border-b border-dotted">Confidence</p>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-xs">
                          <strong>Enhanced Demand Forecast Engine V8.5.8 Confidence</strong><br/>
                          Data history + Tier classification + Pattern stability<br/>
                          Higher % = more reliable forecast
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <p className={`font-semibold ${getConfidenceColor(sku.confidence)}`}>
                    {sku.confidence.toFixed(1)}%
                  </p>
                </div>
                <div className="text-center">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="text-muted-foreground cursor-help border-b border-dotted">MAPE</p>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-xs">
                          <strong>Mean Absolute Percentage Error</strong><br/>
                          Enhanced calculation using multiple methods<br/>
                          Lower % = better prediction accuracy
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <p className="font-semibold">
                    {sku.mape.toFixed(1)}%
                  </p>
                </div>
                <div className="text-center">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="text-muted-foreground cursor-help border-b border-dotted">WAPR Score</p>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs">
                        <p className="text-xs">
                          <strong>Weighted Accuracy Performance Rating</strong><br/>
                          Formula: (Confidence × (100 - MAPE)) ÷ 100<br/>
                          70+ = Excellent, 50-69 = Good, &lt;50 = Review
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <p className={`font-semibold ${getWaprColor(sku.waprScore)}`}>
                    {sku.waprScore.toFixed(1)}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {data.totalRetrieved > 0 && (
          <div className="mt-4 pt-4 border-t text-center text-xs text-muted-foreground">
            Showing {data.totalRetrieved} of {data.requestedLimit} requested SKUs
            {data.generatedAt && (
              <span className="block mt-1">
                Generated: {new Date(data.generatedAt).toLocaleString()}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
