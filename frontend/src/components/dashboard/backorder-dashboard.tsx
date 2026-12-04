'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useQuery } from '@tanstack/react-query';
import { Loader2, AlertTriangle, TrendingUp, Package, Clock, Users, MapPin, Info } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { API_BASE } from '@/lib/apiBase';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Cell, Pie, PieChart, Legend, Tooltip as RechartsTooltip } from 'recharts';

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

interface SummaryCards {
    TotalAmount: number;
    TotalCount: number;
    BackOrdersAmount: number;
    BackOrdersCount: number;
    BackOrdersPercentage: number;
    OpenOrdersAmount: number;
    OpenOrdersCount: number;
    OpenOrdersPercentage: number;
    AvgDaysOld: number;
    MinDaysOld: number;
    MaxDaysOld: number;
    OrdersOver90Days: number;
    ReportDate: string;
    CutoffDate: string;
}

interface AgingBucket {
    AgeBucket: string;
    SortOrder: number;
    TotalAmount: number;
    OrderCount: number;
    Percentage: number;
    ColorCode: string;
}

interface LifecycleHeatmap {
    Division: string;
    SKUCount: number;
    ActiveSalesAmount: number;
    ActiveSalesPercentage: number;
    PreProductionAmount: number;
    PreProductionPercentage: number;
    EndOfLifeAmount: number;
    EndOfLifePercentage: number;
    TotalAmount: number;
}

interface TopProduct {
    ItemNumber: string;
    ProductName: string;
    Brand: string;
    ProductLifecycle: string;
    TotalBackorderAmount: number;
    OrderCount: number;
    AvgDaysOld: number;
    PercentageOfTotal: number;
}

interface RegionalBreakdown {
    Region: string;
    TotalAmount: number;
    OrderCount: number;
    Percentage: number;
    AvgDaysOld: number;
}

interface TopCustomer {
    CustomerAccount: string;
    CustomerName: string;
    Country: string;
    Region: string;
    TotalBackorderAmount: number;
    OrderCount: number;
    UniqueOrders: number;
    AvgDaysOld: number;
    PercentageOfTotal: number;
}

interface CategoryBreakdown {
    Category: string;
    TotalAmount: number;
    OrderCount: number;
    Percentage: number;
    AvgDaysOld: number;
}

interface BackOrdersVsOpen {
    OrderType: string;
    Amount: number;
    OrderCount: number;
    Percentage: number;
}

interface BackorderDashboardResponse {
    success: boolean;
    data: {
        summaryCards: SummaryCards;
        agingBreakdown: AgingBucket[];
        lifecycleHeatmap: LifecycleHeatmap[];
        topProducts: TopProduct[];
        regionalBreakdown: RegionalBreakdown[];
        topCustomers: TopCustomer[];
        categoryBreakdown: CategoryBreakdown[];
        backOrdersVsOpen: BackOrdersVsOpen[];
    };
    timestamp: string;
}

