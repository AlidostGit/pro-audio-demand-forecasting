/**
 * Enhanced Demand Forecast Engine V8.5.8 Top Models Chart - Displays top performing model families by volume with Enhanced Engine metrics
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
import { RefreshCw, TrendingUp, Package, AlertCircle, Layers, InfoIcon, Target, Zap, Crown, Star, Circle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { apiFetch } from '@/lib/apiBase';

interface TopModelData {
  modelFamily: string;
  productName: string;
  totalModelForecast: number;
  avgConfidence: number;
  avgMape: number;
  skuCount: number;
  totalWaprScore: number;
  modelTier?: 'Flagship' | 'Core' | 'LongTail';
  brandName?: string;
  enhancedQualityScore?: number;
  seasonalStrength?: number;
  patternConfidence?: number;
}

interface TopModelsResponse {
  topModels: TopModelData[];
  totalRetrieved: number;
  requestedLimit: number;
  generatedAt: string;
}

interface TopModelsChartProps {
  limit?: number;
  refreshKey?: number;
}

export default function TopModelsChart({ limit = 10, refreshKey }: TopModelsChartProps) {
  const [data, setData] = useState<TopModelsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchTopModels();
  }, [limit, refreshKey]);

  const fetchTopModels = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiFetch(`/dashboard/top-models?limit=${limit}`);
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
      const result = await response.json();
      
      if (result.success && result.data) {
        setData(result.data);
      } else {
        throw new Error(result.error || 'Failed to fetch top models data');
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch top models';
      console.error('Top Models fetch error:', err);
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
          icon: Package,
          className: "bg-gray-100 text-gray-700 border-gray-300"
        };
    }
  };

  const getSkuCountBadgeProps = (skuCount: number) => {
    if (skuCount >= 20) {
      return {
        className: "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400 dark:border-emerald-800"
      };
    } else if (skuCount >= 10) {
      return {
        className: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800"
      };
    } else if (skuCount >= 5) {
      return {
        className: "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800"
      };
    } else {
      return {
        className: "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800"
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
            <Layers className="h-5 w-5" />
            Top {limit} Models by Volume
          </CardTitle>
          <CardDescription>
            Loading top performing model families...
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
            <Layers className="h-5 w-5" />
            Top {limit} Models by Volume
          </CardTitle>
          <CardDescription>
            Failed to load top models data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-48 text-center">
            <AlertCircle className="h-12 w-12 text-destructive mb-4" />
            <p className="text-muted-foreground mb-4">
              {error || 'Unable to load top models data'}
            </p>
            <Button onClick={fetchTopModels} variant="outline" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const maxVolume = Math.max(...data.topModels.map(model => model.totalModelForecast));

  return (
    <Card className="bg-gradient-to-br from-slate-50 to-indigo-50 dark:from-slate-950/50 dark:to-indigo-950/50 border-l-4 border-l-indigo-600">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-indigo-600" />
              Top {limit} Models by Volume
              <Badge variant="secondary" className="bg-indigo-100 text-indigo-800 border-indigo-200 ml-2">
                <Zap className="h-3 w-3 mr-1" />
                Enhanced Demand Forecast Engine V8.5.8
              </Badge>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <InfoIcon className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-sm">
                    <p className="text-sm">
                      <strong>Enhanced Demand Forecast Engine V8.5.8 Model Metrics:</strong><br/>
                      • <strong>Confidence:</strong> Enhanced forecast reliability (0-100%)<br/>
                      • <strong>MAPE:</strong> Enhanced prediction accuracy (lower = better)<br/>
                      • <strong>WAPR:</strong> Overall Enhanced Engine performance score (0-100)<br/>
                      • <strong>Tier:</strong> Flagship/Core/LongTail classification
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
            <CardDescription>
              Model families ranked by Enhanced Demand Forecast Engine V8.5.8 forecast volume with tier classification
            </CardDescription>
          </div>
          <Button onClick={fetchTopModels} variant="outline" size="sm" className="border-indigo-200 text-indigo-700 hover:bg-indigo-50">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {data.topModels.map((model, index) => {
            const tierProps = getTierBadgeProps(model.modelTier);
            const TierIcon = tierProps.icon;
            
            return (
              <div key={model.modelFamily} className="group border border-indigo-100 rounded-lg p-3 hover:bg-indigo-50/50 hover:shadow-md transition-all duration-200 bg-white/80 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-7 h-7 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold text-xs shadow-sm">
                      {index + 1}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-sm text-gray-900">{model.productName}</h4>
                        {model.modelTier && (
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge variant="outline" className={`text-xs py-0 px-2 ${tierProps.className} cursor-help`}>
                                  <TierIcon className="h-3 w-3 mr-1" />
                                  {model.modelTier}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent className="max-w-xs">
                                <p className="text-xs">
                                  <strong>{model.modelTier} Tier Classification</strong><br/>
                                  <strong>Flagship:</strong> High-volume, strategic products<br/>
                                  <strong>Core:</strong> Steady performers, reliable demand<br/>
                                  <strong>LongTail:</strong> Specialized, lower-volume items<br/>
                                  Affects confidence calculations and forecast priority
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-muted-foreground font-mono">{model.modelFamily}</p>
                        {model.brandName && (
                          <span className="text-xs text-indigo-600 font-medium">• {model.brandName}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="outline" {...getSkuCountBadgeProps(model.skuCount)} className="text-xs py-0 cursor-help">
                            {model.skuCount} SKUs
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="text-xs">
                            <strong>SKU Portfolio: {model.skuCount} items</strong><br/>
                            Total Stock Keeping Units in this model family<br/>
                            <strong>Color coding:</strong><br/>
                            • Green (20+): Large portfolio<br/>
                            • Blue (10-19): Medium portfolio<br/>
                            • Amber (5-9): Small portfolio<br/>
                            • Gray (&lt;5): Minimal portfolio
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div className="text-right cursor-help">
                            <div className="text-sm font-bold text-indigo-700 border-b border-dotted">{formatVolume(model.totalModelForecast)}</div>
                            <div className="text-xs text-muted-foreground">Enhanced Forecast</div>
                          </div>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">
                            <strong>Enhanced Forecast Volume: {formatVolume(model.totalModelForecast)}</strong><br/>
                            Sum of all SKU forecasts within this model family.<br/>
                            Generated by Enhanced Demand Forecast Engine V8.5.8 using:<br/>
                            • Historical demand patterns<br/>
                            • Seasonal adjustments<br/>
                            • Quality assessments<br/>
                            • Strategic tier weights
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                </div>
                
                {/* Enhanced Volume Bar */}
                <div className="mb-3">
                  <div className="w-full bg-gradient-to-r from-gray-200 to-gray-300 rounded-full h-2 shadow-inner">
                    <div
                      className="bg-gradient-to-r from-indigo-500 to-purple-600 h-2 rounded-full transition-all duration-500 shadow-sm"
                      style={{ width: `${(model.totalModelForecast / maxVolume) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Enhanced Metrics Grid */}
                <div className="grid grid-cols-4 gap-3 text-xs">
                  <div className="text-center bg-green-50 rounded-lg p-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="text-muted-foreground text-xs cursor-help border-b border-dotted mb-1">Confidence</p>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm">
                          <p className="text-xs">
                            <strong>Confidence Score Calculation:</strong><br/>
                            Base: 50% + Data History Bonus + Tier Bonus + Strategic Bonus<br/>
                            <strong>Data History:</strong> +20% (24+ months), +15% (12+ months), +10% (6+ months)<br/>
                            <strong>Tier Bonus:</strong> Flagship +15%, Core +10%, LongTail +5%<br/>
                            <strong>Strategic Bonus:</strong> +10% for strategic SKUs<br/>
                            <strong>Variation Bonus:</strong> +5% for optimal variation (5-30%)<br/>
                            <strong>Range:</strong> 0-95%, higher = more reliable forecast
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <p className={`font-bold text-xs ${getConfidenceColor(model.avgConfidence)}`}>
                      {model.avgConfidence.toFixed(1)}%
                    </p>
                  </div>
                  <div className="text-center bg-blue-50 rounded-lg p-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="text-muted-foreground text-xs cursor-help border-b border-dotted mb-1">MAPE</p>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm">
                          <p className="text-xs">
                            <strong>MAPE (Mean Absolute Percentage Error)</strong><br/>
                            <strong>Formula:</strong> Mean(|Actual - Forecast| / Actual) × 100<br/>
                            <strong>Enhanced Engine uses 4 methods:</strong><br/>
                            • Traditional MAPE (standard calculation)<br/>
                            • Volume-weighted (emphasizes high-volume periods)<br/>
                            • Robust MAPE (outlier-resistant)<br/>
                            • Symmetric MAPE (balanced for over/under forecasts)<br/>
                            <strong>Range:</strong> 0% = perfect, lower = better accuracy
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <p className="font-bold text-xs text-blue-700">
                      {model.avgMape.toFixed(1)}%
                    </p>
                  </div>
                  <div className="text-center bg-purple-50 rounded-lg p-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="text-muted-foreground text-xs cursor-help border-b border-dotted mb-1">WAPR</p>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-sm">
                          <p className="text-xs">
                            <strong>WAPR (Weighted Accuracy Performance Rating)</strong><br/>
                            <strong>Formula:</strong> (Confidence × (100 - MAPE)) ÷ 100<br/>
                            <strong>Example:</strong> 80% confidence, 15% MAPE<br/>
                            WAPR = (80 × (100 - 15)) ÷ 100 = 68<br/>
                            <strong>Interpretation:</strong><br/>
                            • 70+ = Excellent performance<br/>
                            • 50-69 = Good performance<br/>
                            • &lt;50 = Review needed<br/>
                            Combines forecast reliability with accuracy
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                    <p className={`font-bold text-xs ${getWaprColor(model.totalWaprScore)}`}>
                      {model.totalWaprScore.toFixed(1)}
                    </p>
                  </div>
                  {model.enhancedQualityScore && (
                    <div className="text-center bg-amber-50 rounded-lg p-2">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="text-muted-foreground text-xs cursor-help border-b border-dotted mb-1">Quality</p>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p className="text-xs">Enhanced Demand Forecast Engine V8.5.8<br/>Quality Score</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      <p className="font-bold text-xs text-amber-700">
                        {model.enhancedQualityScore.toFixed(1)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        
        {data.totalRetrieved > 0 && (
          <div className="mt-4 pt-4 border-t text-center text-xs text-muted-foreground">
            Showing {data.totalRetrieved} of {data.requestedLimit} requested model families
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