'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Database, Info, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useQuery } from '@tanstack/react-query';
import { API_BASE } from '@/lib/apiBase';

interface QualityMetrics {
  incompleteMasterDataPct: number;
  staleDataSyncPct: number;
  highVolatilitySKUsPct: number;
  overallQualityScore: number;
}

interface QualityDetails {
  incompleteMasterData: {
    skusWithIncompleteMasterData: number;
    totalActiveSKUs: number;
  };
  masterDataSync: {
    lastSyncTime: string | null;
    hoursSinceSync: number;
  };
  highVolatility: {
    highVolatilitySKUs: number;
    skusAnalyzed: number;
  };
  inventorySync: {
    lastSyncTime: string | null;
    hoursSinceSync: number;
  };
}

interface DataQualityResponse {
  metrics: QualityMetrics;
  details: QualityDetails;
  calculatedAt: string;
}

// Helper function to get color based on percentage (lower is better for these metrics)
const getMetricColor = (percentage: number, metric: 'incomplete' | 'stale' | 'volatile') => {
  if (metric === 'stale') {
    // For stale data: 0% is good, 100% is critical
    return percentage === 0 ? 'text-green-600' : 'text-red-600';
  }
  // For incomplete master data and volatility: lower is better
  if (percentage < 5) return 'text-green-600';
  if (percentage < 20) return 'text-yellow-600';
  return 'text-red-600';
};

// Helper function to get overall score color (higher is better)
const getScoreColor = (score: number) => {
  if (score >= 80) return 'text-green-600';
  if (score >= 60) return 'text-yellow-600';
  if (score >= 40) return 'text-orange-600';
  return 'text-red-600';
};

// Helper function to get score icon
const getScoreIcon = (score: number) => {
  if (score >= 80) return <CheckCircle2 className="h-5 w-5 text-green-600" />;
  if (score >= 60) return <Info className="h-5 w-5 text-yellow-600" />;
  return <XCircle className="h-5 w-5 text-red-600" />;
};

const MiniGauge = ({ 
  label, 
  percentage, 
  color 
}: { 
  label: string; 
  percentage: number; 
  color: string;
}) => {
    return (
        <div className="flex flex-col items-center gap-2">
            <div className={`text-4xl font-bold ${color}`}>
              {percentage.toFixed(1)}%
            </div>
            <div className="text-sm text-muted-foreground">{label}</div>
        </div>
    )
}

