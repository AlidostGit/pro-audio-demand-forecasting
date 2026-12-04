/**
 * Quality Metrics Chart - Displays quality and performance metrics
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
import { RefreshCw, ShieldCheck, AlertTriangle, TrendingUp, InfoIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { apiFetch } from '@/lib/apiBase';

interface QualityMetricsData {
  // Enhanced Demand Forecast Engine V8.5.8 Metrics
  totalSKUs: number;
  qaFlaggedCount: number;
  qaFlaggedPercentage: number;
  flatForecastCount: number;
  flatForecastPercentage: number;
  overallConfidence: number;
  overallMAPE: number;
  highConfidencePercentage: number;
  lowMAPEPercentage: number;
  qualityScore: number;
  generatedAt: string;
  
  // Enhanced Metrics from Demand Forecast Engine V8.5.8
  enhancedMAPE: number;
  wapeScore: number;
  excellentQualityPercentage: number;
  goodQualityPercentage: number;
  acceptableQualityPercentage: number;
  needsReviewPercentage: number;
  avgSeasonalStrength: number;
  avgPatternConfidence: number;
  avgVariationCoefficient: number;
  enhancedQualityGrade: string;
  flatForecastReduction: number;
}

interface HealthMetric {
  name: string;
  value: string;
  status: 'healthy' | 'warning' | 'critical';
  message: string;
  actionRequired: string;
  icon: React.ReactNode;
  percentage?: number;
}

interface QualityMetricsResponse {
  success: boolean;
  data: QualityMetricsData;
  cached?: boolean;
  error?: string;
}

interface QualityMetricsProps {
  refreshKey?: number;
}

// Enhanced Demand Forecast Engine V8.5.8 Health Calculation
const calculateHealthMetrics = (data: QualityMetricsData): HealthMetric[] => {
  const healthMetrics: HealthMetric[] = [];

  // 1. Enhanced Overall Quality Health (using Enhanced Demand Forecast Engine V8.5.8)
  let qualityStatus: 'healthy' | 'warning' | 'critical' = 'healthy';
  let qualityMessage = 'Enhanced Demand Forecast Engine V8.5.8 performing excellently';
  let qualityAction = 'Continue monitoring enhanced forecasting';
  
  // Use enhanced quality grade for better assessment
  const excellentAndGood = (data.excellentQualityPercentage || 0) + (data.goodQualityPercentage || 0);
  const enhancedScore = excellentAndGood > 0 ? excellentAndGood : data.qualityScore;
  
  if (enhancedScore < 50) {
    qualityStatus = 'critical';
    qualityMessage = 'Enhanced engine quality below expectations';
    qualityAction = 'Review Enhanced Demand Forecast Engine V8.5.8 parameters';
  } else if (enhancedScore < 75) {
    qualityStatus = 'warning';
    qualityMessage = 'Enhanced quality could be improved';
    qualityAction = 'Fine-tune Enhanced Demand Forecast Engine V8.5.8 settings';
  }

  healthMetrics.push({
    name: 'Enhanced Overall Quality',
    value: `${enhancedScore.toFixed(1)}%`,
    status: qualityStatus,
    message: qualityMessage,
    actionRequired: qualityAction,
    icon: <ShieldCheck className="h-5 w-5" />,
    percentage: enhancedScore
  });

  // 2. Enhanced Forecast Accuracy Health (Enhanced MAPE + WAPE)
  let accuracyStatus: 'healthy' | 'warning' | 'critical' = 'healthy';
  let accuracyMessage = 'Enhanced Demand Forecast Engine V8.5.8 accuracy is excellent';
  let accuracyAction = 'Maintain Enhanced Demand Forecast Engine V8.5.8 settings';
  
  // Use Enhanced MAPE for better accuracy assessment
  const enhancedMAPE = data.enhancedMAPE || data.overallMAPE;
  
  if (enhancedMAPE > 40) {
    accuracyStatus = 'critical';
    accuracyMessage = 'Enhanced MAPE indicates accuracy issues';
    accuracyAction = 'Review Enhanced Demand Forecast Engine V8.5.8 parameters';
  } else if (enhancedMAPE > 25) {
    accuracyStatus = 'warning';
    accuracyMessage = 'Enhanced MAPE could be improved';
    accuracyAction = 'Fine-tune Enhanced Demand Forecast Engine V8.5.8';
  }

  healthMetrics.push({
    name: 'Enhanced Forecast Accuracy',
    value: `${enhancedMAPE.toFixed(1)}% Enhanced MAPE`,
    status: accuracyStatus,
    message: accuracyMessage,
    actionRequired: accuracyAction,
    icon: <TrendingUp className="h-5 w-5" />,
    percentage: Math.max(0, 100 - enhancedMAPE)
  });

  // 3. Quality Issues Health
  let issuesStatus: 'healthy' | 'warning' | 'critical' = 'healthy';
  let issuesMessage = 'Minimal quality issues';
  let issuesAction = 'Continue standard monitoring';
  
  if (data.qaFlaggedPercentage > 20) {
    issuesStatus = 'critical';
    issuesMessage = 'High number of quality flags';
    issuesAction = 'Investigate QA flagged items immediately';
  } else if (data.qaFlaggedPercentage > 10) {
    issuesStatus = 'warning';
    issuesMessage = 'Moderate quality issues present';
    issuesAction = 'Review QA flagged forecasts';
  }

  healthMetrics.push({
    name: 'Quality Issues',
    value: `${data.qaFlaggedCount} flagged (${data.qaFlaggedPercentage.toFixed(1)}%)`,
    status: issuesStatus,
    message: issuesMessage,
    actionRequired: issuesAction,
    icon: <AlertTriangle className="h-5 w-5" />,
    percentage: Math.max(0, 100 - data.qaFlaggedPercentage)
  });

  // 4. Enhanced Forecast Variability (Demand Forecast Engine V8.5.8 Improvement)
  let flatStatus: 'healthy' | 'warning' | 'critical' = 'healthy';
  let flatMessage = 'Enhanced Demand Forecast Engine V8.5.8 variability excellent';
  let flatAction = 'Enhanced variation enforcement working';
  
  // Enhanced flat forecast detection with improved thresholds
  const flatReduction = data.flatForecastReduction || 0;
  const enhancedFlatRate = data.flatForecastPercentage * (1 - flatReduction);
  
  if (enhancedFlatRate > 25) {
    flatStatus = 'critical';
    flatMessage = 'Enhanced flat forecast reduction needed';
    flatAction = 'Check Enhanced Demand Forecast Engine V8.5.8 variation enforcement';
  } else if (enhancedFlatRate > 15) {
    flatStatus = 'warning';
    flatMessage = 'Enhanced variability could be improved';
    flatAction = 'Fine-tune Enhanced Demand Forecast Engine V8.5.8 parameters';
  }

  healthMetrics.push({
    name: 'Enhanced Forecast Variability',
    value: `${data.flatForecastCount} flat (${enhancedFlatRate.toFixed(1)}% after reduction)`,
    status: flatStatus,
    message: flatMessage,
    actionRequired: flatAction,
    icon: <TrendingUp className="h-5 w-5" />,
    percentage: Math.max(0, 100 - enhancedFlatRate)
  });

  return healthMetrics;
};

const getHealthStatusColor = (status: 'healthy' | 'warning' | 'critical') => {
  switch (status) {
    case 'healthy': return 'text-green-600 bg-green-50 border-green-200';
    case 'warning': return 'text-orange-600 bg-orange-50 border-orange-200';
    case 'critical': return 'text-red-600 bg-red-50 border-red-200';
  }
};

const getHealthStatusBadge = (status: 'healthy' | 'warning' | 'critical') => {
  switch (status) {
    case 'healthy': return 'bg-green-100 text-green-800 hover:bg-green-200';
    case 'warning': return 'bg-orange-100 text-orange-800 hover:bg-orange-200';
    case 'critical': return 'bg-red-100 text-red-800 hover:bg-red-200';
  }
};

export default function QualityMetricsChart({ refreshKey }: QualityMetricsProps) {
  const [data, setData] = useState<QualityMetricsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showHealthView, setShowHealthView] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchQualityMetrics();
  }, [refreshKey]);

  const fetchQualityMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiFetch('/dashboard/enhanced-quality-metrics');
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }
      
      const result: QualityMetricsResponse = await response.json();
      
      if (result.success && result.data) {
        setData(result.data);
      } else {
        throw new Error(result.error || 'Failed to fetch quality metrics');
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch quality metrics';
      console.error('Quality Metrics fetch error:', err);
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

  const getQualityScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600 dark:text-green-400';
    if (score >= 75) return 'text-yellow-600 dark:text-yellow-400';
    return 'text-red-600 dark:text-red-400';
  };

  const getQualityScoreBadge = (score: number) => {
    if (score >= 85) return { 
      color: 'bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400 dark:border-green-700', 
      label: 'Excellent' 
    };
    if (score >= 70) return { 
      color: 'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-700', 
      label: 'Good' 
    };
    if (score >= 50) return { 
      color: 'bg-yellow-100 text-yellow-800 border-yellow-300 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-700', 
      label: 'Fair' 
    };
    return { 
      color: 'bg-red-100 text-red-800 border-red-300 dark:bg-red-900/30 dark:text-red-400 dark:border-red-700', 
      label: 'Needs Attention' 
    };
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            Quality Metrics
          </CardTitle>
          <CardDescription>
            Loading quality and performance metrics...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-32">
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
            <ShieldCheck className="h-5 w-5" />
            Quality Metrics
          </CardTitle>
          <CardDescription>
            Failed to load quality metrics
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center h-32 text-center">
            <AlertTriangle className="h-8 w-8 text-destructive mb-2" />
            <p className="text-muted-foreground text-sm mb-2">
              {error || 'Unable to load quality metrics'}
            </p>
            <Button onClick={fetchQualityMetrics} variant="outline" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const qualityBadge = getQualityScoreBadge(data.qualityScore);

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-5 w-5" />
              {showHealthView ? 'System Health Metrics' : 'Quality Metrics'}
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <InfoIcon className="h-4 w-4 text-muted-foreground cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent className="max-w-sm">
                    <p className="text-sm">
                      {showHealthView ? (
                        <>
                          <strong>Health Status:</strong><br/>
                          🟢 Healthy: No action needed<br/>
                          🟡 Warning: Review recommended<br/>
                          🔴 Critical: Immediate attention required
                        </>
                      ) : (
                        <>
                          <strong>Quality Score Formula:</strong><br/>
                          Combines confidence (40%) + accuracy (30%) + issues (30%)<br/>
                          Range: 0-100%, Higher = Better Quality<br/>
                          85%+ = Excellent, 70-84% = Good, 50-69% = Fair
                        </>
                      )}
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </CardTitle>
            <CardDescription>
              {showHealthView 
                ? 'Actionable health insights with attention indicators'
                : 'Overall forecast quality combining confidence, accuracy, and issues'
              }
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={() => setShowHealthView(!showHealthView)} 
              variant="outline" 
              size="sm"
            >
              {showHealthView ? 'Show Metrics' : 'Health View'}
            </Button>
            <Button onClick={fetchQualityMetrics} variant="outline" size="sm">
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showHealthView ? (
          /* Health Metrics Gauge View */
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {calculateHealthMetrics(data).map((metric, index) => (
                <div key={metric.name} className="relative">
                  {/* Gauge Container */}
                  <div className="flex flex-col items-center p-4 bg-gradient-to-br from-slate-50 to-white rounded-xl border shadow-sm hover:shadow-md transition-all">
                    
                    {/* Gauge SVG */}
                    <div className="relative w-32 h-20 mb-4">
                      <svg className="w-full h-full" viewBox="0 0 100 60">
                        {/* Background Arc */}
                        <path
                          d="M 10 50 A 40 40 0 0 1 90 50"
                          fill="none"
                          stroke="#e5e7eb"
                          strokeWidth="8"
                          strokeLinecap="round"
                        />
                        
                        {/* Progress Arc */}
                        <path
                          d="M 10 50 A 40 40 0 0 1 90 50"
                          fill="none"
                          stroke={
                            metric.status === 'healthy' ? '#22c55e' :
                            metric.status === 'warning' ? '#f59e0b' : '#ef4444'
                          }
                          strokeWidth="8"
                          strokeLinecap="round"
                          strokeDasharray={`${(metric.percentage || 0) * 1.26} 126`}
                          className="transition-all duration-1000 ease-out"
                        />
                        
                        {/* Needle */}
                        <g transform={`rotate(${((metric.percentage || 0) * 1.8) - 90} 50 50)`}>
                          <line
                            x1="50"
                            y1="50"
                            x2="50"
                            y2="20"
                            stroke="#374151"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r="3"
                            fill="#374151"
                          />
                        </g>
                        

                      </svg>
                      
                      {/* Status Indicator */}
                      <div className={`absolute -top-2 -right-2 w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                        metric.status === 'healthy' ? 'bg-green-100 text-green-600' :
                        metric.status === 'warning' ? 'bg-orange-100 text-orange-600' : 'bg-red-100 text-red-600'
                      }`}>
                        {metric.status === 'healthy' ? '✓' : 
                         metric.status === 'warning' ? '⚠' : '✗'}
                      </div>
                    </div>
                    
                    {/* Health Score Below Gauge */}
                    <div className="text-center mb-3">
                      <div className="text-3xl font-bold text-gray-800">
                        {(metric.percentage || 0).toFixed(0)}%
                      </div>
                      <div className="text-xs text-gray-500 font-medium">
                        Health Score
                      </div>
                    </div>
                    
                    {/* Metric Info */}
                    <div className="text-center w-full">
                      <div className="flex items-center justify-center gap-2 mb-1">
                        {metric.icon}
                        <h4 className="font-semibold text-sm text-gray-800">{metric.name}</h4>
                      </div>
                      
                      <div className="text-lg font-bold text-gray-900 mb-1">
                        {metric.value}
                      </div>
                      
                      <Badge className={`${getHealthStatusBadge(metric.status)} text-xs mb-2`}>
                        {metric.status === 'healthy' ? 'Healthy' : 
                         metric.status === 'warning' ? 'Warning' : 'Critical'}
                      </Badge>
                      
                      <div className="text-xs text-gray-600 mb-2">
                        {metric.message}
                      </div>
                      
                      {metric.status !== 'healthy' && (
                        <div className="text-xs p-2 bg-gray-50 rounded border-l-2 border-current">
                          <strong>Action:</strong> {metric.actionRequired}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            {/* Overall System Health Summary */}
            <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-gray-800 mb-1">System Health Overview</h3>
                  <p className="text-sm text-gray-600">
                    {calculateHealthMetrics(data).filter(m => m.status === 'critical').length > 0 ? 
                      '🔴 Critical issues require immediate attention' :
                     calculateHealthMetrics(data).filter(m => m.status === 'warning').length > 0 ?
                      '🟡 Some metrics need review and optimization' :
                      '🟢 All systems operating within healthy parameters'
                    }
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-800">
                    {data.qualityScore}%
                  </div>
                  <div className="text-xs text-gray-500">Overall Score</div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Original Quality Metrics View */
          <>
            {/* Quality Score with Progress Ring */}
        <div className="text-center p-3 bg-gradient-to-br from-muted/50 to-muted/30 rounded-lg border">
          <div className="flex items-center justify-center gap-2 mb-2">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium text-muted-foreground">Overall Quality Score</span>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="relative inline-flex items-center justify-center cursor-help">
                  <div className={`text-3xl font-bold ${getQualityScoreColor(data.qualityScore)} border-b border-dotted`}>
                    {data.qualityScore}%
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">
                  <strong>Quality Score: {data.qualityScore}%</strong><br/>
                  Composite score of forecast reliability<br/>
                  Based on confidence, accuracy & quality issues
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <Badge variant="outline" className={`mt-2 ${qualityBadge.color}`}>
            {qualityBadge.label}
          </Badge>
        </div>

        {/* Key Performance Indicators */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="text-center p-2 bg-green-50 dark:bg-green-900/20 rounded border border-green-200 dark:border-green-800 cursor-help">
                  <div className="font-semibold text-green-700 dark:text-green-400 text-lg">
                    {data.highConfidencePercentage}%
                  </div>
                  <div className="text-green-600 dark:text-green-500 font-medium">High Confidence</div>
                  <div className="text-muted-foreground mt-1">≥80% confident</div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Percentage of SKUs with ≥80% forecast confidence</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="text-center p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800 cursor-help">
                  <div className="font-semibold text-blue-700 dark:text-blue-400 text-lg">
                    {data.lowMAPEPercentage}%
                  </div>
                  <div className="text-blue-600 dark:text-blue-500 font-medium">High Accuracy</div>
                  <div className="text-muted-foreground mt-1">≤20% MAPE</div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Percentage of SKUs with ≤20% prediction error (MAPE)</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="text-center p-2 bg-amber-50 dark:bg-amber-900/20 rounded border border-amber-200 dark:border-amber-800 cursor-help">
                  <div className="font-semibold text-amber-700 dark:text-amber-400 text-lg">
                    {data.overallConfidence}%
                  </div>
                  <div className="text-amber-600 dark:text-amber-500 font-medium">Avg Confidence</div>
                  <div className="text-muted-foreground mt-1">Portfolio avg</div>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Average forecast confidence across all SKUs</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Issues Alert Section */}
        {(data.qaFlaggedPercentage > 0 || data.flatForecastPercentage > 0) && (
          <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <span className="text-sm font-medium text-red-700 dark:text-red-400">Quality Issues</span>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              {data.qaFlaggedPercentage > 0 && (
                <div className="flex justify-between">
                  <span className="text-red-600 dark:text-red-400">QA Flagged</span>
                  <span className="font-semibold text-red-700 dark:text-red-300">
                    {data.qaFlaggedPercentage}% ({data.qaFlaggedCount})
                  </span>
                </div>
              )}
              {data.flatForecastPercentage > 0 && (
                <div className="flex justify-between">
                  <span className="text-orange-600 dark:text-orange-400">Flat Forecasts</span>
                  <span className="font-semibold text-orange-700 dark:text-orange-300">
                    {data.flatForecastPercentage}% ({data.flatForecastCount})
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Performance Summary */}
        <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Portfolio MAPE</span>
            <span className={`font-semibold ${data.overallMAPE <= 30 ? 'text-green-600' : data.overallMAPE <= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
              {data.overallMAPE}%
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total SKUs</span>
            <span className="font-semibold">
              {data.totalSKUs.toLocaleString()}
            </span>
          </div>
        </div>

            {/* Summary */}
            <div className="pt-2 border-t text-center text-xs text-muted-foreground">
              <div className="flex items-center justify-center gap-4">
                <span>Total SKUs: {data.totalSKUs.toLocaleString()}</span>
                <span>•</span>
                <span>QA Issues: {data.qaFlaggedCount}</span>
              </div>
              {data.generatedAt && (
                <div className="mt-1">
                  Updated: {new Date(data.generatedAt).toLocaleString()}
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}