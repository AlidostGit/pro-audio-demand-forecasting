'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useQuery } from '@tanstack/react-query';
import { Loader2, AlertTriangle, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { API_BASE } from '@/lib/apiBase';

interface AgingPeriod {
    value_usd: number;
    percentage: number;
}

interface AgingPeriods {
    period_0_30_days: AgingPeriod;
    period_30_60_days: AgingPeriod;
    period_60_90_days: AgingPeriod;
    period_90_120_days: AgingPeriod;
    period_120_plus_days: AgingPeriod;
}

interface DivisionData {
    division: string;
    sku_count: number;
    total_quantity: number;
    total_value_usd: number;
    reserved_qty: number;
    available_qty: number;
    ordered_qty: number;
    truly_excess_value_usd: number;
    reserved_value_usd: number;
    pct_reserved: number;
    aging_periods: AgingPeriods;
    is_orphaned: boolean;
}

interface HeatmapMetadata {
    warehouse_id: string;
    data_area_id: string;
    includes_orphaned: boolean;
    expected_total_usd: number;
    currency_conversion_rate: number;
    product_group?: string;
}

interface HeatmapResponse {
    success: boolean;
    data: {
        divisions: DivisionData[];
        total: {
            sku_count: number;
            quantity: number;
            value_usd: number;
            value_millions_usd: number;
            reserved_qty: number;
            available_qty: number;
            truly_excess_value_usd: number;
            reserved_value_usd: number;
            pct_reserved: number;
        };
        metadata: HeatmapMetadata;
    };
}

const formatValue = (value: number): string => {
    if (value === 0) return '$0k';
    if (value >= 1000000) {
        return `$${(value / 1000000).toFixed(1)}M`;
    }
    return `$${Math.round(value / 1000)}k`;
};

const formatFullValue = (value: number): string => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

const formatPercentage = (pct: number): string => {
    return `${pct.toFixed(1)}%`;
};

const getHeatmapColor = (percentage: number, value: number): string => {
    if (value === 0) return 'bg-gray-100 text-gray-400 border-gray-200';
    
    // Color scheme based on percentage concentration in that bucket
    if (percentage >= 50) {
        return 'bg-red-500 text-white border-red-600 font-bold'; // Critical concentration
    }
    if (percentage >= 30) {
        return 'bg-orange-400 text-orange-950 border-orange-500 font-semibold'; // High concentration
    }
    if (percentage >= 15) {
        return 'bg-yellow-400 text-yellow-950 border-yellow-500'; // Medium concentration
    }
    if (percentage >= 5) {
        return 'bg-green-400 text-green-950 border-green-500'; // Low concentration
    }
    return 'bg-green-200 text-green-800 border-green-300'; // Very low concentration
};

const getCellTitle = (ageBracket: string, percentage: number): string => {
    if (percentage === 0) return 'No inventory';
    if (ageBracket === '181+' && percentage >= 50) return 'CRITICAL AGING';
    if (ageBracket === '181+' && percentage >= 30) return 'High Risk';
    if (ageBracket === '0-30') return 'Fresh Stock';
    return '';
};

const getShortDivisionName = (division: string): string => {
    const divisionMap: { [key: string]: string } = {
        'Enterprise': 'ENT',
        'Lifestyle': 'LIFE',
        'Retail': 'RETA'
    };
    return divisionMap[division] || division;
};

interface AgedInventoryHeatmapProps {
    brand?: string;
    category?: string;
}

export default function AgedInventoryHeatmap({ brand = 'All', category = 'All' }: AgedInventoryHeatmapProps) {
    const { data: completeData, isLoading: loadingComplete } = useQuery<HeatmapResponse>({
        queryKey: ['aged-inventory-complete', brand, category],
        queryFn: async () => {
            const params = new URLSearchParams({
                brand,
                category
            });
            const response = await fetch(`${API_BASE}/aged-inventory/complete?${params}`);
            if (!response.ok) throw new Error('Failed to fetch heatmap data');
            return response.json();
        },
        staleTime: 10 * 60 * 1000, // 10 minutes
        gcTime: 20 * 60 * 1000, // 20 minutes
        refetchInterval: 5 * 60 * 1000, // Refresh every 5 minutes
        retry: 2,
    });

    const ageBrackets = [
        { key: 'period_0_30_days', label: '0-30 days', shortLabel: '0-30' },
        { key: 'period_30_60_days', label: '30-60 days', shortLabel: '30-60' },
        { key: 'period_60_90_days', label: '60-90 days', shortLabel: '60-90' },
        { key: 'period_90_120_days', label: '90-120 days', shortLabel: '90-120' },
        { key: 'period_120_plus_days', label: '120+ days', shortLabel: '120+' }
    ];

    const renderHeatmap = (data: HeatmapResponse | undefined, isLoading: boolean, viewType: string) => {
        if (isLoading) {
            return (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
            );
        }

        if (!data?.success || !data.data.divisions.length) {
            return (
                <div className="text-center py-12 text-muted-foreground">
                    <p>No data available</p>
                </div>
            );
        }

        const orphanedDivisions = data.data.divisions.filter(d => d.is_orphaned);
        const hasOrphaned = orphanedDivisions.length > 0;

        return (
            <div className="space-y-4">
                {hasOrphaned && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Data Quality Issue Detected</AlertTitle>
                        <AlertDescription>
                            {orphanedDivisions.reduce((sum, d) => sum + d.sku_count, 0)} SKUs worth{' '}
                            {formatValue(orphanedDivisions.reduce((sum, d) => sum + d.total_value_usd, 0))}{' '}
                            exist in inventory but not in master product table. These are flagged as "Unknown - Data Quality Issue".
                        </AlertDescription>
                    </Alert>
                )}

                <TooltipProvider>
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="font-bold w-[180px]">Division</TableHead>
                                    <TableHead className="text-right w-[80px]">SKUs</TableHead>
                                    {ageBrackets.map(bracket => (
                                        <TableHead key={bracket.key} className="text-center font-medium">
                                            {bracket.label}
                                        </TableHead>
                                    ))}
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {data.data.divisions.map(divisionData => (
                                    <TableRow key={divisionData.division} className={divisionData.is_orphaned ? 'bg-red-50' : ''}>
                                        <TableCell className="font-bold">
                                            <div className="flex items-center gap-2">
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <div className="cursor-pointer hover:underline">
                                                            {getShortDivisionName(divisionData.division)}
                                                        </div>
                                                    </TooltipTrigger>
                                                    <TooltipContent side="right" className="p-3 max-w-sm">
                                                        <div className="space-y-2 text-sm">
                                                            <div className="font-semibold border-b pb-1">
                                                                {getShortDivisionName(divisionData.division)} - Reserved Breakdown
                                                            </div>
                                                            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                                                                <span className="text-muted-foreground">Total Value:</span>
                                                                <span className="font-medium text-right">{formatFullValue(divisionData.total_value_usd)}</span>
                                                                
                                                                <span className="text-blue-600">Reserved (Orders):</span>
                                                                <span className="font-medium text-right text-blue-600">{formatFullValue(divisionData.reserved_value_usd)}</span>
                                                                
                                                                <span className="text-green-600">Truly Excess:</span>
                                                                <span className="font-medium text-right text-green-600">{formatFullValue(divisionData.truly_excess_value_usd)}</span>
                                                                
                                                                <span className="text-muted-foreground">% Reserved:</span>
                                                                <span className="font-medium text-right">{divisionData.pct_reserved.toFixed(1)}%</span>
                                                                
                                                                <span className="text-muted-foreground text-xs col-span-2 pt-1 border-t">Quantities:</span>
                                                                
                                                                <span className="text-muted-foreground text-xs">Reserved Qty:</span>
                                                                <span className="text-xs text-right">{divisionData.reserved_qty.toLocaleString()}</span>
                                                                
                                                                <span className="text-muted-foreground text-xs">Available Qty:</span>
                                                                <span className="text-xs text-right">{divisionData.available_qty.toLocaleString()}</span>
                                                            </div>
                                                            <div className="text-xs text-muted-foreground italic pt-2 border-t">
                                                                Reserved inventory is committed to customer orders
                                                            </div>
                                                        </div>
                                                    </TooltipContent>
                                                </Tooltip>
                                                {divisionData.is_orphaned && (
                                                    <AlertTriangle className="h-4 w-4 text-red-500" />
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right text-sm text-muted-foreground">
                                            {divisionData.sku_count.toLocaleString()}
                                        </TableCell>
                                        {ageBrackets.map(bracket => {
                                            const periodData = divisionData.aging_periods[bracket.key as keyof AgingPeriods];
                                            const value = periodData.value_usd;
                                            const percentage = periodData.percentage;
                                            const colorClass = getHeatmapColor(percentage, value);
                                            const cellTitle = getCellTitle(bracket.shortLabel, percentage);
                                            
                                            return (
                                                <TableCell 
                                                    key={bracket.key} 
                                                    className="text-center text-sm p-1"
                                                >
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <div className={`p-3 rounded-md border ${colorClass} cursor-pointer transition-all hover:scale-105`}>
                                                                <div className="font-semibold">{formatValue(value)}</div>
                                                                <div className="text-xs opacity-90 mt-0.5">{formatPercentage(percentage)}</div>
                                                                {cellTitle && (
                                                                    <div className="text-[10px] font-bold mt-0.5 uppercase">{cellTitle}</div>
                                                                )}
                                                            </div>
                                                        </TooltipTrigger>
                                                        <TooltipContent side="top" className="p-3 max-w-xs">
                                                            <div className="space-y-2 text-sm">
                                                                <div className="font-semibold border-b pb-1">
                                                                    {getShortDivisionName(divisionData.division)} / {bracket.label}
                                                                </div>
                                                                {value === 0 ? (
                                                                    <div className="space-y-2">
                                                                        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                                                                            <span className="text-muted-foreground">Value:</span>
                                                                            <span className="font-medium text-right">$0</span>
                                                                            
                                                                            <span className="text-muted-foreground">% of Division:</span>
                                                                            <span className="font-medium text-right">0.0%</span>
                                                                        </div>
                                                                        <div className="text-xs text-muted-foreground italic pt-2 border-t">
                                                                            No inventory in this aging period
                                                                        </div>
                                                                        <div className="text-xs text-muted-foreground pt-1">
                                                                            <span className="opacity-70">Division total (all periods):</span>
                                                                            <span className="font-medium ml-1">{formatFullValue(divisionData.total_value_usd)}</span>
                                                                        </div>
                                                                    </div>
                                                                ) : (
                                                                    <>
                                                                        <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                                                                            <span className="text-muted-foreground">Value:</span>
                                                                            <span className="font-medium text-right">{formatFullValue(value)}</span>
                                                                            
                                                                            <span className="text-muted-foreground">% of Division:</span>
                                                                            <span className="font-medium text-right">{formatPercentage(percentage)}</span>
                                                                        </div>
                                                                        <div className="text-xs text-muted-foreground pt-2 border-t">
                                                                            <span className="opacity-70">Division total (all periods):</span>
                                                                            <span className="font-medium ml-1">{formatFullValue(divisionData.total_value_usd)}</span>
                                                                        </div>
                                                                        {percentage >= 30 && bracket.key === 'period_over_180_days' && (
                                                                            <div className="pt-2 mt-1 border-t text-xs">
                                                                                <div className="flex items-start gap-1 text-red-600">
                                                                                    <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                                                                                    <span className="font-semibold">
                                                                                        High aging risk - Consider clearance or promotion
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        )}
                                                                    </>
                                                                )}
                                                            </div>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TableCell>
                                            );
                                        })}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </TooltipProvider>

                <div className="mt-4 grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                    <div className="bg-muted p-3 rounded-lg">
                        <div className="text-muted-foreground text-xs">Total Value</div>
                        <div className="font-bold text-lg">{formatValue(data.data.total.value_usd)}</div>
                        <div className="text-xs text-muted-foreground">{formatFullValue(data.data.total.value_usd)}</div>
                    </div>
                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                        <div className="text-blue-700 text-xs font-medium flex items-center gap-1">
                            <Info className="h-3 w-3" />
                            Reserved (Orders)
                        </div>
                        <div className="font-bold text-lg text-blue-900">{formatValue(data.data.total.reserved_value_usd)}</div>
                        <div className="text-xs text-blue-600">{data.data.total.pct_reserved.toFixed(1)}% of total</div>
                    </div>
                    <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                        <div className="text-green-700 text-xs font-medium">Truly Excess</div>
                        <div className="font-bold text-lg text-green-900">{formatValue(data.data.total.truly_excess_value_usd)}</div>
                        <div className="text-xs text-green-600">Actionable inventory</div>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                        <div className="text-muted-foreground text-xs">Total SKUs</div>
                        <div className="font-bold text-lg">{data.data.total.sku_count.toLocaleString()}</div>
                    </div>
                    <div className="bg-muted p-3 rounded-lg">
                        <div className="text-muted-foreground text-xs">Warehouse</div>
                        <div className="font-bold text-lg">{data.data.metadata.warehouse_id}</div>
                        <div className="text-xs text-muted-foreground">Area: {data.data.metadata.data_area_id}</div>
                    </div>
                </div>

                <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                        <strong>Color Guide:</strong> Red = 50%+ in bucket (critical), Orange = 30-50% (high), 
                        Yellow = 15-30% (medium), Green = &lt;15% (healthy). Currency converted from CNY to USD at rate {data.data.metadata.currency_conversion_rate}.
                    </AlertDescription>
                </Alert>
            </div>
        );
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Aged Inventory Heatmap</CardTitle>
                <CardDescription>
                    Inventory value ($) by aging period and division. Shows reserved inventory (customer orders) vs truly excess inventory available for action.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {renderHeatmap(completeData, loadingComplete, 'complete')}
            </CardContent>
        </Card>
    );
}

