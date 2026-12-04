'use client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { API_BASE } from '@/lib/apiBase';

interface QualityCardData {
  tier: string;
  sku_count: number;
  percentage: number;
  forecast_quality_score: number;
  health_status: string;
  accuracy_score: number;
  mase_score: number;
  confidence_score: number;
  pattern_score: number;
  volatility_score: number;
}

interface ForecastQualityGridData {
  overall: QualityCardData;
  by_tier: QualityCardData[];
  generatedAt: string;
}

const getHealthColor = (status: string) => {
  switch (status) {
    case 'Excellent':
      return 'text-green-600 bg-green-50 border-green-200';
    case 'Good':
      return 'text-green-500 bg-green-50 border-green-100';
    case 'Fair':
      return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    case 'Concerning':
      return 'text-orange-600 bg-orange-50 border-orange-200';
    case 'Critical':
      return 'text-red-600 bg-red-50 border-red-200';
    default:
      return 'text-gray-600 bg-gray-50 border-gray-200';
  }
};

const getTierTooltip = (tier: string) => {
  if (tier === 'Overall') {
    return (
      <div className="space-y-2 text-sm">
        <p className="font-semibold">Overall Portfolio Score</p>
        <p>Business-focused quality score based on forecast accuracy and sales data.</p>
        <div className="pt-2 border-t">
          <p className="font-medium mb-1">Calculation Method:</p>
          <ul className="space-y-1 text-xs">
            <li><strong>Business Accuracy (70%):</strong> Forecast performance against actual sales</li>
            <li><strong>Demand Stability (20%):</strong> Volatility and pattern consistency. Lower volatility = more predictable demand</li>
            <li><strong>Alert Indicators (10%):</strong> Forecast quality flags and confidence issues</li>
          </ul>
        </div>
        <div className="pt-2 border-t">
          <p className="font-medium mb-1">Score Ranges (Pro Audio Industry):</p>
          <ul className="space-y-1 text-xs">
            <li><strong>EXCELLENT (≥65):</strong> WAPE &lt;35% - Outstanding for project-based sales</li>
            <li><strong>GOOD (52-65):</strong> WAPE 35-48% - Strong performance</li>
            <li><strong>FAIR (42-52):</strong> WAPE 48-58% - Acceptable given volatility</li>
            <li><strong>NEEDS REVIEW (&lt;42):</strong> WAPE &gt;58% - Requires attention</li>
          </ul>
        </div>
      </div>
    );
  } else if (tier === 'Flagship') {
    return (
      <div className="space-y-2 text-sm">
        <p className="font-semibold">Flagship Tier</p>
        <p>High-value products with stable demand patterns.</p>
        <div className="pt-2 border-t">
          <p className="font-medium mb-1">Tier Criteria:</p>
          <ul className="space-y-1 text-xs">
            <li><strong>Typical Profile:</strong> High volume, mature products, low volatility</li>
            <li><strong>Expected Score:</strong> 55-65 (GOOD range)</li>
          </ul>
        </div>
        <div className="pt-2 border-t">
          <p className="font-medium mb-1">Score Components:</p>
          <ul className="space-y-1 text-xs">
            <li><strong>Business Accuracy (70%):</strong> Usually 80-95 (CV &lt;0.5, stable demand)</li>
            <li><strong>Demand Stability (20%):</strong> Usually 85-95 (12-24+ months history)</li>
            <li><strong>Quality Alerts (10%):</strong> Usually 70-80 (strong seasonal patterns)</li>
          </ul>
        </div>
        <p className="text-xs pt-2 border-t">
          Flagship products typically achieve the highest quality scores due to stable demand, mature product lifecycle, and predictable seasonal patterns.
        </p>
      </div>
    );
  } else if (tier === 'Core') {
    return (
      <div className="space-y-2 text-sm">
        <p className="font-semibold">Core Tier</p>
        <p>Moderate-volume products aged 12+ months with consistent sales patterns.</p>
        <div className="pt-2 border-t">
          <p className="font-medium mb-1">Tier Criteria:</p>
          <ul className="space-y-1 text-xs">
            <li><strong>Typical Profile:</strong> Established products, moderate stability</li>
            <li><strong>Expected Score:</strong> 50-55 (GOOD to FAIR range)</li>
          </ul>
        </div>
        <div className="pt-2 border-t">
          <p className="font-medium mb-1">Score Components:</p>
          <ul className="space-y-1 text-xs">
            <li><strong>Business Accuracy (70%):</strong> Forecast performance against actual sales</li>
            <li><strong>Demand Stability (20%):</strong> Moderate volatility typical for pro audio</li>
            <li><strong>Quality Alerts (10%):</strong> Few quality flags, reliable forecasts</li>
          </ul>
        </div>
        <p className="text-xs pt-2 border-t">
          Core products form the backbone of the portfolio with reliable forecast quality.
        </p>
      </div>
    );
  } else if (tier === 'LongTail') {
    return (
      <div className="space-y-2 text-sm">
        <p className="font-semibold">LongTail Tier</p>
        <p>Low-volume, newer products (&lt;12 months) or non-core brands with sporadic demand patterns.</p>
        <div className="pt-2 border-t">
          <p className="font-medium mb-1">Tier Criteria:</p>
          <ul className="space-y-1 text-xs">
            <li><strong>Products:</strong> New SKUs (&lt;12 months) or non-core brands</li>
            <li><strong>Typical Profile:</strong> Sporadic orders, high volatility, limited history</li>
            <li><strong>Expected Score:</strong> 42-50 (FAIR range)</li>
          </ul>
        </div>
        <div className="pt-2 border-t">
          <p className="font-medium mb-1">Score Components:</p>
          <ul className="space-y-1 text-xs">
            <li><strong>Business Accuracy (70%):</strong> May be limited by sparse sales history</li>
            <li><strong>Demand Stability (20%):</strong> High volatility typical for low-volume specialty items</li>
            <li><strong>Quality Alerts (10%):</strong> May have confidence flags due to limited history</li>
          </ul>
        </div>
        <p className="text-xs pt-2 border-t">
          <strong>Note:</strong> Lower scores reflect business reality (sporadic demand, limited sales history) not system failure. LongTail SKUs require higher safety stock and manual review for project-based orders.
        </p>
      </div>
    );
  }
  return null;
};

function QualityCard({ card }: { card: QualityCardData }) {
  const healthColor = getHealthColor(card.health_status);

  // Handle empty tier (0 SKUs)
  if (card.sku_count === 0) {
    return (
      <Card className="border-2 border-gray-200 transition-all">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold">{card.tier}</CardTitle>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info className="h-4 w-4 text-muted-foreground cursor-help hover:text-foreground transition-colors" />
                </TooltipTrigger>
                <TooltipContent className="max-w-[450px] p-4">
                  {getTierTooltip(card.tier)}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <CardDescription className="text-xs font-medium">
            0 SKUs (0.0%)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-center py-8 text-muted-foreground">
            <p className="text-sm">No SKUs in this tier</p>
            <p className="text-xs mt-1">for current filter selection</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`border-2 ${healthColor} transition-all hover:shadow-lg`}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">{card.tier}</CardTitle>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Info className="h-4 w-4 text-muted-foreground cursor-help hover:text-foreground transition-colors" />
              </TooltipTrigger>
              <TooltipContent className="max-w-[450px] p-4">
                {getTierTooltip(card.tier)}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <CardDescription className="text-xs font-medium">
          {card.sku_count.toLocaleString()} SKUs ({card.percentage.toFixed(1)}%)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Main Score */}
        <div className="text-center py-3 border-b">
          <div className="text-5xl font-bold tracking-tight">{card.forecast_quality_score.toFixed(1)}</div>
          <div className={`text-sm font-semibold mt-2 ${healthColor.split(' ')[0]}`}>
            {card.health_status}
          </div>
        </div>

        {/* Metric Breakdown */}
        <div className="space-y-2.5 text-sm">
          <div className="flex justify-between items-center">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-muted-foreground flex items-center gap-1 cursor-help">
                    SKU Accuracy:
                    <Info className="h-3 w-3" />
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="font-semibold mb-1">Business Forecast Accuracy</p>
                  <p className="text-xs">Measures prediction quality against sales data using 100 - APE (Absolute Percentage Error). Higher scores indicate more accurate forecasts.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <span className="font-semibold">{card.accuracy_score.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between items-center">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-muted-foreground flex items-center gap-1 cursor-help">
                    MASE:
                    <Info className="h-3 w-3" />
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="font-semibold mb-1">Demand Stability Score</p>
                  <p className="text-xs">Measures forecast reliability based on data volatility and pattern consistency. Combines historical demand stability (Coefficient of Variation) with forecast confidence. Lower volatility = more predictable demand = higher score.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <span className="font-semibold">{card.mase_score.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between items-center">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-muted-foreground flex items-center gap-1 cursor-help">
                    Confidence:
                    <Info className="h-3 w-3" />
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="font-semibold mb-1">Model Confidence Level</p>
                  <p className="text-xs">Internal model assessment of forecast reliability based on historical pattern quality, data completeness, and statistical confidence. Represents how confident the AI model is in its predictions.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <span className="font-semibold">{card.confidence_score.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between items-center">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-muted-foreground flex items-center gap-1 cursor-help">
                    Pattern:
                    <Info className="h-3 w-3" />
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="font-semibold mb-1">Pattern Recognition Quality</p>
                  <p className="text-xs">Measures how well the forecast model detects demand patterns (seasonality, trends, cycles). Pro Audio products typically show project-based patterns and trade show seasonality. Score reflects pattern detection reliability.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <span className="font-semibold">{card.pattern_score.toFixed(1)}%</span>
          </div>
          <div className="flex justify-between items-center">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-muted-foreground flex items-center gap-1 cursor-help">
                    Volatility:
                    <Info className="h-3 w-3" />
                  </span>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs">
                  <p className="font-semibold mb-1">Demand Stability Indicator</p>
                  <p className="text-xs">Measures demand consistency over time. Pro audio products show natural volatility due to project-based sales and long product lifecycles. Lower volatility = more predictable future demand = higher score.</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
            <span className="font-semibold">{card.volatility_score.toFixed(1)}%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ForecastQualityGrid({ brand, category }: { brand?: string; category?: string }) {
  const { data, isLoading, error } = useQuery<{ data: ForecastQualityGridData }>({
    queryKey: ['forecastQualityGrid', brand, category],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (brand && brand !== 'All') params.append('brand', brand);
      if (category && category !== 'All') params.append('category', category);
      
      const url = `${API_BASE}/dashboard/forecast-quality-grid${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Failed to fetch forecast quality grid data');
      }
      return response.json();
    },
    staleTime: 15 * 60 * 1000, // 15 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
    retry: 2,
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Forecast Quality Score</CardTitle>
          <CardDescription>Multi-dimensional quality assessment by tier</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">Loading quality scores...</span>
        </CardContent>
      </Card>
    );
  }

  if (error || !data?.data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Forecast Quality Score</CardTitle>
          <CardDescription>Multi-dimensional quality assessment by tier</CardDescription>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertDescription>Failed to load forecast quality data</AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const qualityData = data.data;

  return (
    <div className="space-y-4">
      {/* Grid Layout: Desktop 4-col, Tablet 2x2, Mobile 1-col */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Overall Card */}
        {qualityData.overall && <QualityCard card={qualityData.overall} />}
        
        {/* Tier Cards */}
        {qualityData.by_tier.map((card) => (
          <QualityCard key={card.tier} card={card} />
        ))}
      </div>

      {/* Timestamp */}
      <div className="text-xs text-muted-foreground text-right font-medium">
        Generated: {new Date(qualityData.generatedAt).toLocaleString()}
      </div>
    </div>
  );
}