interface BackorderDashboardProps {
    brand?: string | null;
    category?: string | null;
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const formatCurrency = (value: number | null | undefined): string => {
    if (value === null || value === undefined || isNaN(value)) {
        return '$0';
    }
    if (value >= 1000000) {
        return `$${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
        return `$${(value / 1000).toFixed(0)}K`;
    }
    return `$${value.toFixed(0)}`;
};

const formatFullCurrency = (value: number | null | undefined): string => {
    if (value === null || value === undefined || isNaN(value)) {
        return '$0';
    }
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
};

const formatPercentage = (pct: number | null | undefined): string => {
    if (pct === null || pct === undefined || isNaN(pct)) {
        return '0.0%';
    }
    return `${pct.toFixed(1)}%`;
};

const formatNumber = (num: number | null | undefined): string => {
    if (num === null || num === undefined || isNaN(num)) {
        return '0';
    }
    return new Intl.NumberFormat('en-US').format(num);
};

const getColorForAgeBucket = (colorCode: string): string => {
    const colors: Record<string, string> = {
        green: '#22c55e',
        'light-green': '#84cc16',
        yellow: '#eab308',
        orange: '#f97316',
        red: '#ef4444',
    };
    return colors[colorCode] || '#6b7280';
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function BackorderDashboard({ brand, category }: BackorderDashboardProps) {
    const { data, isLoading, error } = useQuery<BackorderDashboardResponse>({
        queryKey: ['backorder-dashboard', brand, category],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (brand && brand !== 'All') params.append('brand', brand);
            if (category && category !== 'All') params.append('category', category);
            
            const url = `${API_BASE}/backorder/dashboard${params.toString() ? `?${params.toString()}` : ''}`;
            const response = await fetch(url, {
                headers: {
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
            });
            
            if (!response.ok) {
                throw new Error('Failed to fetch backorder dashboard data');
            }
            
            return response.json();
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
        refetchInterval: 10 * 60 * 1000, // 10 minutes
    });

    if (isLoading) {
        return (
            <Card className="w-full">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        Backorder Operations Dashboard
                    </CardTitle>
                    <CardDescription>Comprehensive backorder analytics and insights</CardDescription>
                </CardHeader>
                <CardContent className="flex items-center justify-center py-12">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                </CardContent>
            </Card>
        );
    }

    if (error || !data?.success) {
        return (
            <Card className="w-full">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        Backorder Operations Dashboard
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Error Loading Backorder Data</AlertTitle>
                        <AlertDescription>
                            {error instanceof Error ? error.message : 'Failed to load backorder dashboard. Please try again later.'}
                        </AlertDescription>
                    </Alert>
                </CardContent>
            </Card>
        );
    }

    // Check if data exists and has the expected structure
    if (!data?.data) {
        return (
            <Card className="w-full">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        Backorder Operations Dashboard
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>No Data Available</AlertTitle>
                        <AlertDescription>
                            No backorder data available at this time.
                        </AlertDescription>
                    </Alert>
                </CardContent>
            </Card>
        );
    }

    const { summaryCards, agingBreakdown, lifecycleHeatmap, topProducts, regionalBreakdown, topCustomers, categoryBreakdown, backOrdersVsOpen } = data.data;

    // Additional null checks with defaults
    const safeAgingBreakdown = agingBreakdown || [];
    const safeLifecycleHeatmap = lifecycleHeatmap || [];
    const safeTopProducts = topProducts || [];
    const safeRegionalBreakdown = regionalBreakdown || [];
    const safeTopCustomers = topCustomers || [];
    const safeCategoryBreakdown = categoryBreakdown || [];
    const safeBackOrdersVsOpen = backOrdersVsOpen || [];

    // If no summary cards, show error
    if (!summaryCards) {
        return (
            <Card className="w-full">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5" />
                        Backorder Operations Dashboard
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertTitle>Incomplete Data</AlertTitle>
                        <AlertDescription>
                            Backorder data is incomplete. Please try refreshing the page.
                        </AlertDescription>
                    </Alert>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-6">
            {/* ============================================ */}
            {/* BACKORDER FACTORY VIEW - CONSOLIDATED KPIs */}
            {/* ============================================ */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <div className="flex items-center gap-2 cursor-help">
                                        <CardTitle className="flex items-center gap-2">
                                            <Package className="h-5 w-5" />
                                            Backorder Factory View
                                        </CardTitle>
                                        <Info className="h-4 w-4 text-muted-foreground" />
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-md">
                                    <p className="font-semibold mb-2">Factory Backorder Calculation</p>
                                    <div className="space-y-2 text-xs">
                                        <div className="border-l-2 border-orange-500 pl-2">
                                            <p className="font-medium">Back Orders (60.3%):</p>
                                            <p className="text-muted-foreground">Created Date + 90 days ≤ Today (order is 90+ days old)</p>
                                        </div>
                                        <div className="border-l-2 border-blue-500 pl-2">
                                            <p className="font-medium">Open Orders (39.7%):</p>
                                            <p className="text-muted-foreground">Created Date + 90 days &gt; Today (order is less than 90 days old)</p>
                                        </div>
                                        <div className="border-l-2 border-red-500 pl-2">
                                            <p className="font-medium">Critical Orders:</p>
                                            <p className="text-muted-foreground">Back orders (&gt;90 days old) requiring immediate attention</p>
                                        </div>
                                    </div>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    </div>
                    <CardDescription>
                        Comprehensive backorder metrics and operational insights. Back orders are calculated as: <strong>Created Date + 90 days ≤ Today</strong>
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        {/* Total Backorders */}
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                                <Package className="h-4 w-4" />
                                Total Backorders
                            </div>
                            <div className="text-2xl font-bold">{formatCurrency(summaryCards.TotalAmount)}</div>
                            <p className="text-xs text-muted-foreground">
                                {formatNumber(summaryCards.TotalCount)} order lines
                            </p>
                        </div>

                        {/* Back Orders (Old) */}
                        <div className="space-y-2 rounded-lg border border-orange-200 bg-orange-50 p-3">
                            <div className="flex items-center gap-2 text-sm font-medium text-orange-700">
                                <AlertTriangle className="h-4 w-4" />
                                Back Orders
                            </div>
                            <div className="text-2xl font-bold text-orange-700">{formatCurrency(summaryCards.BackOrdersAmount)}</div>
                            <p className="text-xs text-orange-600">
                                {formatPercentage(summaryCards.BackOrdersPercentage)} • {formatNumber(summaryCards.BackOrdersCount)} lines
                            </p>
                        </div>

                        {/* Open Orders (Recent) */}
                        <div className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-3">
                            <div className="flex items-center gap-2 text-sm font-medium text-blue-700">
                                <TrendingUp className="h-4 w-4" />
                                Open Orders
                            </div>
                            <div className="text-2xl font-bold text-blue-700">{formatCurrency(summaryCards.OpenOrdersAmount)}</div>
                            <p className="text-xs text-blue-600">
                                {formatPercentage(summaryCards.OpenOrdersPercentage)} • {formatNumber(summaryCards.OpenOrdersCount)} lines
                            </p>
                        </div>

                        {/* Critical Alert */}
                        <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3">
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <div className="flex items-center gap-2 text-sm font-medium text-red-700 cursor-help">
                                            <Clock className="h-4 w-4" />
                                            Critical Orders
                                        </div>
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-xs">
                                        <p className="font-semibold mb-1">Factory Definition</p>
                                        <p className="text-xs">Orders where Created Date + 90 days &lt; Today</p>
                                        <p className="text-xs mt-1 text-muted-foreground">Critical orders are defined as backorders that have been open for more than 90 days from their creation date, indicating significant fulfillment delays requiring immediate attention.</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                            <div className="text-2xl font-bold text-red-700">{formatNumber(summaryCards.OrdersOver90Days)}</div>
                            <p className="text-xs text-red-600">
                                Orders &gt; 90 days old • Avg: {Math.round(summaryCards.AvgDaysOld)} days
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
                {/* ============================================ */}
                {/* AGING BREAKDOWN BAR CHART */}
                {/* ============================================ */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Backorder Aging Distribution</CardTitle>
                        <CardDescription>Value distribution by age bucket</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <BarChart data={safeAgingBreakdown}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis 
                                    dataKey="AgeBucket" 
                                    angle={-45}
                                    textAnchor="end"
                                    height={100}
                                    fontSize={12}
                                />
                                <YAxis 
                                    tickFormatter={(value) => formatCurrency(value)}
                                    fontSize={12}
                                />
                                <RechartsTooltip 
                                    formatter={(value: number) => formatFullCurrency(value)}
                                    labelStyle={{ fontWeight: 'bold' }}
                                />
                                <Bar dataKey="TotalAmount" radius={[8, 8, 0, 0]}>
                                    {safeAgingBreakdown.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={getColorForAgeBucket(entry.ColorCode)} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                        <div className="mt-4 space-y-2">
                            {safeAgingBreakdown.map((bucket) => (
                                <div key={bucket.AgeBucket} className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2">
                                        <div 
                                            className="h-3 w-3 rounded-sm" 
                                            style={{ backgroundColor: getColorForAgeBucket(bucket.ColorCode) }}
                                        />
                                        <span>{bucket.AgeBucket}</span>
                                    </div>
                                    <div className="flex gap-4 text-muted-foreground">
                                        <span>{formatCurrency(bucket.TotalAmount)}</span>
                                        <span className="font-medium">{formatPercentage(bucket.Percentage)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* ============================================ */}
                {/* BACK ORDERS VS OPEN ORDERS PIE CHART */}
                {/* ============================================ */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Back Orders vs Open Orders</CardTitle>
                        <CardDescription>Distribution by order type</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={300}>
                            <PieChart>
                                <Pie
                                    data={safeBackOrdersVsOpen}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ OrderType, Percentage }) => `${OrderType}: ${formatPercentage(Percentage)}`}
                                    outerRadius={100}
                                    fill="#8884d8"
                                    dataKey="Amount"
                                >
                                    <Cell fill="#f97316" />
                                    <Cell fill="#3b82f6" />
                                </Pie>
                                <RechartsTooltip formatter={(value: number) => formatFullCurrency(value)} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="mt-4 space-y-2">
                            {safeBackOrdersVsOpen.map((item, index) => (
                                <div key={item.OrderType} className="flex items-center justify-between text-sm">
                                    <div className="flex items-center gap-2">
                                        <div 
                                            className="h-3 w-3 rounded-sm" 
                                            style={{ backgroundColor: index === 0 ? '#f97316' : '#3b82f6' }}
                                        />
                                        <span>{item.OrderType}</span>
                                    </div>
                                    <div className="flex gap-4 text-muted-foreground">
                                        <span>{formatCurrency(item.Amount)}</span>
                                        <span className="font-medium">{formatNumber(item.OrderCount)} lines</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* ============================================ */}
            {/* LIFECYCLE HEATMAP BY DIVISION */}
            {/* ============================================ */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Product Lifecycle Distribution by Division</CardTitle>
                    <CardDescription>Backorder value by lifecycle stage and business division</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Division</TableHead>
                                <TableHead className="text-right">SKUs</TableHead>
                                <TableHead className="text-right">Total Value</TableHead>
                                <TableHead className="text-right">Active Sales</TableHead>
                                <TableHead className="text-right">Pre-Production</TableHead>
                                <TableHead className="text-right">End of Life</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {safeLifecycleHeatmap.map((division) => (
                                <TableRow key={division.Division}>
                                    <TableCell className="font-medium">{division.Division}</TableCell>
                                    <TableCell className="text-right">{formatNumber(division.SKUCount)}</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(division.TotalAmount)}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex flex-col items-end">
                                            <span>{formatCurrency(division.ActiveSalesAmount)}</span>
                                            <span className="text-xs text-green-600">{formatPercentage(division.ActiveSalesPercentage)}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex flex-col items-end">
                                            <span>{formatCurrency(division.PreProductionAmount)}</span>
                                            <span className="text-xs text-blue-600">{formatPercentage(division.PreProductionPercentage)}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex flex-col items-end">
                                            <span>{formatCurrency(division.EndOfLifeAmount)}</span>
                                            <span className="text-xs text-orange-600">{formatPercentage(division.EndOfLifePercentage)}</span>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <div className="grid gap-6 md:grid-cols-2">
                {/* ============================================ */}
                {/* TOP 10 PRODUCTS */}
                {/* ============================================ */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Top 10 Products by Backorder Value</CardTitle>
                        <CardDescription>Highest backorder concentrations</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Product</TableHead>
                                    <TableHead className="text-right">Value</TableHead>
                                    <TableHead className="text-right">Lines</TableHead>
                                    <TableHead className="text-right">% Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {safeTopProducts.slice(0, 10).map((product, index) => (
                                    <TableRow key={product.ItemNumber}>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-medium text-sm">{product.ItemNumber}</span>
                                                <span className="text-xs text-muted-foreground">{product.ProductName}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right font-semibold">{formatCurrency(product.TotalBackorderAmount)}</TableCell>
                                        <TableCell className="text-right">{product.OrderCount}</TableCell>
                                        <TableCell className="text-right text-sm">{formatPercentage(product.PercentageOfTotal)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                {/* ============================================ */}
                {/* TOP 10 CUSTOMERS */}
                {/* ============================================ */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">Top 10 Customers by Backorder Value</CardTitle>
                        <CardDescription>Highest customer backorders</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Customer</TableHead>
                                    <TableHead className="text-right">Value</TableHead>
                                    <TableHead className="text-right">Lines</TableHead>
                                    <TableHead className="text-right">% Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {safeTopCustomers.slice(0, 10).map((customer) => (
                                    <TableRow key={customer.CustomerAccount}>
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-medium text-sm">{customer.CustomerName}</span>
                                                <span className="text-xs text-muted-foreground">{customer.Country}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right font-semibold">{formatCurrency(customer.TotalBackorderAmount)}</TableCell>
                                        <TableCell className="text-right">{customer.OrderCount}</TableCell>
                                        <TableCell className="text-right text-sm">{formatPercentage(customer.PercentageOfTotal)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>

            {/* ============================================ */}
            {/* REGIONAL BREAKDOWN */}
            {/* ============================================ */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                        <MapPin className="h-5 w-5" />
                        Regional Breakdown
                    </CardTitle>
                    <CardDescription>Backorder distribution by geographic region</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="grid gap-4 md:grid-cols-3">
                        {safeRegionalBreakdown.map((region) => (
                            <Card key={region.Region} className="border-2">
                                <CardHeader className="pb-3">
                                    <CardTitle className="text-base">{region.Region}</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Value</span>
                                        <span className="font-bold">{formatCurrency(region.TotalAmount)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">% of Total</span>
                                        <span className="font-semibold">{formatPercentage(region.Percentage)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Order Lines</span>
                                        <span>{formatNumber(region.OrderCount)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-sm text-muted-foreground">Avg Age</span>
                                        <span>{Math.round(region.AvgDaysOld)} days</span>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* ============================================ */}
            {/* CATEGORY BREAKDOWN */}
            {/* ============================================ */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-lg">Category Breakdown</CardTitle>
                    <CardDescription>Backorder distribution by material category</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Category</TableHead>
                                <TableHead className="text-right">Value</TableHead>
                                <TableHead className="text-right">Order Lines</TableHead>
                                <TableHead className="text-right">% of Total</TableHead>
                                <TableHead className="text-right">Avg Age (Days)</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {safeCategoryBreakdown.slice(0, 15).map((cat) => (
                                <TableRow key={cat.Category}>
                                    <TableCell className="font-medium">{cat.Category}</TableCell>
                                    <TableCell className="text-right font-semibold">{formatCurrency(cat.TotalAmount)}</TableCell>
                                    <TableCell className="text-right">{formatNumber(cat.OrderCount)}</TableCell>
                                    <TableCell className="text-right">{formatPercentage(cat.Percentage)}</TableCell>
                                    <TableCell className="text-right">{Math.round(cat.AvgDaysOld)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}
