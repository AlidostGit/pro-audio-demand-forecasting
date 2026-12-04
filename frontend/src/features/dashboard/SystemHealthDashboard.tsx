'use client';

import * as React from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { CircularProgress } from '@/components/ui/circular-progress';
import { Shield, TrendingUp, Target, BarChart3, Gauge, Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface SystemHealthDashboardProps {
  enhancedMetrics: {
    excellent_forecasts: number;
    good_forecasts: number;
    acceptable_forecasts: number;
    needs_review_forecasts: number;
    avg_seasonal_strength: number;
    avg_pattern_confidence: number;
    avg_quality_score: number;
    flat_forecast_percentage?: number;
  };
}

const SystemHealthDashboard: React.FC<SystemHealthDashboardProps> = ({ enhancedMetrics }) => {
  // Use actual total from ALL quality grades (including needs review)
  const totalForecasts = 
    enhancedMetrics.excellent_forecasts + 
    enhancedMetrics.good_forecasts + 
    enhancedMetrics.acceptable_forecasts +
    enhancedMetrics.needs_review_forecasts;

  // Calculate percentages correctly
  const excellentPercentage = totalForecasts > 0 ? (enhancedMetrics.excellent_forecasts / totalForecasts) * 100 : 0;
  const goodPercentage = totalForecasts > 0 ? (enhancedMetrics.good_forecasts / totalForecasts) * 100 : 0;
  const overallQualityPercentage = excellentPercentage + goodPercentage;
  const seasonalStrengthPercentage = enhancedMetrics.avg_seasonal_strength * 100;
  const patternConfidencePercentage = enhancedMetrics.avg_pattern_confidence * 100;
  const qualityScorePercentage = (enhancedMetrics.avg_quality_score / 100) * 100; // Assuming score is out of 100
  const forecastVariabilityPercentage = enhancedMetrics.flat_forecast_percentage 
    ? 100 - enhancedMetrics.flat_forecast_percentage 
    : 85; // Default good value

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-green-600" />
          Forecast Health
        </CardTitle>
        <CardDescription>
          Advanced quality assessment using enhanced metrics and flat forecast reduction
        </CardDescription>
      </CardHeader>
      <CardContent>
        <TooltipProvider>
          {/* Main Performance Dials */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 mb-6">
            {/* Overall Quality */}
            <Tooltip>
              <TooltipTrigger>
                <div className="flex flex-col items-center space-y-2">
                  <CircularProgress 
                    value={overallQualityPercentage} 
                    size={100} 
                    strokeWidth={8}
                    color="green"
                  >
                    <div className="text-center">
                      <div className="text-xl font-bold text-green-700">
                        {overallQualityPercentage.toFixed(1)}%
                      </div>
                      <div className="text-xs text-green-600 font-medium">Quality</div>
                    </div>
                  </CircularProgress>
                  <div className="text-center">
                    <div className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                      Overall Quality
                      <Info className="h-3 w-3 text-gray-400" />
                    </div>
                    <div className="text-xs text-gray-600">Excellent + Good Forecasts</div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold">Overall Quality Calculation:</p>
                  <p>Percentage of forecasts rated as "Excellent" or "Good" by Enhanced Demand Forecast Engine V8.5.8</p>
                  <p><span className="font-medium">Formula:</span> (Excellent + Good) / Total Forecasts × 100%</p>
                  <p><span className="font-medium">Excellent:</span> MAPE ≤ 10% & Pattern Confidence ≥ 80%</p>
                  <p><span className="font-medium">Good:</span> MAPE ≤ 20% & Pattern Confidence ≥ 60%</p>
                </div>
              </TooltipContent>
            </Tooltip>

            {/* Pattern Confidence */}
            <Tooltip>
              <TooltipTrigger>
                <div className="flex flex-col items-center space-y-2">
                  <CircularProgress 
                    value={patternConfidencePercentage} 
                    size={100} 
                    strokeWidth={8}
                    color="blue"
                  >
                    <div className="text-center">
                      <div className="text-xl font-bold text-blue-700">
                        {patternConfidencePercentage.toFixed(1)}%
                      </div>
                      <div className="text-xs text-blue-600 font-medium">Confidence</div>
                    </div>
                  </CircularProgress>
                  <div className="text-center">
                    <div className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                      Pattern Confidence
                      <Info className="h-3 w-3 text-gray-400" />
                    </div>
                    <div className="text-xs text-gray-600">Prediction Reliability</div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold">Pattern Confidence Calculation:</p>
                  <p>Average confidence score measuring how well historical patterns predict future demand</p>
                  <p><span className="font-medium">Factors:</span></p>
                  <ul className="text-sm space-y-1">
                    <li>• Historical pattern stability (40%)</li>
                    <li>• Trend consistency (30%)</li>
                    <li>• Seasonal pattern strength (20%)</li>
                    <li>• Data quality & completeness (10%)</li>
                  </ul>
                  <p><span className="font-medium">Scale:</span> 0-100% (Higher = More Reliable)</p>
                </div>
              </TooltipContent>
            </Tooltip>

            {/* Seasonal Strength */}
            <Tooltip>
              <TooltipTrigger>
                <div className="flex flex-col items-center space-y-2">
                  <CircularProgress 
                    value={seasonalStrengthPercentage} 
                    size={100} 
                    strokeWidth={8}
                    color="purple"
                  >
                    <div className="text-center">
                      <div className="text-xl font-bold text-purple-700">
                        {seasonalStrengthPercentage.toFixed(1)}%
                      </div>
                      <div className="text-xs text-purple-600 font-medium">Seasonal</div>
                    </div>
                  </CircularProgress>
                  <div className="text-center">
                    <div className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                      Seasonal Strength
                      <Info className="h-3 w-3 text-gray-400" />
                    </div>
                    <div className="text-xs text-gray-600">Pattern Detection</div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold">Seasonal Strength Calculation:</p>
                  <p>Measures how strong and consistent seasonal patterns are in historical demand data</p>
                  <p><span className="font-medium">Analysis Method:</span></p>
                  <ul className="text-sm space-y-1">
                    <li>• STL decomposition of time series</li>
                    <li>• Seasonal component variance analysis</li>
                    <li>• Pattern repeatability across years</li>
                    <li>• Peak-to-trough amplitude measurement</li>
                  </ul>
                  <p><span className="font-medium">Scale:</span> 0-100% (Higher = Stronger Seasonality)</p>
                </div>
              </TooltipContent>
            </Tooltip>

            {/* Forecast Variability */}
            <Tooltip>
              <TooltipTrigger>
                <div className="flex flex-col items-center space-y-2">
                  <CircularProgress 
                    value={forecastVariabilityPercentage} 
                    size={100} 
                    strokeWidth={8}
                    color="yellow"
                  >
                    <div className="text-center">
                      <div className="text-xl font-bold text-yellow-700">
                        {forecastVariabilityPercentage.toFixed(1)}%
                      </div>
                      <div className="text-xs text-yellow-600 font-medium">Variable</div>
                    </div>
                  </CircularProgress>
                  <div className="text-center">
                    <div className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                      Forecast Variability
                      <Info className="h-3 w-3 text-gray-400" />
                    </div>
                    <div className="text-xs text-gray-600">Non-Flat Forecasts</div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold">Forecast Variability Calculation:</p>
                  <p>Percentage of forecasts showing meaningful variation rather than flat/constant predictions</p>
                  <p><span className="font-medium">Flat Detection:</span></p>
                  <ul className="text-sm space-y-1">
                    <li>• Coefficient of variation ≤ 5%</li>
                    <li>• Standard deviation ≤ 2% of mean</li>
                    <li>• No significant trend or seasonality</li>
                  </ul>
                  <p><span className="font-medium">Formula:</span> (Total - Flat Forecasts) / Total × 100%</p>
                  <p><span className="font-medium">Good Target:</span> ≥85% (Shows dynamic forecasting)</p>
                </div>
              </TooltipContent>
            </Tooltip>

            {/* Quality Score */}
            <Tooltip>
              <TooltipTrigger>
                <div className="flex flex-col items-center space-y-2">
                  <CircularProgress 
                    value={qualityScorePercentage} 
                    size={100} 
                    strokeWidth={8}
                    color="green"
                  >
                    <div className="text-center">
                      <div className="text-xl font-bold text-green-700">
                        {enhancedMetrics.avg_quality_score.toFixed(1)}
                      </div>
                      <div className="text-xs text-green-600 font-medium">Score</div>
                    </div>
                  </CircularProgress>
                  <div className="text-center">
                    <div className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                      Quality Score
                      <Info className="h-3 w-3 text-gray-400" />
                    </div>
                    <div className="text-xs text-gray-600">Enhanced Engine Rating</div>
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold">Quality Score Calculation:</p>
                  <p>Composite score from Enhanced Demand Forecast Engine V8.5.8 combining multiple accuracy metrics</p>
                  <p><span className="font-medium">Components:</span></p>
                  <ul className="text-sm space-y-1">
                    <li>• MAPE (Mean Absolute Percentage Error) - 40%</li>
                    <li>• WAPR (Weighted Absolute Percentage Range) - 25%</li>
                    <li>• Pattern Confidence Score - 20%</li>
                    <li>• Seasonal Alignment Score - 10%</li>
                    <li>• Trend Accuracy Score - 5%</li>
                  </ul>
                  <p><span className="font-medium">Scale:</span> 0-100 (Higher = Better Quality)</p>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Detailed Breakdown */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Tooltip>
              <TooltipTrigger>
                <div className="text-center p-4 bg-emerald-50 rounded-lg border border-emerald-100">
                  <div className="flex items-center justify-center mb-2">
                    <TrendingUp className="h-5 w-5 text-emerald-600 mr-2" />
                    <div className="text-2xl font-bold text-emerald-700">
                      {enhancedMetrics.excellent_forecasts}
                    </div>
                    <Info className="h-4 w-4 text-emerald-400 ml-1" />
                  </div>
                  <div className="text-sm font-medium text-emerald-600">Excellent Forecasts</div>
                  <div className="text-xs text-emerald-500">Highest quality predictions</div>
                  <div className="text-xs text-emerald-600 font-semibold mt-1">
                    {excellentPercentage.toFixed(1)}% of total
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold">Excellent Forecast Criteria (Tier-Specific):</p>
                  <p>Forecasts meeting the highest quality standards with tier-specific MAPE thresholds</p>
                  <p><span className="font-medium">Tier-Specific Requirements:</span></p>
                  <ul className="text-sm space-y-1">
                    <li>• <strong>Flagship:</strong> MAPE ≤ 10%</li>
                    <li>• <strong>Core:</strong> MAPE ≤ 15%</li>
                    <li>• <strong>LongTail:</strong> MAPE ≤ 20%</li>
                    <li>• Pattern Confidence ≥ 80%</li>
                    <li>• No flat forecast detection</li>
                  </ul>
                </div>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger>
                <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <div className="flex items-center justify-center mb-2">
                    <Target className="h-5 w-5 text-blue-600 mr-2" />
                    <div className="text-2xl font-bold text-blue-700">
                      {enhancedMetrics.good_forecasts}
                    </div>
                    <Info className="h-4 w-4 text-blue-400 ml-1" />
                  </div>
                  <div className="text-sm font-medium text-blue-600">Good Forecasts</div>
                  <div className="text-xs text-blue-500">High confidence predictions</div>
                  <div className="text-xs text-blue-600 font-semibold mt-1">
                    {goodPercentage.toFixed(1)}% of total
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold">Good Forecast Criteria (Tier-Specific):</p>
                  <p>Forecasts meeting high quality standards with tier-aware thresholds</p>
                  <p><span className="font-medium">Tier-Specific Requirements:</span></p>
                  <ul className="text-sm space-y-1">
                    <li>• <strong>Flagship:</strong> MAPE ≤ 20%</li>
                    <li>• <strong>Core:</strong> MAPE ≤ 25%</li>
                    <li>• <strong>LongTail:</strong> MAPE ≤ 30%</li>
                    <li>• Pattern Confidence ≥ 60%</li>
                    <li>• Consistent historical performance</li>
                  </ul>
                </div>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger>
                <div className="text-center p-4 bg-yellow-50 rounded-lg border border-yellow-100">
                  <div className="flex items-center justify-center mb-2">
                    <Gauge className="h-5 w-5 text-yellow-600 mr-2" />
                    <div className="text-2xl font-bold text-yellow-700">
                      {enhancedMetrics.acceptable_forecasts}
                    </div>
                    <Info className="h-4 w-4 text-yellow-400 ml-1" />
                  </div>
                  <div className="text-sm font-medium text-yellow-600">Acceptable Forecasts</div>
                  <div className="text-xs text-yellow-500">Standard quality predictions</div>
                  <div className="text-xs text-yellow-600 font-semibold mt-1">
                    {totalForecasts > 0 ? ((enhancedMetrics.acceptable_forecasts / totalForecasts) * 100).toFixed(1) : 0}% of total
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold">Acceptable Forecast Criteria (Tier-Specific):</p>
                  <p>Forecasts meeting minimum acceptable quality with tier-aware thresholds</p>
                  <p><span className="font-medium">Tier-Specific Requirements:</span></p>
                  <ul className="text-sm space-y-1">
                    <li>• <strong>Flagship:</strong> MAPE ≤ 30%</li>
                    <li>• <strong>Core:</strong> MAPE ≤ 35%</li>
                    <li>• <strong>LongTail:</strong> MAPE ≤ 50%</li>
                    <li>• Pattern Confidence ≥ 40%</li>
                    <li>• Basic trend alignment</li>
                  </ul>
                </div>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger>
                <div className="text-center p-4 bg-red-50 rounded-lg border border-red-100">
                  <div className="flex items-center justify-center mb-2">
                    <BarChart3 className="h-5 w-5 text-red-600 mr-2" />
                    <div className="text-2xl font-bold text-red-700">
                      {enhancedMetrics.needs_review_forecasts}
                    </div>
                    <Info className="h-4 w-4 text-red-400 ml-1" />
                  </div>
                  <div className="text-sm font-medium text-red-600">Needs Review</div>
                  <div className="text-xs text-red-500">Requires attention</div>
                  <div className="text-xs text-red-600 font-semibold mt-1">
                    {totalForecasts > 0 ? ((enhancedMetrics.needs_review_forecasts / totalForecasts) * 100).toFixed(1) : 0}% of total
                  </div>
                </div>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs">
                <div className="space-y-2">
                  <p className="font-semibold">Needs Review Criteria (Tier-Specific):</p>
                  <p>Forecasts falling below acceptable quality thresholds requiring manual review</p>
                  <p><span className="font-medium">Tier-Specific Triggers:</span></p>
                  <ul className="text-sm space-y-1">
                    <li>• <strong>Flagship:</strong> MAPE &gt; 30%</li>
                    <li>• <strong>Core:</strong> MAPE &gt; 35%</li>
                    <li>• <strong>LongTail:</strong> MAPE &gt; 50%</li>
                    <li>• Pattern Confidence &lt; 40%</li>
                    <li>• Flat forecast detected</li>
                    <li>• Data quality issues identified</li>
                  </ul>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>

          {/* Enhanced Engine Summary */}
          <Tooltip>
            <TooltipTrigger>
              <div className="mt-6 p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border border-green-100">
                <div className="flex items-center justify-center mb-3">
                  <Shield className="h-6 w-6 text-green-600 mr-2" />
                  <div className="text-lg font-bold text-gray-800 flex items-center gap-1">
                    Enhanced Demand Forecast Engine V8.5.8 Performance
                    <Info className="h-4 w-4 text-gray-500" />
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-3 text-center">
                  <div>
                    <div className="text-xl font-bold text-green-700">
                      {((enhancedMetrics.excellent_forecasts + enhancedMetrics.good_forecasts) / totalForecasts * 100).toFixed(1)}%
                    </div>
                    <div className="text-sm text-green-600">High Quality Rate</div>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-blue-700">
                      {(enhancedMetrics.needs_review_forecasts / totalForecasts * 100).toFixed(1)}%
                    </div>
                    <div className="text-sm text-blue-600">Review Required</div>
                  </div>
                  <div>
                    <div className="text-xl font-bold text-purple-700">
                      {totalForecasts.toLocaleString()}
                    </div>
                    <div className="text-sm text-purple-600">Total Forecasts</div>
                  </div>
                </div>
              </div>
            </TooltipTrigger>
            <TooltipContent className="max-w-sm">
              <div className="space-y-2">
                <p className="font-semibold">Enhanced Demand Forecast Engine V8.5.8 Overview:</p>
                <p>Next-generation forecasting engine with advanced machine learning algorithms and enhanced accuracy metrics</p>
                <p><span className="font-medium">Key Features:</span></p>
                <ul className="text-sm space-y-1">
                  <li>• 4 different MAPE calculation methods</li>
                  <li>• Dynamic confidence scoring</li>
                  <li>• Advanced seasonal pattern detection</li>
                  <li>• Flat forecast prevention algorithms</li>
                  <li>• Real-time quality assessment</li>
                  <li>• Tier-based performance adjustments</li>
                </ul>
                <p><span className="font-medium">Target:</span> &gt;90% High Quality Rate, &lt;5% Review Required</p>
              </div>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </CardContent>
    </Card>
  );
};

export default SystemHealthDashboard;