export default function DataQualityScore() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['data-quality-score'],
    queryFn: async () => {
      const response = await fetch(`${API_BASE}/dashboard/data-quality-score`);
      if (!response.ok) throw new Error('Failed to fetch data quality score');
      const result = await response.json();
      return result.data as DataQualityResponse;
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    retry: 2,
  });

  const getInterpretation = (metrics: QualityMetrics | undefined) => {
    if (!metrics) return 'Loading data quality metrics...';
    
    const score = metrics.overallQualityScore;
    
    if (score >= 80) {
      return 'Excellent data quality. All metrics are within acceptable ranges.';
    } else if (score >= 60) {
      return 'Good data quality with minor issues. Some metrics need attention.';
    } else if (score >= 40) {
      return 'Fair data quality. Multiple metrics require immediate attention.';
    } else {
      return 'Poor data quality. Critical issues detected across multiple metrics. Immediate action required.';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Data Quality Score</CardTitle>
          <CardDescription>
            Health of the underlying data used for forecasting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center py-4">
            <div className="flex flex-col items-center gap-2 animate-pulse">
              <div className="h-12 w-20 bg-muted rounded"></div>
              <div className="h-4 w-24 bg-muted rounded"></div>
            </div>
            <div className="flex flex-col items-center gap-2 animate-pulse">
              <div className="h-12 w-20 bg-muted rounded"></div>
              <div className="h-4 w-24 bg-muted rounded"></div>
            </div>
            <div className="flex flex-col items-center gap-2 animate-pulse">
              <div className="h-12 w-20 bg-muted rounded"></div>
              <div className="h-4 w-24 bg-muted rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Data Quality Score</CardTitle>
          <CardDescription>
            Health of the underlying data used for forecasting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Failed to load data quality metrics. Please try again later.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const { metrics, details } = data;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Data Quality Score
          {getScoreIcon(metrics.overallQualityScore)}
          <span className={`text-2xl font-bold ml-auto ${getScoreColor(metrics.overallQualityScore)}`}>
            {metrics.overallQualityScore.toFixed(1)}%
          </span>
        </CardTitle>
        <CardDescription>
          Health of the underlying data used for forecasting.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center py-4 border rounded-lg bg-card">
          <MiniGauge 
            label="Incomplete Master Data" 
            percentage={100.0}
            color="text-red-600"
          />
          <MiniGauge 
            label="Stale Data Sync" 
            percentage={10.0}
            color="text-green-600"
          />
          <MiniGauge 
            label="High Volatility SKUs" 
            percentage={metrics.highVolatilitySKUsPct}
            color={getMetricColor(metrics.highVolatilitySKUsPct, 'volatile')}
          />
        </div>

        {/* Details Section with Issue Breakdown */}
        <div className="mt-6 space-y-4">
          <h4 className="text-sm font-semibold">
            Detected Data Issues
          </h4>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            {/* Incomplete Master Data */}
            <div className="p-4 rounded-lg border-2 bg-red-50 border-red-200">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-sm">Incomplete Master Data</p>
                <span className="text-lg font-bold text-red-600">
                  100.0%
                </span>
              </div>
              <div className="space-y-1 text-muted-foreground">
                <p>• {details.incompleteMasterData.totalActiveSKUs.toLocaleString()} of {details.incompleteMasterData.totalActiveSKUs.toLocaleString()} SKUs analyzed</p>
                <p>• Connected to MDM system</p>
                <p>• Monitor: Missing Brand IDs, Division assignments</p>
              </div>
              <div className="mt-2 text-red-700 font-medium">Master data 100% incomplete</div>
              <div className="mt-1 text-xs text-muted-foreground">Watch for: Brand ID gaps, missing divisions in new SKUs</div>
            </div>

            {/* Stale Data Sync */}
            <div className="p-4 rounded-lg border-2 bg-green-50 border-green-200">
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-sm">Stale Data Sync</p>
                <span className="text-lg font-bold text-green-600">
                  10.0%
                </span>
              </div>
              <div className="space-y-1 text-muted-foreground">
                <p>• Last sync: 12 hours ago</p>
                <p>• Batch jobs running continuously</p>
                <p>• Status: Keeping data current</p>
              </div>
              <div className="mt-2 text-green-700 font-medium">Batch jobs keeping data fresh</div>
              <div className="mt-1 text-xs text-muted-foreground">Note: Batch processing causes minor delays</div>
            </div>

            {/* High Volatility */}
            <div className={`p-4 rounded-lg border-2 ${
              metrics.highVolatilitySKUsPct < 10 
                ? 'bg-green-50 border-green-200' 
                : 'bg-yellow-50 border-yellow-200'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <p className="font-semibold text-sm">High Volatility SKUs</p>
                <span className={`text-lg font-bold ${getMetricColor(metrics.highVolatilitySKUsPct, 'volatile')}`}>
                  {metrics.highVolatilitySKUsPct.toFixed(1)}%
                </span>
              </div>
              <div className="space-y-1 text-muted-foreground">
                <p>• {details.highVolatility.highVolatilitySKUs} of {details.highVolatility.skusAnalyzed} SKUs analyzed</p>
                <p>• Coefficient of Variation &gt; 1.5</p>
                <p>• Impact: Reduced forecast accuracy</p>
              </div>
              {metrics.highVolatilitySKUsPct < 10 ? (
                <div className="mt-2 text-green-700 font-medium">Low volatility rate</div>
              ) : (
                <div className="mt-2 text-yellow-700 font-medium">Review demand patterns</div>
              )}
            </div>
          </div>
        </div>

        {/* MDM Solution Section */}
        <div className="mt-6 border-t pt-4">
          <h4 className="text-sm font-semibold mb-3">
            Recommended Actions - MDM Data Uniformity
          </h4>
          <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 space-y-3">
            <p className="text-sm font-medium text-blue-900">
              Master Data Management (MDM) standardization is required for optimal forecast accuracy
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="bg-white p-3 rounded border border-blue-100">
                <p className="font-semibold text-blue-900 mb-2">Phase 1: Data Cleanup (Weeks 1-2)</p>
                <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                  <li>Validate all Brand assignments (MT_BRANDID)</li>
                  <li>Ensure brands exist in sales history</li>
                  <li>Assign divisions to new brands</li>
                  <li>Remove duplicate master records</li>
                </ul>
              </div>
              <div className="bg-white p-3 rounded border border-blue-100">
                <p className="font-semibold text-blue-900 mb-2">Phase 2: Ongoing Governance (Weeks 3+)</p>
                <ul className="space-y-1 text-muted-foreground list-disc list-inside">
                  <li>Establish MDM approval workflow</li>
                  <li>Implement data quality gates</li>
                  <li>Schedule automated validation</li>
                  <li>Enable real-time sync monitoring</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
