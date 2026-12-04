'use client';
/**
 * Dual Forecast Dashboard Component
 * 
 * Summary view of all dual forecasts with filtering and sorting
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  AlertCircle, 
  TrendingUp, 
  Package, 
  Truck,
  Search,
  Download,
  RefreshCw,
  XCircle,
  CheckCircle2,
  ArrowUpDown
} from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';

interface DualForecastSummary {
  total_skus: number;
  unstable_systems: number;
  stable_systems: number;
  total_demand_forecast: number;
  total_fulfillment_forecast: number;
  total_backlog: number;
  avg_utilization_ratio: number;
  critical_alerts: number;
}

interface SkuForecast {
  sku: string;
  material_name: string;
  demand_forecast: number;
  fulfillment_forecast: number;
  gap: number;
  backlog: number;
  utilization_ratio: number;
  stable: boolean;
  clearance_months: number;
  critical_alerts: number;
  forecast_date: string;
  product_category: string;
}

interface DualForecastDashboardProps {
  className?: string;
}

export default function DualForecastDashboard({ className }: DualForecastDashboardProps) {
  const [summary, setSummary] = useState<DualForecastSummary | null>(null);
  const [skus, setSkus] = useState<SkuForecast[]>([]);
  const [filteredSkus, setFilteredSkus] = useState<SkuForecast[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unstable' | 'critical'>('all');
  const [sortBy, setSortBy] = useState<'gap' | 'backlog' | 'utilization'>('gap');

  useEffect(() => {
    fetchDualForecastSummary();
  }, [filterMode]);

  useEffect(() => {
    applyFiltersAndSort();
  }, [skus, searchTerm, sortBy]);

  const fetchDualForecastSummary = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (filterMode === 'unstable') params.append('unstable_only', 'true');
      if (filterMode === 'critical') params.append('critical_alerts_only', 'true');
      params.append('limit', '500');

      const response = await fetch(`/api/forecast/dual/summary?${params}`);
      if (!response.ok) {
        throw new Error('Failed to fetch dual forecast summary');
      }

      const result = await response.json();
      if (result.success) {
        setSummary(result.summary);
        setSkus(result.skus);
      } else {
        throw new Error(result.error || 'Unknown error');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const applyFiltersAndSort = () => {
    let filtered = [...skus];

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        sku =>
          sku.sku.toLowerCase().includes(term) ||
          sku.material_name?.toLowerCase().includes(term) ||
          sku.product_category?.toLowerCase().includes(term)
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'gap':
          return b.gap - a.gap;
        case 'backlog':
          return b.backlog - a.backlog;
        case 'utilization':
          return b.utilization_ratio - a.utilization_ratio;
        default:
          return 0;
      }
    });

    setFilteredSkus(filtered);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}>
              <CardHeader>
                <div className="animate-pulse bg-muted h-4 w-24 rounded" />
              </CardHeader>
              <CardContent>
                <div className="animate-pulse bg-muted h-8 w-32 rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>{error || 'No data available'}</AlertDescription>
      </Alert>
    );
  }

  const capacityGap = summary.total_demand_forecast - summary.total_fulfillment_forecast;
  const fillRate = summary.total_demand_forecast > 0 
    ? ((summary.total_fulfillment_forecast / summary.total_demand_forecast) * 100).toFixed(1)
    : '0.0';

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dual Forecast Dashboard</h1>
          <p className="text-muted-foreground">
            Demand vs Fulfillment Analysis with Capacity Constraints
          </p>
        </div>
        <Button onClick={fetchDualForecastSummary} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total SKUs</CardTitle>
            <Package className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.total_skus}</div>
            <div className="flex items-center gap-2 mt-2 text-xs">
              <Badge variant="destructive" className="text-xs">
                <XCircle className="h-3 w-3 mr-1" />
                {summary.unstable_systems} Unstable
              </Badge>
              <Badge variant="default" className="text-xs">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                {summary.stable_systems} Stable
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Demand</CardTitle>
            <TrendingUp className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.total_demand_forecast.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              units (12-month forecast)
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Can Fulfill</CardTitle>
            <Truck className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary.total_fulfillment_forecast.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {fillRate}% fill rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Capacity Gap</CardTitle>
            <AlertCircle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{capacityGap.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Current backlog: {summary.total_backlog.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* System Status Alert */}
      {summary.avg_utilization_ratio >= 1.0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>System Unstable</AlertTitle>
          <AlertDescription>
            Average utilization ratio ρ = {summary.avg_utilization_ratio.toFixed(2)} ≥ 1.0. 
            Demand exceeds capacity. Backlog will continue to grow without intervention.
            {summary.critical_alerts > 0 && ` ${summary.critical_alerts} critical alerts detected.`}
          </AlertDescription>
        </Alert>
      )}

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle>SKU Analysis</CardTitle>
          <CardDescription>
            Filter and sort to find problematic SKUs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by SKU, material name, or category..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterMode} onValueChange={(v: any) => setFilterMode(v)}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All SKUs</SelectItem>
                <SelectItem value="unstable">Unstable Only</SelectItem>
                <SelectItem value="critical">Critical Alerts</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
              <SelectTrigger className="w-full md:w-48">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="gap">Capacity Gap</SelectItem>
                <SelectItem value="backlog">Backlog</SelectItem>
                <SelectItem value="utilization">Utilization Ratio</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* SKU Table */}
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Material</TableHead>
                  <TableHead className="text-right">Demand</TableHead>
                  <TableHead className="text-right">Fulfillment</TableHead>
                  <TableHead className="text-right">Gap</TableHead>
                  <TableHead className="text-right">Backlog</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">ρ</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSkus.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground py-8">
                      No SKUs found matching your criteria
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSkus.slice(0, 100).map(sku => (
                    <TableRow key={sku.sku} className="hover:bg-muted/50">
                      <TableCell className="font-mono text-sm">
                        <Link href={`/dual-forecast/${sku.sku}`} className="hover:underline">
                          {sku.sku}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-xs truncate">{sku.material_name}</TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {sku.demand_forecast.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-green-600">
                        {sku.fulfillment_forecast.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-orange-600">
                        {sku.gap.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {sku.backlog.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={sku.stable ? "default" : "destructive"} className="text-xs">
                          {sku.stable ? (
                            <><CheckCircle2 className="h-3 w-3 mr-1" /> Stable</>
                          ) : (
                            <><XCircle className="h-3 w-3 mr-1" /> Unstable</>
                          )}
                        </Badge>
                        {sku.critical_alerts > 0 && (
                          <Badge variant="destructive" className="text-xs ml-1">
                            {sku.critical_alerts}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {sku.utilization_ratio.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Link href={`/dual-forecast/${sku.sku}`}>
                          <Button variant="ghost" size="sm">
                            View
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {filteredSkus.length > 100 && (
            <p className="text-sm text-muted-foreground text-center mt-4">
              Showing first 100 of {filteredSkus.length} SKUs. Refine your search to see more.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
