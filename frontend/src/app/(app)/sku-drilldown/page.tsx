'use client';

import * as React from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    RadioGroup,
    RadioGroupItem,
} from '@/components/ui/radio-group';
import { useQuery } from '@tanstack/react-query';
import { 
    Search, 
    AlertCircle, 
    TrendingUp, 
    Package, 
    Loader2,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    AlertTriangle,
    CheckCircle2,
    Clock,
    RefreshCw,
    BarChart3,
    TrendingDown
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/components/auth/auth-provider';
import { API_BASE } from '@/lib/apiBase';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart } from 'recharts';

// Helper function to generate month labels
const getMonthLabel = (monthOffset: number, isFuture: boolean = true): string => {
    const now = new Date();
    const targetDate = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${monthNames[targetDate.getMonth()]} ${targetDate.getFullYear()}`;
};

// Type definitions
interface SKUDrillDownData {
    SKU: string;
    Name: string;
    ForecastAccuracy: number;
    ConfidenceScore: number;
    ConfidenceLevel: number;         // From database (lf.ConfidenceLevel)
    DataQuality: string;              // From database (lf.DataQuality) - maps to Quality_Grade
    Quality_Grade: string;
    Tier: string;
    SupplyStatus: string;
    Alert: string | null;
    Division: string;
    Category: string;
    Brand: string;
    Model: string;
    ForecastDemand_12Mo: number;
    ForecastFulfillment_12Mo: number;  // 12-month fulfillment forecast total
    CapacityGap_12Mo: number;          // Capacity gap (Demand - Fulfillment)
    MonthlyForecasts: string;
    OnHandQty: number;
    AvailableQty: number;
    ReservedQty: number;
    FutureOrderedQty: number;          // Inbound purchase orders
    BackorderQty: number;
    BackorderCount: number;
    // Reserved Inventory Fields (NEW)
    Unit_Cost?: number;                // Unit cost in USD (converted from RMB)
    Unit_Sales_Price?: number;         // Final price used (with fallback logic)
    Price_Source?: string;             // Source of pricing: Market_Price, Historical_Sales, Average_Sales, Unit_Cost_Converted, No_Price
    Reserved_Value_USD?: number;       // Value of reserved inventory
    Truly_Excess_Value_USD?: number;   // Value of truly excess inventory
    Pct_Reserved?: number;             // Percentage of inventory that's reserved
    Coverage_Months?: number;          // Calculated coverage in months (NEW alert system)
    AlertReason?: string;              // Detailed alert reason (NEW alert system)
    AvgBackorderAgeDays: number;
    MaxBackorderAgeDays: number;
    BackorderRegion: string | null;
    DaysOfSupply: number | null;
    MonthsHistory: number;
    LastInventorySync: string;
    CalculatedAt: string;
    // Additional fields from database
    ModelCode?: string;        // Model code for the SKU
    ExecutionID?: string;      // Forecast execution ID
    ForecastDate?: string;     // Date of the forecast
    // Monthly Demand Forecast
    Demand_Month_1?: number;
    Demand_Month_2?: number;
    Demand_Month_3?: number;
    Demand_Month_4?: number;
    Demand_Month_5?: number;
    Demand_Month_6?: number;
    Demand_Month_7?: number;
    Demand_Month_8?: number;
    Demand_Month_9?: number;
    Demand_Month_10?: number;
    Demand_Month_11?: number;
    Demand_Month_12?: number;
    // Monthly Fulfillment Forecast
    Fulfillment_Month_1?: number;
    Fulfillment_Month_2?: number;
    Fulfillment_Month_3?: number;
    Fulfillment_Month_4?: number;
    Fulfillment_Month_5?: number;
    Fulfillment_Month_6?: number;
    Fulfillment_Month_7?: number;
    Fulfillment_Month_8?: number;
    Fulfillment_Month_9?: number;
    Fulfillment_Month_10?: number;
    Fulfillment_Month_11?: number;
    Fulfillment_Month_12?: number;
    // Monthly Capacity Gap
    CapacityGap_Month_1?: number;
    CapacityGap_Month_2?: number;
    CapacityGap_Month_3?: number;
    CapacityGap_Month_4?: number;
    CapacityGap_Month_5?: number;
    CapacityGap_Month_6?: number;
    CapacityGap_Month_7?: number;
    CapacityGap_Month_8?: number;
    CapacityGap_Month_9?: number;
    CapacityGap_Month_10?: number;
    CapacityGap_Month_11?: number;
    CapacityGap_Month_12?: number;
    // Monthly Actual Sales
    ActualSales_Month_1?: number;
    ActualSales_Month_2?: number;
    ActualSales_Month_3?: number;
    ActualSales_Month_4?: number;
    ActualSales_Month_5?: number;
    ActualSales_Month_6?: number;
    ActualSales_Month_7?: number;
    ActualSales_Month_8?: number;
    ActualSales_Month_9?: number;
    ActualSales_Month_10?: number;
    ActualSales_Month_11?: number;
    ActualSales_Month_12?: number;
}

interface BackorderDetail {
    SALESORDERNUMBER: string;
    ORDEREDSALESQUANTITY: number;
    REQUESTEDRECEIPTDATE: string;
    CREATEDDATE: string;
    Backorder_Age_Days: number;
    CustomerCountry: string;
    CustomerRegion: string;
    DATAAREAID: string;
}

interface SKUDetailData {
    sku_info: SKUDrillDownData;
    backorders: BackorderDetail[];
}

interface APIResponse {
    success: boolean;
    data: SKUDrillDownData[];
    pagination: {
        page: number;
        page_size: number;
        total_items: number;
        total_pages: number;
    };
    summary: {
        total_skus: number;
        with_alerts: number;
        shortage: number;
        constrained: number;
        available: number;
    };
    filters_applied: {
        division: string | null;
        category: string | null;
        supply_status: string | null;
        tier: string | null;
        alert_only: boolean;
        search: string | null;
    };
}

interface FilterOptionsResponse {
    success: boolean;
    data: {
        divisions: string[];
        categories: string[];
        tiers: string[];
        supply_statuses: string[];
    };
}

interface SummaryResponse {
    success: boolean;
    data: {
        total_skus: number;
        with_alerts: number;
        supply_status_breakdown: {
            shortage: number;
            constrained: number;
            available: number;
        };
        avg_mape: number;
        total_backorder_qty: number;
        avg_backorder_age_days: number;
        poor_forecast_quality_count: number;
    };
}

export default function SKUDrillDownPage() {
    // State management
    const [searchTerm, setSearchTerm] = React.useState('');
    const [divisionFilter, setDivisionFilter] = React.useState('all');
    // local category filter removed - SKU drilldown will use global filters from URL
    // Read global brand/category from URL query params (set on mount)
    const [globalBrand, setGlobalBrand] = React.useState<string | null>(null);
    const [globalCategory, setGlobalCategory] = React.useState<string | null>(null);
    const [supplyStatusFilter, setSupplyStatusFilter] = React.useState('all');
    const [tierFilter, setTierFilter] = React.useState('all');
    const [alertFilter, setAlertFilter] = React.useState('All Alerts'); // Default: Show CRITICAL + WARNING only
    const [currentPage, setCurrentPage] = React.useState(1);
    const [pageSize, setPageSize] = React.useState(20); // Reduced for faster loading
    const [overrideSKU, setOverrideSKU] = React.useState<string | null>(null);
    const [editOverrideId, setEditOverrideId] = React.useState<number | null>(null);
    const [isOverrideDialogOpen, setIsOverrideDialogOpen] = React.useState(false);
    const [overrideReason, setOverrideReason] = React.useState('');
    const [overrideComment, setOverrideComment] = React.useState('');
    const [forecastInputMode, setForecastInputMode] = React.useState<'demand' | 'fulfillment' | 'both' | 'custom'>('custom');
    const [finalForecast, setFinalForecast] = React.useState<number[]>(Array(12).fill(0));
    const [impactCategory, setImpactCategory] = React.useState('');
    const [confidenceLevel, setConfidenceLevel] = React.useState('');
    const [overrideDemandMonths, setOverrideDemandMonths] = React.useState<number[]>(Array(12).fill(0));
    const [overrideFulfillmentMonths, setOverrideFulfillmentMonths] = React.useState<number[]>(Array(12).fill(0));
    const [sortBy, setSortBy] = React.useState('ForecastAccuracy');
    const [sortOrder, setSortOrder] = React.useState<'asc' | 'desc'>('desc');
    const { toast } = useToast();
    const { user } = useAuth();

    // Generate rolling month labels (current month + 11 forward)
    const getMonthLabels = () => {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const today = new Date();
        const labels = [];
        
        for (let i = 0; i < 12; i++) {
            const date = new Date(today.getFullYear(), today.getMonth() + i, 1);
            const monthName = months[date.getMonth()];
            const year = date.getFullYear();
            labels.push(`${monthName} ${year}`);
        }
        
        return labels;
    };

    const monthLabels = getMonthLabels();

    // Build query params
    const buildQueryParams = React.useCallback(() => {
        const params = new URLSearchParams({
            page: currentPage.toString(),
            page_size: pageSize.toString(),
            sort_by: sortBy,
            sort_order: sortOrder,
        });

        if (searchTerm) params.append('search', searchTerm);
        if (divisionFilter !== 'all') params.append('division', divisionFilter);
        // append global brand/category from URL if present
        if (globalBrand && globalBrand !== 'all') params.append('brand', globalBrand);
        if (globalCategory && globalCategory !== 'all') params.append('category', globalCategory);
        if (supplyStatusFilter !== 'all') params.append('supply_status', supplyStatusFilter);
        if (tierFilter !== 'all') params.append('tier', tierFilter);
        
        // Alert filter by severity level (uses AlertLevel column from view)
        if (alertFilter !== 'all') {
            params.append('alert_level', alertFilter);
        }

        const queryString = params.toString();
        console.log('🔍 SKU Drill-Down API Query:', queryString, { globalBrand, globalCategory });
        return queryString;
    }, [currentPage, pageSize, searchTerm, divisionFilter, supplyStatusFilter, tierFilter, alertFilter, sortBy, sortOrder, globalBrand, globalCategory]);

    // Fetch SKU drill-down data
    const { data: skuData, isLoading, error, refetch } = useQuery<APIResponse>({
        queryKey: ['skuDrilldown', buildQueryParams()],
        queryFn: async () => {
            const response = await fetch(`${API_BASE}/sku-drilldown?${buildQueryParams()}`);
            if (!response.ok) throw new Error('Failed to fetch SKU drill-down data');
            const data = await response.json();
            
            // Debug logging
            console.log('SKU Drill-Down API Response:', data);
            if (data.data && data.data.length > 0) {
                console.log('First 3 SKUs Tier values:', data.data.slice(0, 3).map((sku: any) => ({
                    SKU: sku.SKU,
                    Tier: sku.Tier,
                    TierType: typeof sku.Tier
                })));
            }
            
            return data;
        },
        staleTime: 2 * 60 * 1000, // 2 minutes
        gcTime: 5 * 60 * 1000, // 5 minutes
        retry: 2,
    });

    // Fetch filter options
    const { data: filterOptions } = useQuery<FilterOptionsResponse>({
        queryKey: ['skuDrilldownFilters'],
        queryFn: async () => {
            const response = await fetch(`${API_BASE}/sku-drilldown/filters/options`);
            if (!response.ok) throw new Error('Failed to fetch filter options');
            return response.json();
        },
        staleTime: 10 * 60 * 1000, // 10 minutes
    });

    // Fetch summary statistics
    const { data: summaryData } = useQuery<SummaryResponse>({
        queryKey: ['skuDrilldownSummary'],
        queryFn: async () => {
            const response = await fetch(`${API_BASE}/sku-drilldown/summary`);
            if (!response.ok) throw new Error('Failed to fetch summary statistics');
            return response.json();
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
        refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
    });

    // Separate query for override SKU detail
    const { data: overrideSkuDetail } = useQuery<{ success: boolean; data: SKUDetailData }>({
        queryKey: ['overrideSkuDetail', overrideSKU],
        queryFn: async () => {
            const response = await fetch(`${API_BASE}/sku-drilldown/${overrideSKU}`);
            if (!response.ok) throw new Error('Failed to fetch SKU detail');
            return response.json();
        },
        enabled: !!overrideSKU && isOverrideDialogOpen,
        staleTime: 1 * 60 * 1000, // 1 minute
    });

    // Reset page when filters change
    React.useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, divisionFilter, supplyStatusFilter, tierFilter, alertFilter, globalBrand, globalCategory]);

    // Initialize override forecasts when override dialog opens
    React.useEffect(() => {
        if (overrideSkuDetail?.success && isOverrideDialogOpen) {
            console.log('[Override] SKU Detail Data:', overrideSkuDetail.data);
            console.log('[Override] MonthlyForecasts:', overrideSkuDetail.data.sku_info.MonthlyForecasts);
            
            try {
                const monthlyForecastsStr = overrideSkuDetail.data.sku_info.MonthlyForecasts;
                
                if (!monthlyForecastsStr) {
                    console.warn('[Override] MonthlyForecasts is empty, using aggregate values');
                    // Use aggregate values divided by 12 as fallback
                    const avgDemand = Math.round(overrideSkuDetail.data.sku_info.ForecastDemand_12Mo / 12);
                    const avgFulfillment = Math.round(overrideSkuDetail.data.sku_info.ForecastFulfillment_12Mo / 12);
                    
                    setOverrideDemandMonths(Array(12).fill(avgDemand));
                    setOverrideFulfillmentMonths(Array(12).fill(avgFulfillment));
                    return;
                }
                
                const monthlyData = JSON.parse(monthlyForecastsStr);
                console.log('[Override] Parsed monthly data:', monthlyData);
                
                // Extract demand and fulfillment arrays
                const demandValues = monthlyData.map((m: any) => Math.round(m.Demand || 0));
                const fulfillmentValues = monthlyData.map((m: any) => Math.round(m.Fulfillment || 0));
                
                console.log('[Override] Demand values:', demandValues);
                console.log('[Override] Fulfillment values:', fulfillmentValues);
                
                setOverrideDemandMonths(demandValues);
                setOverrideFulfillmentMonths(fulfillmentValues);
            } catch (error) {
                console.error('[Override] Failed to parse monthly forecasts:', error);
                // Set defaults using aggregate if parsing fails
                const avgDemand = Math.round(overrideSkuDetail.data.sku_info.ForecastDemand_12Mo / 12);
                const avgFulfillment = Math.round(overrideSkuDetail.data.sku_info.ForecastFulfillment_12Mo / 12);
                
                setOverrideDemandMonths(Array(12).fill(avgDemand));
                setOverrideFulfillmentMonths(Array(12).fill(avgFulfillment));
            }
        }
    }, [overrideSkuDetail, isOverrideDialogOpen]);

    // Auto-fill final forecast based on selected input mode
    React.useEffect(() => {
        if (!overrideSkuDetail?.success || !isOverrideDialogOpen) return;
        
        const data = overrideSkuDetail.data.sku_info;
        const demandMonths = [
            data.Demand_Month_1 || 0, data.Demand_Month_2 || 0, data.Demand_Month_3 || 0,
            data.Demand_Month_4 || 0, data.Demand_Month_5 || 0, data.Demand_Month_6 || 0,
            data.Demand_Month_7 || 0, data.Demand_Month_8 || 0, data.Demand_Month_9 || 0,
            data.Demand_Month_10 || 0, data.Demand_Month_11 || 0, data.Demand_Month_12 || 0
        ];
        const fulfillmentMonths = [
            data.Fulfillment_Month_1 || 0, data.Fulfillment_Month_2 || 0, data.Fulfillment_Month_3 || 0,
            data.Fulfillment_Month_4 || 0, data.Fulfillment_Month_5 || 0, data.Fulfillment_Month_6 || 0,
            data.Fulfillment_Month_7 || 0, data.Fulfillment_Month_8 || 0, data.Fulfillment_Month_9 || 0,
            data.Fulfillment_Month_10 || 0, data.Fulfillment_Month_11 || 0, data.Fulfillment_Month_12 || 0
        ];

        if (forecastInputMode === 'demand') {
            setFinalForecast(demandMonths);
        } else if (forecastInputMode === 'fulfillment') {
            setFinalForecast(fulfillmentMonths);
        } else if (forecastInputMode === 'both') {
            const combined = demandMonths.map((d, i) => d + fulfillmentMonths[i]);
            setFinalForecast(combined);
        } else if (forecastInputMode === 'custom') {
            // Keep current values or zeros
        }
    }, [forecastInputMode, overrideSkuDetail, isOverrideDialogOpen]);

    // Read global brand/category from URL - runs on mount and whenever URL changes
    React.useEffect(() => {
        const updateFromURL = () => {
            try {
                const qs = new URLSearchParams(window.location.search);
                const b = qs.get('brand');
                const c = qs.get('category');
                setGlobalBrand(b);
                setGlobalCategory(c);
            } catch (err) {
                // ignore in non-browser environments
            }
        };

        // Read on mount
        updateFromURL();

        // Listen for popstate (back/forward navigation)
        window.addEventListener('popstate', updateFromURL);

        // Poll for URL changes (Dashboard updates URL via replaceState which doesn't trigger events)
        const intervalId = setInterval(updateFromURL, 500);

        return () => {
            window.removeEventListener('popstate', updateFromURL);
            clearInterval(intervalId);
        };
    }, []);

    // Helper functions
    const getSupplyStatusBadge = (status: string) => {
        switch (status) {
            case 'Available':
                return <Badge className="bg-green-100 text-green-800 border-green-200">🟢 Available</Badge>;
            case 'Constrained':
                return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">🟡 Constrained</Badge>;
            case 'Out of Stock':
                return <Badge className="bg-red-100 text-red-800 border-red-200">🔴 Out of Stock</Badge>;
            case 'Critical Shortage':
                return <Badge className="bg-red-100 text-red-800 border-red-200">🔴 Critical Shortage</Badge>;
            case 'Reserved Only':
                return <Badge className="bg-orange-100 text-orange-800 border-orange-200">🟠 Reserved Only</Badge>;
            case 'Unknown':
                return <Badge className="bg-gray-100 text-gray-800 border-gray-200">⚪ Unknown</Badge>;
            case 'Discontinued':
                return <Badge className="bg-slate-100 text-slate-800 border-slate-200">⚫ Discontinued</Badge>;
            case 'Inactive':
                return <Badge className="bg-gray-100 text-gray-600 border-gray-300">⚪ Inactive</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const getTierBadge = (tier: string) => {
        if (!tier) return null;
        
        switch (tier) {
            case 'Flagship':
                return <Badge className="bg-purple-100 text-purple-800 border-purple-200">Flagship</Badge>;
            case 'Core':
                return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Core</Badge>;
            case 'LongTail':
                return <Badge className="bg-gray-100 text-gray-800 border-gray-200">Long Tail</Badge>;
            default:
                return <Badge variant="outline">{tier}</Badge>;
        }
    };

    const getQualityBadge = (quality: string) => {
        switch (quality) {
            case 'Excellent MAPE':
                return <Badge className="bg-green-100 text-green-800 border-green-200">Excellent</Badge>;
            case 'Good MAPE':
                return <Badge className="bg-blue-100 text-blue-800 border-blue-200">Good</Badge>;
            case 'Acceptable MAPE':
                return <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">Acceptable</Badge>;
            case 'Poor MAPE':
                return <Badge className="bg-red-100 text-red-800 border-red-200">Poor</Badge>;
            default:
                return <Badge variant="outline">{quality}</Badge>;
        }
    };

    const formatNumber = (num: number) => {
        return num.toLocaleString(undefined, { maximumFractionDigits: 0 });
    };

    if (error) {
        return (
            <div className="container mx-auto p-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-red-600">
                            <AlertCircle className="h-5 w-5" />
                            Error Loading Data
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground">{error instanceof Error ? error.message : 'An error occurred'}</p>
                        <Button onClick={() => refetch()} className="mt-4">
                            <RefreshCw className="mr-2 h-4 w-4" />
                            Try Again
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">SKU Drill-Down</h1>
                    <p className="text-muted-foreground">Operational cockpit for SKU-level intervention</p>
                </div>
                <Button onClick={() => refetch()} variant="outline">
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Refresh
                </Button>
            </div>

            {/* Filters */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Filters</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-6">
                        <div className="md:col-span-2">
                            <Input
                                placeholder="Search SKU or name..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full"
                            />
                        </div>

                        <Select value={supplyStatusFilter} onValueChange={setSupplyStatusFilter}>
                            <SelectTrigger>
                                <SelectValue placeholder="Supply Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Supply Status</SelectItem>
                                <SelectItem value="Out of Stock">🔴 Out of Stock</SelectItem>
                                <SelectItem value="Critical Shortage">🔴 Critical Shortage</SelectItem>
                                <SelectItem value="Constrained">🟡 Constrained</SelectItem>
                                <SelectItem value="Reserved Only">🟠 Reserved Only</SelectItem>
                                <SelectItem value="Available">🟢 Available</SelectItem>
                                <SelectItem value="Discontinued">⚫ Discontinued</SelectItem>
                                <SelectItem value="Inactive">⚪ Inactive</SelectItem>
                                <SelectItem value="Unknown">⚪ Unknown</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={alertFilter} onValueChange={setAlertFilter}>
                            <SelectTrigger>
                                <SelectValue placeholder="Alert Level" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Alert Levels</SelectItem>
                                <SelectItem value="All Alerts">🚨 All Alerts (Critical + Warning)</SelectItem>
                                <SelectItem value="CRITICAL">🔴 Critical Only</SelectItem>
                                <SelectItem value="WARNING">⚠️ Warning Only</SelectItem>
                                <SelectItem value="No Alerts">✅ No Alerts (Healthy)</SelectItem>
                            </SelectContent>
                        </Select>

                        <Select value={divisionFilter} onValueChange={setDivisionFilter}>
                            <SelectTrigger>
                                <SelectValue placeholder="Division" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Divisions</SelectItem>
                                {filterOptions?.data.divisions.map(div => (
                                    <SelectItem key={div} value={div}>{div}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>


                        <Select value={tierFilter} onValueChange={setTierFilter}>
                            <SelectTrigger>
                                <SelectValue placeholder="Tier" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Tiers</SelectItem>
                                <SelectItem value="Flagship">Flagship</SelectItem>
                                <SelectItem value="Core">Core</SelectItem>
                                <SelectItem value="LongTail">Long Tail</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="flex items-center gap-4 mt-4">
                        <Select value={pageSize.toString()} onValueChange={(value) => setPageSize(parseInt(value))}>
                            <SelectTrigger className="w-32">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="25">25 per page</SelectItem>
                                <SelectItem value="50">50 per page</SelectItem>
                                <SelectItem value="100">100 per page</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            {/* Results Table */}
            <Card>
                <CardHeader>
                    <CardTitle>SKU Results</CardTitle>
                    <CardDescription>
                        {isLoading ? (
                            <span className="flex items-center gap-2">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                Loading...
                            </span>
                        ) : skuData?.success ? (
                            `Showing ${((skuData.pagination.page - 1) * skuData.pagination.page_size) + 1}-${Math.min(skuData.pagination.page * skuData.pagination.page_size, skuData.pagination.total_items)} of ${formatNumber(skuData.pagination.total_items)} SKUs`
                        ) : (
                            'No data available'
                        )}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : skuData?.success && skuData.data.length > 0 ? (
                        <>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-[130px]">SKU</TableHead>
                                        <TableHead className="min-w-[200px]">Name</TableHead>
                                        <TableHead className="w-[120px]">Division</TableHead>
                                        <TableHead className="w-[120px]">Tier</TableHead>
                                        <TableHead className="w-[160px]">Supply Status</TableHead>
                                        <TableHead className="text-right w-[120px]">Days Supply</TableHead>
                                        <TableHead className="text-right w-[120px]">Backorders</TableHead>
                                        <TableHead className="min-w-[240px]">Alert</TableHead>
                                        <TableHead className="w-[110px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {skuData.data.map((sku) => (
                                        <TableRow 
                                            key={sku.SKU}
                                            className="hover:bg-muted/50"
                                        >
                                            <TableCell className="font-medium py-3">{sku.SKU}</TableCell>
                                            <TableCell className="py-3">{sku.Name}</TableCell>
                                            <TableCell className="py-3">{sku.Division}</TableCell>
                                            <TableCell className="py-3">{getTierBadge(sku.Tier)}</TableCell>
                                            <TableCell className="whitespace-nowrap py-3">{getSupplyStatusBadge(sku.SupplyStatus)}</TableCell>
                                            <TableCell className="text-right py-3">
                                                {sku.DaysOfSupply !== null ? (
                                                    <div className="flex flex-col items-end">
                                                        <span>{sku.DaysOfSupply} days</span>
                                                        {sku.Coverage_Months !== undefined && (
                                                            <span className="text-[10px] text-muted-foreground">
                                                                ({sku.Coverage_Months}mo)
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : 'N/A'}
                                            </TableCell>
                                            <TableCell className="text-right py-3">
                                                {sku.BackorderQty > 0 ? (
                                                    <span className="text-red-600 font-medium">
                                                        {formatNumber(sku.BackorderQty)}
                                                    </span>
                                                ) : (
                                                    <span className="text-muted-foreground">0</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-3">
                                                {sku.Alert && (
                                                    <div className="flex items-center gap-1">
                                                        <Badge 
                                                            variant="outline" 
                                                            className={`shrink-0 ${sku.Alert === 'Critical' 
                                                                ? 'bg-red-100 text-red-900 border-red-300' 
                                                                : 'bg-orange-100 text-orange-900 border-orange-300'
                                                            }`}
                                                        >
                                                            <AlertCircle className="h-3 w-3" />
                                                        </Badge>
                                                        {sku.AlertReason && (
                                                            <span className="text-[10px] text-gray-600 line-clamp-1" title={sku.AlertReason}>
                                                                {sku.AlertReason}
                                                            </span>
                                                        )}
                                                    </div>
                                                )}
                                            </TableCell>
                                            <TableCell className="py-3">
                                                <Button 
                                                    variant="outline" 
                                                    size="sm"
                                                    className="h-8 px-3"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setOverrideSKU(sku.SKU);
                                                        setIsOverrideDialogOpen(true);
                                                    }}
                                                >
                                                    Override
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>

                            {/* Pagination */}
                            {skuData.pagination.total_pages > 1 && (
                                <div className="flex items-center justify-between mt-4 pt-4 border-t">
                                    <div className="text-sm text-muted-foreground">
                                        Page {skuData.pagination.page} of {skuData.pagination.total_pages}
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCurrentPage(1)}
                                            disabled={currentPage === 1}
                                        >
                                            <ChevronsLeft className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                            disabled={currentPage === 1}
                                        >
                                            <ChevronLeft className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCurrentPage(p => Math.min(skuData.pagination.total_pages, p + 1))}
                                            disabled={currentPage === skuData.pagination.total_pages}
                                        >
                                            <ChevronRight className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => setCurrentPage(skuData.pagination.total_pages)}
                                            disabled={currentPage === skuData.pagination.total_pages}
                                        >
                                            <ChevronsRight className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="text-center py-12">
                            <Package className="mx-auto h-12 w-12 text-muted-foreground" />
                            <h3 className="mt-4 text-lg font-semibold">No SKUs Found</h3>
                            <p className="text-muted-foreground">Try adjusting your filters</p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Enhanced Override Form Dialog - All-in-One */}
            <Dialog open={isOverrideDialogOpen} onOpenChange={setIsOverrideDialogOpen}>
                <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>SKU Override: {overrideSKU}</DialogTitle>
                        <DialogDescription>
                            Complete override submission with full context
                        </DialogDescription>
                    </DialogHeader>

                    {overrideSkuDetail?.success ? (
                        <div className="space-y-6">
                            {/* SECTION 1: SKU INFO & INVENTORY CONTEXT */}
                            <div className="grid grid-cols-2 gap-4">
                                {/* Left: Product Info */}
                                <div className="space-y-2">
                                    <h3 className="font-semibold text-sm">Product Information</h3>
                                    <div className="text-sm space-y-1">
                                        <div><span className="text-muted-foreground">Name:</span> {overrideSkuDetail.data.sku_info.Name}</div>
                                        <div><span className="text-muted-foreground">Brand:</span> {overrideSkuDetail.data.sku_info.Brand}</div>
                                        <div><span className="text-muted-foreground">Model:</span> {overrideSkuDetail.data.sku_info.Model}</div>
                                        <div><span className="text-muted-foreground">Division:</span> {overrideSkuDetail.data.sku_info.Division}</div>
                                        <div><span className="text-muted-foreground">Category:</span> {overrideSkuDetail.data.sku_info.Category}</div>
                                        <div><span className="text-muted-foreground">Tier:</span> {overrideSkuDetail.data.sku_info.Tier}</div>
                                    </div>
                                </div>

                                {/* Right: Inventory Context (Blue Box) */}
                                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg space-y-2">
                                    <h3 className="font-semibold text-sm text-blue-900">Inventory Context</h3>
                                    <div className="text-sm space-y-1">
                                        <div><span className="text-muted-foreground">OnHand:</span> <span className="font-medium">{Math.round(overrideSkuDetail.data.sku_info.OnHandQty).toLocaleString()} units</span></div>
                                        <div><span className="text-muted-foreground">Reserved:</span> <span className="font-medium">{Math.round(overrideSkuDetail.data.sku_info.ReservedQty).toLocaleString()} units</span></div>
                                        <div><span className="text-muted-foreground">Available:</span> <span className="font-medium">{Math.round(overrideSkuDetail.data.sku_info.AvailableQty).toLocaleString()} units</span></div>
                                        <div><span className="text-muted-foreground">Coverage:</span> <span className="font-medium">{overrideSkuDetail.data.sku_info.Coverage_Months?.toFixed(1) || 'N/A'} months</span></div>
                                        <div><span className="text-muted-foreground">Days Supply:</span> <span className="font-medium">{overrideSkuDetail.data.sku_info.DaysOfSupply !== null ? `${Math.round(overrideSkuDetail.data.sku_info.DaysOfSupply)} days` : 'N/A'}</span></div>
                                        <div>
                                            <span className="text-muted-foreground">Backorders:</span> 
                                            <span className={`font-bold ml-1 ${overrideSkuDetail.data.sku_info.BackorderQty > 0 ? 'text-red-600' : ''}`}>
                                                {Math.round(overrideSkuDetail.data.sku_info.BackorderQty).toLocaleString()} units
                                                {overrideSkuDetail.data.sku_info.BackorderQty > 0 && ' 🔴'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="text-muted-foreground">Inbound POs:</span> 
                                            <span className={`font-medium ml-1 ${overrideSkuDetail.data.sku_info.FutureOrderedQty > 0 ? 'text-green-600' : ''}`}>
                                                {Math.round(overrideSkuDetail.data.sku_info.FutureOrderedQty).toLocaleString()} units
                                                {overrideSkuDetail.data.sku_info.FutureOrderedQty > 0 && ' 🟢'}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* SECTION 2: SYSTEM FORECASTS & CHARTS */}
                            <div className="space-y-4">
                                {/* System Forecasts */}
                                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                    <h3 className="font-semibold mb-2">System Forecasts (Next 12 Months)</h3>
                                    <ul className="space-y-1 text-sm">
                                        <li>• Demand Forecast: <span className="font-semibold">{overrideSkuDetail.data.sku_info.ForecastDemand_12Mo.toLocaleString()} units</span></li>
                                        <li>• Fulfillment Forecast: <span className="font-semibold">{overrideSkuDetail.data.sku_info.ForecastFulfillment_12Mo.toLocaleString()} units</span></li>
                                        <li>• Capacity Gap: <span className="font-semibold text-orange-600">{overrideSkuDetail.data.sku_info.CapacityGap_12Mo.toLocaleString()} units ⚠️</span></li>
                                        <li>• Fulfillment Rate: <span className={`font-semibold ${(overrideSkuDetail.data.sku_info.ForecastFulfillment_12Mo / overrideSkuDetail.data.sku_info.ForecastDemand_12Mo * 100) < 70 ? 'text-red-600' : 'text-green-600'}`}>
                                            {((overrideSkuDetail.data.sku_info.ForecastFulfillment_12Mo / overrideSkuDetail.data.sku_info.ForecastDemand_12Mo) * 100).toFixed(1)}%
                                        </span></li>
                                    </ul>
                                </div>

                                {/* Forecast Quality Assessment */}
                                <div className="grid grid-cols-3 gap-3">
                                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                                        <div className="text-xs text-muted-foreground mb-1">Quality Grade</div>
                                        <div className={`text-lg font-bold ${
                                            overrideSkuDetail.data.sku_info.DataQuality === 'EXCELLENT' ? 'text-green-600' :
                                            overrideSkuDetail.data.sku_info.DataQuality === 'GOOD' ? 'text-blue-600' :
                                            overrideSkuDetail.data.sku_info.DataQuality === 'FAIR' ? 'text-yellow-600' :
                                            overrideSkuDetail.data.sku_info.DataQuality === 'POOR' ? 'text-red-600' :
                                            'text-gray-600'
                                        }`}>
                                            {overrideSkuDetail.data.sku_info.DataQuality || 'N/A'}
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-1">
                                            {overrideSkuDetail.data.sku_info.ForecastAccuracy ? `${overrideSkuDetail.data.sku_info.ForecastAccuracy.toFixed(1)}% accuracy` : 'Forecasting quality'}
                                        </div>
                                    </div>
                                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                                        <div className="text-xs text-muted-foreground mb-1">Confidence Score</div>
                                        <div className={`text-lg font-bold ${
                                            (overrideSkuDetail.data.sku_info.ConfidenceLevel || 0) >= 80 ? 'text-green-600' :
                                            (overrideSkuDetail.data.sku_info.ConfidenceLevel || 0) >= 60 ? 'text-yellow-600' :
                                            'text-red-600'
                                        }`}>
                                            {overrideSkuDetail.data.sku_info.ConfidenceLevel ? `${overrideSkuDetail.data.sku_info.ConfidenceLevel.toFixed(1)}%` : 'N/A'}
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-1">System confidence</div>
                                    </div>
                                    <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg">
                                        <div className="text-xs text-muted-foreground mb-1">System Status</div>
                                        <div className={`text-sm font-bold ${overrideSkuDetail.data.sku_info.Alert === 'Critical' ? 'text-red-600' : overrideSkuDetail.data.sku_info.Alert === 'Warning' ? 'text-yellow-600' : 'text-green-600'}`}>
                                            {overrideSkuDetail.data.sku_info.Alert === 'Critical' ? '🔴 CRITICAL' : overrideSkuDetail.data.sku_info.Alert === 'Warning' ? '⚠️ WARNING' : '✓ OK'}
                                        </div>
                                        <div className="text-xs text-muted-foreground mt-1">
                                            {overrideSkuDetail.data.sku_info.AlertReason || 'No alerts'}
                                        </div>
                                    </div>
                                </div>

                                {/* Chart 1: Monthly Forecast (Demand vs Fulfillment) */}
                                <div>
                                    <h4 className="text-sm font-medium mb-2">📊 Monthly Forecast (Demand vs Fulfillment)</h4>
                                    <div className="h-[350px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <LineChart data={(() => {
                                                const months = [];
                                                const skuInfo = overrideSkuDetail.data.sku_info as any;
                                                for (let i = 1; i <= 12; i++) {
                                                    months.push({
                                                        month: getMonthLabel(i - 1), // Future months starting from current month
                                                        demand: skuInfo[`Demand_Month_${i}`] || 0,
                                                        fulfillment: skuInfo[`Fulfillment_Month_${i}`] || 0,
                                                        gap: (skuInfo[`Demand_Month_${i}`] || 0) - (skuInfo[`Fulfillment_Month_${i}`] || 0)
                                                    });
                                                }
                                                return months;
                                            })()}>
                                                <CartesianGrid strokeDasharray="3 3" />
                                                <XAxis 
                                                    dataKey="month" 
                                                    angle={-45}
                                                    textAnchor="end"
                                                    height={80}
                                                    tick={{ fontSize: 11 }}
                                                />
                                                <YAxis />
                                                <Tooltip />
                                                <Legend />
                                                <Line type="monotone" dataKey="demand" stroke="#3b82f6" name="Demand" strokeWidth={2} />
                                                <Line type="monotone" dataKey="fulfillment" stroke="#22c55e" name="Fulfillment" strokeWidth={2} />
                                            </LineChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Chart 2: Historical Sales */}
                                <div>
                                    <h4 className="text-sm font-medium mb-2">📊 Historical Sales (Last 12 Months)</h4>
                                    <div className="h-[300px]">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={(() => {
                                                const months = [];
                                                const skuInfo = overrideSkuDetail.data.sku_info as any;
                                                for (let i = 1; i <= 12; i++) {
                                                    // Historical months: i=1 is 12 months ago, i=12 is 1 month ago
                                                    months.push({
                                                        month: getMonthLabel(-(13 - i)), // Past months
                                                        sales: skuInfo[`ActualSales_Month_${i}`] || 0
                                                    });
                                                }
                                                return months;
                                            })()}>
                                                <CartesianGrid strokeDasharray="3 3" />
                                                <XAxis 
                                                    dataKey="month" 
                                                    angle={-45}
                                                    textAnchor="end"
                                                    height={80}
                                                    tick={{ fontSize: 11 }}
                                                />
                                                <YAxis />
                                                <Tooltip />
                                                <Legend />
                                                <Bar dataKey="sales" fill="#8b5cf6" name="Actual Sales" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>

                                {/* Chart 3: Backorder Details */}
                                <div>
                                    <h4 className="text-sm font-medium mb-2">📊 Active Backorder Orders</h4>
                                    <div className="text-sm space-y-2">
                                        {overrideSkuDetail.data.backorders && overrideSkuDetail.data.backorders.length > 0 ? (
                                            <>
                                                <p className="text-muted-foreground">
                                                    <span className="font-semibold text-red-600">{overrideSkuDetail.data.backorders.length}</span> active backorder orders totaling{' '}
                                                    <span className="font-semibold text-red-600">
                                                        {Math.round(overrideSkuDetail.data.backorders.reduce((sum, bo) => sum + bo.ORDEREDSALESQUANTITY, 0)).toLocaleString()}
                                                    </span> units
                                                </p>
                                                <div className="max-h-[200px] overflow-y-auto border rounded p-2 space-y-1">
                                                    {overrideSkuDetail.data.backorders.map((bo, idx) => (
                                                        <div key={idx} className="text-xs flex justify-between border-b pb-1">
                                                            <span>{bo.SALESORDERNUMBER}</span>
                                                            <span className="font-medium">{Math.round(bo.ORDEREDSALESQUANTITY)} units</span>
                                                            <span className="text-muted-foreground">{bo.Backorder_Age_Days} days old</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </>
                                        ) : (
                                            <p className="text-muted-foreground">No active backorders</p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* SECTION 3: OVERRIDE REASON */}
                            <div className="space-y-2">
                                <Label htmlFor="override-reason">Override Reason *</Label>
                                <Select value={overrideReason} onValueChange={setOverrideReason}>
                                    <SelectTrigger id="override-reason">
                                        <SelectValue placeholder="Select override reason..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Market Intelligence">📊 Market Intelligence</SelectItem>
                                        <SelectItem value="Customer Commitment">🤝 Customer Commitment</SelectItem>
                                        <SelectItem value="Capacity Change">⚙️ Capacity Change</SelectItem>
                                        <SelectItem value="Inventory Strategy">📦 Inventory Strategy</SelectItem>
                                        <SelectItem value="Promotion Event">🎉 Promotion Event</SelectItem>
                                        <SelectItem value="Seasonal Adjustment">🌡️ Seasonal Adjustment</SelectItem>
                                        <SelectItem value="Supply Constraint">🚧 Supply Constraint</SelectItem>
                                        <SelectItem value="Product Lifecycle">🔄 Product Lifecycle</SelectItem>
                                        <SelectItem value="Other">➕ Other (specify below)</SelectItem>
                                    </SelectContent>
                                </Select>
                                {overrideReason === 'Other' && (
                                    <Textarea
                                        placeholder="Please specify the reason for override..."
                                        value={overrideComment}
                                        onChange={(e) => setOverrideComment(e.target.value)}
                                        rows={3}
                                        className="mt-2"
                                    />
                                )}
                            </div>

                            {/* SECTION 4: IMPACT CATEGORY */}
                            <div className="space-y-2">
                                <Label htmlFor="impact-category">Impact Category *</Label>
                                <Select value={impactCategory} onValueChange={setImpactCategory}>
                                    <SelectTrigger id="impact-category">
                                        <SelectValue placeholder="Select impact level..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="CRITICAL">🔴 CRITICAL (Severe business impact)</SelectItem>
                                        <SelectItem value="HIGH">🟠 HIGH (Significant impact)</SelectItem>
                                        <SelectItem value="MEDIUM">🟡 MEDIUM (Moderate impact)</SelectItem>
                                        <SelectItem value="LOW">🟢 LOW (Minor adjustment)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* SECTION 5: CONFIDENCE LEVEL */}
                            <div className="space-y-2">
                                <Label htmlFor="confidence-level">Confidence Level *</Label>
                                <Select value={confidenceLevel} onValueChange={setConfidenceLevel}>
                                    <SelectTrigger id="confidence-level">
                                        <SelectValue placeholder="Select confidence level..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="High">✅ High (Very confident in override)</SelectItem>
                                        <SelectItem value="Medium">⚠️ Medium (Somewhat confident)</SelectItem>
                                        <SelectItem value="Low">❓ Low (Low confidence, needs review)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* SECTION 6: FORECAST INPUT MODE */}
                            <div className="space-y-3">
                                <Label>How would you like to input the final forecast?</Label>
                                <RadioGroup value={forecastInputMode} onValueChange={(value: any) => setForecastInputMode(value)}>
                                    <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                                        <RadioGroupItem value="demand" id="mode-demand" />
                                        <Label htmlFor="mode-demand" className="flex-1 cursor-pointer">
                                            <div className="font-medium">Use Demand Forecast</div>
                                            <div className="text-sm text-muted-foreground">
                                                Copy system's demand forecast ({overrideSkuDetail.data.sku_info.ForecastDemand_12Mo.toLocaleString()} units)
                                            </div>
                                        </Label>
                                    </div>
                                    <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                                        <RadioGroupItem value="fulfillment" id="mode-fulfillment" />
                                        <Label htmlFor="mode-fulfillment" className="flex-1 cursor-pointer">
                                            <div className="font-medium">Use Fulfillment Forecast</div>
                                            <div className="text-sm text-muted-foreground">
                                                Copy system's fulfillment forecast ({overrideSkuDetail.data.sku_info.ForecastFulfillment_12Mo.toLocaleString()} units)
                                            </div>
                                        </Label>
                                    </div>
                                    <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                                        <RadioGroupItem value="both" id="mode-both" />
                                        <Label htmlFor="mode-both" className="flex-1 cursor-pointer">
                                            <div className="font-medium">Add Both</div>
                                            <div className="text-sm text-muted-foreground">
                                                Sum demand + fulfillment ({(overrideSkuDetail.data.sku_info.ForecastDemand_12Mo + overrideSkuDetail.data.sku_info.ForecastFulfillment_12Mo).toLocaleString()} units)
                                            </div>
                                        </Label>
                                    </div>
                                    <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer">
                                        <RadioGroupItem value="custom" id="mode-custom" />
                                        <Label htmlFor="mode-custom" className="flex-1 cursor-pointer">
                                            <div className="font-medium">Custom (Manual Entry)</div>
                                            <div className="text-sm text-muted-foreground">
                                                Enter forecast from scratch
                                            </div>
                                        </Label>
                                    </div>
                                </RadioGroup>
                            </div>

                            {/* SECTION 7: FINAL FORECAST (12 MONTHS) */}
                            <div className="space-y-3">
                                <Label>Final Override Forecast (12 Months)</Label>
                                <div className="grid grid-cols-2 gap-3">
                                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((month) => (
                                        <div key={month}>
                                            <Label htmlFor={`month-${month}`} className="text-xs">Month {month}</Label>
                                            <Input
                                                id={`month-${month}`}
                                                type="number"
                                                value={finalForecast[month - 1]}
                                                onChange={(e) => {
                                                    const newForecast = [...finalForecast];
                                                    newForecast[month - 1] = parseInt(e.target.value) || 0;
                                                    setFinalForecast(newForecast);
                                                }}
                                                className="h-8 text-sm"
                                            />
                                        </div>
                                    ))}
                                </div>

                                {/* Real-Time Summary */}
                                <div className="mt-4 p-4 bg-gradient-to-r from-blue-50 to-purple-50 border rounded-lg">
                                    <h4 className="font-semibold mb-2">Override Summary</h4>
                                    <div className="grid grid-cols-2 gap-4 text-sm">
                                        <div>
                                            <div className="text-muted-foreground">Override Total</div>
                                            <div className="text-lg font-bold">{finalForecast.reduce((a, b) => a + b, 0).toLocaleString()} units</div>
                                        </div>
                                        <div>
                                            <div className="text-muted-foreground">System Demand</div>
                                            <div className="text-lg">{overrideSkuDetail.data.sku_info.ForecastDemand_12Mo.toLocaleString()} units</div>
                                        </div>
                                        <div>
                                            <div className="text-muted-foreground">System Fulfillment</div>
                                            <div className="text-lg">{overrideSkuDetail.data.sku_info.ForecastFulfillment_12Mo.toLocaleString()} units</div>
                                        </div>
                                        <div>
                                            <div className="text-muted-foreground">Delta vs Demand</div>
                                            <div className={`text-lg font-semibold ${(finalForecast.reduce((a, b) => a + b, 0) - overrideSkuDetail.data.sku_info.ForecastDemand_12Mo) > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                                {(finalForecast.reduce((a, b) => a + b, 0) - overrideSkuDetail.data.sku_info.ForecastDemand_12Mo) > 0 ? '+' : ''}
                                                {(finalForecast.reduce((a, b) => a + b, 0) - overrideSkuDetail.data.sku_info.ForecastDemand_12Mo).toLocaleString()} units 
                                                ({(((finalForecast.reduce((a, b) => a + b, 0) - overrideSkuDetail.data.sku_info.ForecastDemand_12Mo) / overrideSkuDetail.data.sku_info.ForecastDemand_12Mo) * 100).toFixed(1)}%)
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* SECTION 8: AUTO-CAPTURED INFO */}
                            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                                <h4 className="font-semibold mb-2 text-green-900">Submission Details (Auto-captured)</h4>
                                <ul className="space-y-1 text-sm text-green-800">
                                    <li>• Submitted By: {user?.name || 'Unknown'} ({user?.email || 'N/A'})</li>
                                    <li>• SKU: {overrideSKU}</li>
                                    <li>• Current Inventory: OnHand {overrideSkuDetail.data.sku_info.OnHandQty}, Available {overrideSkuDetail.data.sku_info.AvailableQty}</li>
                                    <li>• System Demand: {overrideSkuDetail.data.sku_info.ForecastDemand_12Mo} | Fulfillment: {overrideSkuDetail.data.sku_info.ForecastFulfillment_12Mo}</li>
                                    <li>• Timestamp: {new Date().toLocaleString()}</li>
                                </ul>
                            </div>

                            {/* SECTION 9: ACTION BUTTONS */}
                            <div className="flex justify-end gap-3 pt-4 border-t">
                                <Button 
                                    variant="outline" 
                                    onClick={() => {
                                        setIsOverrideDialogOpen(false);
                                        setOverrideReason('');
                                        setOverrideComment('');
                                        setImpactCategory('');
                                        setConfidenceLevel('');
                                        setForecastInputMode('custom');
                                        setFinalForecast(Array(12).fill(0));
                                    }}
                                >
                                    Cancel
                                </Button>
                                <Button 
                                    onClick={async () => {
                                        if (!overrideReason || !impactCategory || !confidenceLevel) {
                                            toast({
                                                title: "Missing Information",
                                                description: "Please fill in all required fields",
                                                variant: "destructive"
                                            });
                                            return;
                                        }
                                        if (overrideReason === 'Other' && !overrideComment) {
                                            toast({
                                                title: "Comment Required",
                                                description: "Please specify the reason for override",
                                                variant: "destructive"
                                            });
                                            return;
                                        }

                                        try {
                                            const response = await fetch(`${API_BASE}/sku-drilldown/override`, {
                                                method: 'POST',
                                                headers: { 
                                                    'Content-Type': 'application/json',
                                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                                },
                                                body: JSON.stringify({
                                                    sku: overrideSKU,
                                                    model_code: overrideSkuDetail.data?.sku_info?.ModelCode || null,
                                                    material_name: overrideSkuDetail.data?.sku_info?.Name || null,
                                                    tier: overrideSkuDetail.data?.sku_info?.Tier || null,
                                                    division: overrideSkuDetail.data?.sku_info?.Division || null,
                                                    category: overrideSkuDetail.data?.sku_info?.Category || null,
                                                    brand: overrideSkuDetail.data?.sku_info?.Brand || null,
                                                    execution_id: overrideSkuDetail.data?.sku_info?.ExecutionID || null,
                                                    forecast_date: overrideSkuDetail.data?.sku_info?.ForecastDate || null,
                                                    override_reason: overrideReason === 'Other' ? overrideComment : overrideReason,
                                                    impact_category: impactCategory,
                                                    analyst_confidence: confidenceLevel,
                                                    system_demand: overrideDemandMonths,  // Original system forecast
                                                    system_fulfillment: overrideFulfillmentMonths,  // Original system forecast
                                                    override_demand: finalForecast,
                                                    override_fulfillment: finalForecast,
                                                    on_hand_qty: overrideSkuDetail.data?.sku_info?.OnHandQty || 0,
                                                    backorder_qty: overrideSkuDetail.data?.sku_info?.BackorderQty || 0,
                                                    days_of_supply: overrideSkuDetail.data?.sku_info?.DaysOfSupply || 0,
                                                    supply_status: overrideSkuDetail.data?.sku_info?.SupplyStatus || 'Unknown'
                                                }),
                                            });

                                            if (response.ok) {
                                                const result = await response.json();
                                                toast({
                                                    title: "Override Submitted",
                                                    description: `Override saved successfully! ID: ${result.data?.override_id}`,
                                                });
                                                setIsOverrideDialogOpen(false);
                                                setOverrideReason('');
                                                setOverrideComment('');
                                                setImpactCategory('');
                                                setConfidenceLevel('');
                                                setForecastInputMode('custom');
                                                setFinalForecast(Array(12).fill(0));
                                            } else {
                                                const errorData = await response.json();
                                                console.error('Backend error:', errorData);
                                                throw new Error(errorData.error || 'Submission failed');
                                            }
                                        } catch (error: any) {
                                            console.error('Submission error:', error);
                                            toast({
                                                title: "Submission Error",
                                                description: error.message || "Failed to submit override. Please try again.",
                                                variant: "destructive"
                                            });
                                        }
                                    }}
                                    disabled={!overrideReason || !impactCategory || !confidenceLevel}
                                >
                                    Submit Override
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}
