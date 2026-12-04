'use client';

import * as React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface HealthGaugeProps {
  enhancedMetrics?: {
    // Enhanced quality metrics
    excellentQualityPercentage?: number;
    goodQualityPercentage?: number;
    acceptableQualityPercentage?: number;
    needsReviewPercentage?: number;
    avgSeasonalStrength?: number;
    avgPatternConfidence?: number;
    overallConfidence?: number;
    flatForecastPercentage?: number;
    avgVariationCoefficient?: number;
    totalSKUs?: number;
  };
  qaMetrics?: {
    // QA Flag metrics
    pass_rate?: number;
    review_rate?: number;
    quality_pass?: number;
    review_required?: number;
  };
  maseCompliance?: {
    // MASE compliance metrics (Phase 1B)
    overall?: {
      compliance_percentage?: number;
      total_skus?: number;
      compliant_skus?: number;
    };
    flagship?: {
      compliance_percentage?: number;
    };
    core?: {
      compliance_percentage?: number;
    };
    longtail?: {
      compliance_percentage?: number;
    };
  };
  forecastAccuracy?: {
    // Forecast accuracy metrics (MAPE-based)
    mape?: number;
    accuracy?: number;
  };
}

const ForecastHealthGaugeCompact: React.FC<HealthGaugeProps> = ({ 
  enhancedMetrics = {},
  qaMetrics = {},
  maseCompliance = {},
  forecastAccuracy = {}
}) => {
  const [isClient, setIsClient] = React.useState(false);

  React.useEffect(() => {
    setIsClient(true);
  }, []);

  // DEBUG: Log MASE compliance data
  React.useEffect(() => {
    console.log('[HealthGauge] MASE compliance prop:', maseCompliance);
    console.log('[HealthGauge] Overall compliance percentage:', maseCompliance?.overall?.compliance_percentage);
    console.log('[HealthGauge] Forecast accuracy prop:', forecastAccuracy);
  }, [maseCompliance, forecastAccuracy]);

  // Extract metrics with defaults
  const passRate = qaMetrics?.pass_rate ?? 0;
  const maseComplianceRate = maseCompliance?.overall?.compliance_percentage ?? 0;
  const forecastAccuracyRate = forecastAccuracy?.accuracy ?? (forecastAccuracy?.mape != null ? 100 - forecastAccuracy.mape : 0);
  
  // DEBUG: Log extracted rate
  console.log('[HealthGauge] Extracted maseComplianceRate:', maseComplianceRate);
  console.log('[HealthGauge] Extracted forecastAccuracyRate:', forecastAccuracyRate);
  
  const confidence = enhancedMetrics?.overallConfidence ?? 0;
  const patternConfidence = enhancedMetrics?.avgPatternConfidence ?? 0;
  const seasonalStrength = enhancedMetrics?.avgSeasonalStrength ?? 0;
  const flatForecastPct = enhancedMetrics?.flatForecastPercentage ?? 0;
  const excellentPct = enhancedMetrics?.excellentQualityPercentage ?? 0;
  const goodPct = enhancedMetrics?.goodQualityPercentage ?? 0;
  const acceptablePct = enhancedMetrics?.acceptableQualityPercentage ?? 0;
  const reviewPct = enhancedMetrics?.needsReviewPercentage ?? 0;

  // Calculate component scores (0-100 scale)
  // UPDATED WEIGHTS - QA Pass REMOVED (backwards system)
  
  // 1. Forecast Accuracy Score (35% weight) - PRIMARY: MAPE-based business metric
  const accuracyScore = forecastAccuracyRate; // Already 0-100
  
  // 2. MASE Compliance Score (35% weight) - Statistical compliance
  const maseScore = maseComplianceRate; // Already 0-100
  
  // 3. Confidence Score (20% weight) - Model's self-assessment
  const confidenceScore = confidence;
  
  // 4. Pattern Quality Score (10% weight) - Pattern detection & seasonality
  const patternQuality = ((patternConfidence * 0.6) + (seasonalStrength * 0.4)) * 100;

  // Calculate Overall Health Score - QA REMOVED until hybrid system deployed
  const healthScore = Math.round(
    accuracyScore * 0.35 +        // 35% - Forecast Accuracy (MAPE-based business outcome)
    maseScore * 0.35 +            // 35% - MASE Compliance (statistical quality)
    confidenceScore * 0.20 +      // 20% - Model Confidence
    patternQuality * 0.10         // 10% - Pattern Quality
  );

  // Determine health status
  const getHealthStatus = (score: number) => {
    if (score >= 90) return { status: 'Excellent', color: '#059669', grade: 'A+' };
    if (score >= 80) return { status: 'Great', color: '#10b981', grade: 'A' };
    if (score >= 70) return { status: 'Good', color: '#22c55e', grade: 'B' };
    if (score >= 60) return { status: 'Fair', color: '#84cc16', grade: 'C' };
    if (score >= 50) return { status: 'Concerning', color: '#eab308', grade: 'D' };
    if (score >= 40) return { status: 'Poor', color: '#f59e0b', grade: 'E' };
    if (score >= 30) return { status: 'Critical', color: '#f97316', grade: 'F' };
    return { status: 'Failing', color: '#ef4444', grade: 'F-' };
  };

  const healthStatus = getHealthStatus(healthScore);
  const trend = 0; // Placeholder - can be calculated from historical data when available

  // Multi-color gauge segments
  const segments = [
    { color: "#ef4444", value: 12.5 }, // Red (0-12.5)
    { color: "#f97316", value: 12.5 }, // Orange (12.5-25)
    { color: "#f59e0b", value: 12.5 }, // Amber (25-37.5)
    { color: "#eab308", value: 12.5 }, // Yellow (37.5-50)
    { color: "#84cc16", value: 12.5 }, // Lime (50-62.5)
    { color: "#22c55e", value: 12.5 }, // Green (62.5-75)
    { color: "#10b981", value: 12.5 }, // Emerald (75-87.5)
    { color: "#059669", value: 12.5 }, // Teal (87.5-100)
  ];

  // Breakdown data - QA REMOVED until hybrid system deployed
  const breakdownData = [
    { 
      key: 'accuracy', 
      label: 'Accuracy', 
      value: accuracyScore, 
      weight: 35,
      color: '#3b82f6', // Blue - PRIMARY business metric
      target: 80
    },
    { 
      key: 'mase', 
      label: 'MASE', 
      value: maseScore, 
      weight: 35,
      color: '#059669', // Green - Statistical quality
      target: 90
    },
    { 
      key: 'confidence', 
      label: 'Confidence', 
      value: confidenceScore, 
      weight: 20,
      color: '#8b5cf6', // Purple - Model confidence
      target: 75
    },
    { 
      key: 'pattern', 
      label: 'Pattern', 
      value: patternQuality, 
      weight: 10,
      color: '#eab308', // Yellow - Pattern detection
      target: 70
    },
  ];

  // Generate narrative based on score and components
  const getHealthNarrative = () => {
    const sorted = [...breakdownData].sort((a, b) => 
      (a.value - a.target) - (b.value - b.target)
    );
    const weakest = sorted[0];
    const strongest = sorted[sorted.length - 1];
    
    const trendText = trend > 0 ? "improving" : trend < 0 ? "declining" : "stable";
    const accuracyText = `${accuracyScore.toFixed(1)}%`;
    const maseText = `${maseScore.toFixed(1)}%`;

    if (healthScore >= 90) {
      return `System is excellent and ${trendText}. Forecast accuracy (${accuracyText}) and MASE compliance (${maseText}) both exceed targets. Continue monitoring.`;
    } else if (healthScore >= 80) {
      return `Performance is great and ${trendText}. Accuracy (${accuracyText}) and MASE (${maseText}) are solid. ${weakest.label} (${weakest.value.toFixed(0)}%) shows room for improvement.`;
    } else if (healthScore >= 70) {
      return `Performance is good and ${trendText}. ${weakest.label} (${weakest.value.toFixed(0)}%) needs attention to reach ${weakest.target}% target. Accuracy (${accuracyText}) is acceptable.`;
    } else if (healthScore >= 60) {
      return `Health is fair but ${trendText}. Accuracy (${accuracyText}) and ${weakest.label} (${weakest.value.toFixed(0)}%) below target (${weakest.target}%). Action plan recommended.`;
    } else if (healthScore >= 50) {
      return `Health is concerning and ${trendText}. ${weakest.label} (${weakest.value.toFixed(0)}%) is critically low. Forecast accuracy (${accuracyText}) needs improvement. Immediate attention needed.`;
    } else {
      return `Health is critical (${healthScore}). Urgent action required. Accuracy (${accuracyText}), MASE (${maseText}), and ${weakest.label} (${weakest.value.toFixed(0)}%) failing. System review needed immediately.`;
    }
  };

  return (
    <div className="rounded-lg border bg-card text-card-foreground shadow-sm h-full flex flex-col">
      <div className="p-6 pb-4">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold leading-none tracking-tight">Forecast Quality Score</h3>
            <p className="text-sm text-muted-foreground mt-1.5">Accuracy + quality + confidence metrics</p>
          </div>
          {trend !== 0 && (
            <div className={`flex items-center gap-1 text-xs font-medium ${trend > 0 ? 'text-emerald-600' : 'text-red-500'}`}>
              {trend > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
              {trend > 0 ? '+' : ''}{trend}%
            </div>
          )}
        </div>

        {/* Compact centered layout */}
        <div className="flex flex-col items-center gap-4">
          {/* Gauge - properly sized and centered */}
          <div className="flex items-center justify-center py-2">
            <div className="h-36 w-36 shrink-0 relative">
              {isClient && (
                <svg viewBox="0 0 250 150" preserveAspectRatio="xMidYMid meet" className="h-full w-full">
                  <g transform="translate(125, 125)">
                    {/* Draw multi-color segments */}
                    {segments.map((segment, index) => {
                      const startAngle = 180 + (index * 22.5);
                      const endAngle = 180 + ((index + 1) * 22.5);
                      const innerRadius = 70;
                      const outerRadius = 100;
                      
                      const x1 = Math.cos((startAngle * Math.PI) / 180) * innerRadius;
                      const y1 = Math.sin((startAngle * Math.PI) / 180) * innerRadius;
                      const x2 = Math.cos((endAngle * Math.PI) / 180) * innerRadius;
                      const y2 = Math.sin((endAngle * Math.PI) / 180) * innerRadius;
                      const x3 = Math.cos((endAngle * Math.PI) / 180) * outerRadius;
                      const y3 = Math.sin((endAngle * Math.PI) / 180) * outerRadius;
                      const x4 = Math.cos((startAngle * Math.PI) / 180) * outerRadius;
                      const y4 = Math.sin((startAngle * Math.PI) / 180) * outerRadius;
                      
                      return (
                        <path
                          key={index}
                          d={`M ${x1} ${y1} A ${innerRadius} ${innerRadius} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${outerRadius} ${outerRadius} 0 0 0 ${x4} ${y4} Z`}
                          fill={segment.color}
                          stroke="none"
                        />
                      );
                    })}
                  </g>
                </svg>
              )}
              
              <div className="absolute inset-0 flex flex-col items-center justify-end pb-2 pointer-events-none">
                <span className="text-4xl font-bold leading-none" style={{ color: healthStatus.color }}>
                  {healthScore}
                </span>
                <span className="text-sm text-muted-foreground font-medium mt-2 leading-none">
                  {healthStatus.status}
                </span>
              </div>
            </div>
          </div>

          {/* Breakdown rail + labels - full width below gauge */}
          <div className="w-full space-y-3">
            {/* Component breakdown with weighted proportions */}
            <div className="h-2.5 w-full rounded-md bg-muted overflow-hidden flex gap-[1px]">
              {breakdownData.map(item => (
                <div
                  key={item.key}
                  title={`${item.label}: ${item.value.toFixed(1)}% (${item.weight}% weight)`}
                  style={{ 
                    width: `${item.weight}%`, 
                    background: item.color,
                    opacity: item.value >= item.target ? 1 : 0.6
                  }}
                  className="h-full transition-opacity"
                />
              ))}
            </div>

            {/* Component labels with values - grid layout */}
            <ul className="grid grid-cols-5 gap-x-2 gap-y-1.5">
              {breakdownData.map(item => (
                <li key={item.key} className="flex flex-col text-[10px]">
                  <div className="flex items-center gap-1">
                    <div 
                      className="w-2 h-2 rounded-sm shrink-0" 
                      style={{ background: item.color }}
                    />
                    <span className="text-muted-foreground truncate">{item.label}</span>
                  </div>
                  <span className={`font-semibold ml-3 ${item.value >= item.target ? 'text-foreground' : 'text-orange-600'}`}>
                    {item.value.toFixed(0)}%
                  </span>
                </li>
              ))}
            </ul>

            {/* Narrative - compact */}
            <p className="text-xs text-muted-foreground leading-relaxed pt-2 border-t">
              {getHealthNarrative()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForecastHealthGaugeCompact;
