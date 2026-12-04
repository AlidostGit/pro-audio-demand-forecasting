'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import KpiCard from './kpi-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { GitCommitHorizontal, TrendingUp, Database, Info, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { API_BASE } from '@/lib/apiBase';

interface Override {
  overrideId: number;
  sku: string;
  materialName: string;
  tier: string;
  division: string;
  brand: string;
  systemDemand: number;
  systemFulfillment: number;
  overrideDemand: number;
  overrideFulfillment: number;
  postForecastMAPE: number | null;  // MAPE after 12 months
  mapeCalculatedDate: string | null;
  overrideReason: string;
  impactCategory: string;
  submittedByName: string;
  submittedByEmail: string;
  submissionDate: string;
  reviewStatus: string;
  priorityLevel: string;
  priorityScore: number;
}

interface OverridesResponse {
  success: boolean;
  data: {
    overrides: Override[];
    pagination: {
      current_page: number;
      total_pages: number;
      total_items: number;
      per_page: number;
    };
  };
}

interface ForecastOverridesImpactProps {
  brand: string;
  category: string;
}

export default function ForecastOverridesImpact({ brand, category }: ForecastOverridesImpactProps) {
  // Use React Query for caching and automatic refresh
  const { data: queryResult, isLoading: loading, error: queryError, refetch } = useQuery({
    queryKey: ['forecastOverrides', brand, category],
    queryFn: async () => {
      const token = localStorage.getItem('token');
      
      // Build query params with brand/category filters from dashboard
      // Shows ALL analysts' overrides (not just current user), filtered by brand/category
      const params = new URLSearchParams({
        limit: '100'
        // No status filter - show all overrides (analysts manage their own via SKU Drill-Down)
      });
      
      // Apply global brand filter (handle both "All" and "All Brands" variants)
      if (brand && brand !== 'All' && brand !== 'All Brands') {
        params.append('brand', brand);
      }
      
      // Apply global category filter (handle both "All" and "All Categories" variants)
      if (category && category !== 'All' && category !== 'All Categories') {
        params.append('division', category);
      }
      
      const response = await fetch(`${API_BASE}/forecast-analysis/queue?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch overrides');
      }

      const data: OverridesResponse = await response.json();
      return data.data.overrides || [];
    },
    staleTime: 30 * 1000, // 30 seconds - refresh frequently to catch delete/edit operations
    gcTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
    refetchInterval: 30 * 1000, // Auto-refresh every 30 seconds to stay in sync
    refetchIntervalInBackground: false, // Don't refetch when tab is not active
  });

  const overrides = queryResult || [];
  const error = queryError ? (queryError as Error).message : null;

  // Calculate KPIs
  const avgDelta = overrides.length > 0 
    ? Math.round(overrides.reduce((sum, o) => sum + (o.overrideDemand - o.systemDemand), 0) / overrides.length).toLocaleString()
    : '--';
  const totalOverrides = overrides.length;
  
  // Calculate average MAPE (only from overrides that have MAPE calculated)
  const overridesWithMAPE = overrides.filter(o => o.postForecastMAPE !== null);
  const avgMAPE = overridesWithMAPE.length > 0
    ? (overridesWithMAPE.reduce((sum, o) => sum + (o.postForecastMAPE || 0), 0) / overridesWithMAPE.length).toFixed(1)
    : '--';

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Forecast Overrides</CardTitle>
            <CardDescription>Impact analysis of manual forecast adjustments.</CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <KpiCard 
            title="Total Overrides" 
            value={totalOverrides.toString()} 
            icon={GitCommitHorizontal}
            subtitle={loading ? "Loading..." : "Analyst adjustments"}
          />
          <KpiCard 
            title="Avg. Δ vs System" 
            value={avgDelta} 
            icon={TrendingUp}
            subtitle={loading ? "Loading..." : "units"}
            tooltip="Average delta between override and system forecast. Negative values indicate analysts are reducing forecasts below system predictions. Positive values indicate analysts are increasing forecasts. Formula: Sum(Override - System) / Count"
          />
          <KpiCard 
            title="MAPE after Override" 
            value={avgMAPE} 
            icon={Database}
            subtitle={loading ? "Loading..." : overridesWithMAPE.length > 0 ? `${overridesWithMAPE.length} calculated` : "Calculated post-forecast"}
          />
        </div>

        {/* Error State */}
        {error && (
          <Alert className="mb-4" variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Table - Real Data or Empty State */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : overrides.length > 0 ? (
          <div className="overflow-auto max-h-[400px] border rounded-lg">
            <Table>
              <TableHeader className="sticky top-0 bg-background">
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Material</TableHead>
                  <TableHead className="text-right">System</TableHead>
                  <TableHead className="text-right">Override</TableHead>
                  <TableHead className="text-right">Delta</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>By</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {overrides.map((override) => {
                  const delta = override.overrideDemand - override.systemDemand;
                  const deltaPercent = override.systemDemand > 0 
                    ? ((delta / override.systemDemand) * 100).toFixed(1) 
                    : '0';
                  
                  return (
                    <TableRow key={override.overrideId}>
                      <TableCell className="font-mono text-sm">{override.sku}</TableCell>
                      <TableCell className="max-w-[200px] truncate" title={override.materialName}>
                        {override.materialName || '--'}
                      </TableCell>
                      <TableCell className="text-right">{override.systemDemand.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-semibold">{override.overrideDemand.toLocaleString()}</TableCell>
                      <TableCell className={`text-right font-semibold ${delta > 0 ? 'text-green-600' : delta < 0 ? 'text-red-600' : ''}`}>
                        {delta > 0 ? '+' : ''}{delta.toLocaleString()} ({deltaPercent}%)
                      </TableCell>
                      <TableCell className="max-w-[150px] truncate" title={override.overrideReason}>
                        {override.overrideReason}
                      </TableCell>
                      <TableCell className="text-sm">{override.submittedByName}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(override.submissionDate).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-12 border-2 border-dashed border-muted-foreground/25 rounded-lg bg-muted/10">
            <Database className="h-12 w-12 text-muted-foreground/40 mb-3" />
            <p className="text-sm font-medium text-muted-foreground">No Override Records Found</p>
            <p className="text-xs text-muted-foreground/60 mt-1">
              Overrides submitted from SKU Drill-Down will appear here
            </p>
          </div>
        )}

        {/* Forecast Accountability Info */}
        {overrides.length > 0 && (
          <div className="mt-6">
            <h4 className="text-sm font-semibold mb-2">Forecast Accountability</h4>
            <div className="flex items-start gap-2 text-sm text-muted-foreground bg-secondary/50 p-3 rounded-lg">
              <Info className="h-4 w-4 flex-shrink-0 mt-0.5"/>
              <p>
                Post-forecast MAPE will be calculated after actual sales data is available. 
                This will measure the accuracy improvement from manual interventions.
              </p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
