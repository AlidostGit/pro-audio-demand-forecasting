
'use client';

import * as React from 'react';
import {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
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
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Download, RefreshCw, AlertCircle, Music, Radio, Volume2 } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Button } from '@/components/ui/button';
import { TrendingUp as BarChartIcon } from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Legend, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { addMonths, format } from 'date-fns';
import { apiService, ForecastResultsResponse, ForecastResult } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

const chartConfig = {
    forecast: { 
        label: "Forecast", 
        color: "#3b82f6", // Blue
        strokeWidth: 3
    },
    historical: { 
        label: "Historical Sales", 
        color: "#10b981", // Green
        strokeWidth: 2
    },
    sales: { 
        label: "Historical Sales", 
        color: "#10b981", // Green - same as historical
        strokeWidth: 2
    },
}

const INITIAL_ITEMS = 10;

// Helper function to process and limit historical data for better chart display
function processHistoricalData(data: Array<{month: string; sales: number}>, maxMonths: number = 24) {
    if (!data || data.length === 0) return [];
    
    // Sort by year and month (most recent first)
    const sortedData = [...data].sort((a, b) => {
        const [monthA, yearA] = a.month.split(' ');
        const [monthB, yearB] = b.month.split(' ');
        const dateA = new Date(parseInt(yearA), getMonthNumber(monthA));
        const dateB = new Date(parseInt(yearB), getMonthNumber(monthB));
        return dateB.getTime() - dateA.getTime();
    });
    
    // Limit to maxMonths to prevent chart overcrowding
    const limitedData = sortedData.slice(0, maxMonths);
    
    // Reverse to show chronologically (oldest to newest)
    return limitedData.reverse();
}

// Helper function to get month number
function getMonthNumber(monthName: string): number {
    const months = {
        'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'May': 4, 'Jun': 5,
        'Jul': 6, 'Aug': 7, 'Sep': 8, 'Oct': 9, 'Nov': 10, 'Dec': 11
    };
    return months[monthName as keyof typeof months] || 0;
}

// Helper function to aggregate data by year for summary
function aggregateByYear(data: Array<{month: string; sales: number}>) {
    const yearTotals: Record<string, number> = {};
    
    data.forEach(item => {
        const [, year] = item.month.split(' ');
        if (year) {
            yearTotals[year] = (yearTotals[year] || 0) + item.sales;
        }
    });
    
    return Object.entries(yearTotals)
        .sort(([a], [b]) => parseInt(b) - parseInt(a))
        .map(([year, total]) => ({ year, total }));
}

// Helper function to filter historical data for recent year only (e.g., 2024 data when we're in 2025)
// Helper function to get the last 24 months of historical data
function getLast24MonthsHistoricalData(data: Array<{month: string; sales: number}>) {
    if (!data || data.length === 0) return [];
    
    // Sort by date (most recent first)
    const sortedData = [...data].sort((a, b) => {
        const [monthA, yearA] = a.month.split(' ');
        const [monthB, yearB] = b.month.split(' ');
        const dateA = new Date(parseInt(yearA), getMonthNumber(monthA));
        const dateB = new Date(parseInt(yearB), getMonthNumber(monthB));
        return dateB.getTime() - dateA.getTime();
    });
    
    // Take the last 24 months (or all available if less than 24)
    const last24Months = sortedData.slice(0, 24);
    
    // Reverse to show chronologically (oldest to newest)
    const chronologicalData = last24Months.reverse();
    
    // Format the month display as MMM 'YY
    return chronologicalData.map(item => ({
        ...item,
        monthDisplay: (() => {
            const [monthName, year] = item.month.split(' ');
            if (year && year.length === 4) {
                return `${monthName} '${year.slice(-2)}`;
            }
            return item.month;
        })()
    }));
}

// Helper function to get current year
function getCurrentYear(): number {
    return new Date().getFullYear();
}

// Chart component for forecast vs historical data
function ChartComponent({ 
    result, 
    historicalData, 
    isLoadingHistorical, 
    onLoadHistorical 
}: {
    result: ForecastResult;
    historicalData: Array<{month: string; sales: number}>;
    isLoadingHistorical: boolean;
    onLoadHistorical: () => void;
}) {
    const [showHistorical, setShowHistorical] = React.useState(false);

    const handleLoadHistorical = async () => {
        setShowHistorical(true);
        if (historicalData.length === 0 && !isLoadingHistorical) {
            await onLoadHistorical();
        }
    };

    return (
        <div className="space-y-4">
            {/* Forecast Chart */}
            <div className="space-y-2">
                <h5 className="text-sm font-medium">Forecast Data</h5>
                <div className="min-h-[300px] h-[300px] w-full overflow-visible">
                    <ChartContainer config={chartConfig} className="h-full w-full">
                        <LineChart
                            accessibilityLayer
                            data={result.monthly}
                            margin={{ top: 20, right: 20, bottom: 70, left: 50 }}
                            style={result.flatForecast ? { opacity: 0.6, filter: 'grayscale(0.5)' } : {}}
                        >
                            <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
                            <XAxis
                                dataKey="month"
                                tickLine={false}
                                tickMargin={10}
                                axisLine={false}
                                interval={0}
                                tick={{ fontSize: 10 } as any}
                                angle={-35}
                                height={80}
                                tickFormatter={(value) => {
                                    if (typeof value === 'string') {
                                        if (value.includes(' ')) {
                                            const [month, year] = value.split(' ');
                                            if (year && year.length === 4) {
                                                return `${month} '${year.slice(-2)}`;
                                            }
                                        }
                                    }
                                    return value;
                                }}
                            />
                            <YAxis 
                                tickFormatter={(value) => {
                                    if (value === 0) return '0';
                                    if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
                                    return value.toString();
                                }}
                            />
                            <Tooltip 
                                content={<ChartTooltipContent 
                                    labelKey="month"
                                    indicator="dot" 
                                />} 
                            />
                            <Legend />
                            <Line
                                type="monotone"
                                dataKey="forecast"
                                stroke={chartConfig.forecast.color}
                                strokeWidth={chartConfig.forecast.strokeWidth}
                                dot={{ fill: chartConfig.forecast.color, strokeWidth: 2, r: 5 }}
                                activeDot={{ r: 7, stroke: chartConfig.forecast.color, strokeWidth: 2 }}
                                name="Forecast"
                            />
                        </LineChart>
                    </ChartContainer>
                </div>
            </div>

            {/* Historical Data Section */}
            <div className="space-y-2">
                <div className="flex items-center justify-between">
                    <h5 className="text-sm font-medium">Historical Sales Data</h5>
                    {!showHistorical && (
                        <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={handleLoadHistorical}
                            disabled={isLoadingHistorical}
                        >
                            {isLoadingHistorical ? 'Loading...' : 'Load Historical Data'}
                        </Button>
                    )}
                </div>

                {showHistorical && (
                    <>
                        {isLoadingHistorical && (
                            <div className="text-sm text-muted-foreground text-center py-4">
                                Loading historical sales data...
                            </div>
                        )}

                        {!isLoadingHistorical && historicalData.length > 0 && (
                            <>
                                <div className="min-h-[300px] h-[300px] w-full overflow-visible">
                                    <ChartContainer config={chartConfig} className="h-full w-full">
                                        <LineChart
                                            accessibilityLayer
                                            data={historicalData}
                                            margin={{ top: 20, right: 20, bottom: 70, left: 50 }}
                                        >
                                            <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
                                            <XAxis
                                                dataKey="month"
                                                tickLine={false}
                                                tickMargin={10}
                                                axisLine={false}
                                                interval={0}
                                                tick={{ fontSize: 10 } as any}
                                                angle={-35}
                                                height={80}
                                                tickFormatter={(value) => {
                                                    if (typeof value === 'string') {
                                                        if (value.includes(' ')) {
                                                            const [month, year] = value.split(' ');
                                                            if (year && year.length === 4) {
                                                                return `${month} '${year.slice(-2)}`;
                                                            }
                                                        }
                                                    }
                                                    return value;
                                                }}
                                            />
                                            <YAxis 
                                                tickFormatter={(value) => {
                                                    if (value === 0) return '0';
                                                    if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
                                                    return value.toString();
                                                }}
                                            />
                                            <Tooltip 
                                                content={<ChartTooltipContent 
                                                    labelKey="month"
                                                    indicator="dot" 
                                                />} 
                                            />
                                            <Legend />
                                            <Line
                                                type="monotone"
                                                dataKey="sales"
                                                stroke={chartConfig.historical.color}
                                                strokeWidth={chartConfig.historical.strokeWidth}
                                                dot={{ fill: chartConfig.historical.color, strokeWidth: 2, r: 4 }}
                                                activeDot={{ r: 6, stroke: chartConfig.historical.color, strokeWidth: 2 }}
                                                name="Historical Sales"
                                            />
                                        </LineChart>
                                    </ChartContainer>
                                </div>

                                <div className="space-y-2">
                                    <h6 className="text-sm font-medium">Historical Sales Summary</h6>
                                    <div className="text-sm text-muted-foreground">
                                        Total Historical Sales: {historicalData.reduce((sum, m) => sum + m.sales, 0).toLocaleString()} units
                                        <br />
                                        Average Monthly Sales: {Math.round(historicalData.reduce((sum, m) => sum + m.sales, 0) / historicalData.length || 0).toLocaleString()} units
                                        <br />
                                        Historical Period: {historicalData.length} months
                                    </div>
                                </div>
                            </>
                        )}

                        {!isLoadingHistorical && historicalData.length === 0 && (
                            <div className="text-sm text-muted-foreground text-center py-4">
                                No historical sales data available for this SKU.
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

export default function ResultsPage() {
    const [mounted, setMounted] = React.useState(false);
    const [visibleCount, setVisibleCount] = React.useState(INITIAL_ITEMS);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [forecastData, setForecastData] = React.useState<ForecastResultsResponse | null>(null);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [currentPage, setCurrentPage] = React.useState(1);
    const [tierFilter, setTierFilter] = React.useState<string>("all");
    const [methodFilter, setMethodFilter] = React.useState<string>("all");
    const [availableMethods, setAvailableMethods] = React.useState<string[]>([]);
    const [historicalDataCache, setHistoricalDataCache] = React.useState<Record<string, Array<{month: string; sales: number}>>>({});
    const [loadingHistorical, setLoadingHistorical] = React.useState<Record<string, boolean>>({});
    const { toast } = useToast();

    React.useEffect(() => {
        setMounted(true);
    }, []);

    React.useEffect(() => {
        if (mounted) {
            fetchForecastResults();
            fetchAvailableMethods();
        }
    }, [currentPage, searchTerm, tierFilter, methodFilter, mounted]);

    const fetchAvailableMethods = async () => {
        try {
            const methods = await apiService.getForecastMethods();
            setAvailableMethods(methods);
        } catch (error) {
            console.error('Failed to load forecast methods:', error);
        }
    };

    const fetchForecastResults = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await apiService.getForecastResults({
                page: currentPage,
                limit: 50,
                search: searchTerm,
                tier: tierFilter !== "all" ? tierFilter : undefined,
                method: methodFilter !== "all" ? methodFilter : undefined,
                include_historical: false, // Don't fetch historical data by default to avoid slow loading
            });
            setForecastData(data);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to fetch forecast results';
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

    const handleSliderChange = (value: number[]) => {
        setVisibleCount(value[0]);
    };

    const handleSearch = (value: string) => {
        setSearchTerm(value);
        setCurrentPage(1); // Reset to first page when searching
    };

    const handleRefresh = () => {
        fetchForecastResults();
    };

    const fetchHistoricalData = async (modelCode: string) => {
        // Check if we already have the data cached
        if (historicalDataCache[modelCode]) {
            return historicalDataCache[modelCode];
        }

        // Check if we're already loading this SKU
        if (loadingHistorical[modelCode]) {
            return [];
        }

        try {
            setLoadingHistorical(prev => ({ ...prev, [modelCode]: true }));
            
            const response = await apiService.getSkuHistoricalData(modelCode);
            const historicalData = response.historicalData;
            
            // Cache the result
            setHistoricalDataCache(prev => ({ ...prev, [modelCode]: historicalData }));
            
            return historicalData;
        } catch (error) {
            console.error(`Failed to fetch historical data for ${modelCode}:`, error);
            toast({
                title: "Warning",
                description: `Could not load historical data for ${modelCode}`,
                variant: "default",
            });
            return [];
        } finally {
            setLoadingHistorical(prev => ({ ...prev, [modelCode]: false }));
        }
    };

    const getTierBadgeProps = (tier: string) => {
        switch (tier) {
            case 'Flagship':
                return {
                    className: "bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-200 dark:bg-amber-900/20 dark:text-amber-400 dark:border-amber-800"
                };
            case 'Core':
                return {
                    className: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800"
                };
            case 'LongTail':
                return {
                    className: "bg-purple-100 text-purple-800 border-purple-200 hover:bg-purple-200 dark:bg-purple-900/20 dark:text-purple-400 dark:border-purple-800"
                };
            default:
                return {
                    className: "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800"
                };
        }
    };

    const handleDownload = async () => {
        try {
            toast({
                title: "Preparing Download",
                description: "Fetching complete forecast dataset...",
            });

            // Fetch complete forecast data from backend
            const fullData = await apiService.exportFullForecast();
            
            if (!fullData.results.length) {
                toast({
                    title: "No data",
                    description: "No forecast results available for download",
                    variant: "destructive",
                });
                return;
            }

            // Define the exact column order for the CSV
            // User-specified column order with proper monthly columns
            const preferredOrder = [
                // 1. Execution Metadata
                'Forecast Run Date',
                'Forecast Execution ID',
                'Data Execution ID',
                'Forecast Status',
                'QA Flag',
                // 2. Model Information
                'Material Name',
                'Model Code',
                'Method',
                'Tier',
                // 3. Performance & Totals
                'Confidence',
                'Flat Forecast Detected',
                'Historical Months',
                'Recent Months Used',
                'Older Months Used',
                'Total Demand Forecast',
                'Total Volume',
                'WAPR Score',
                'Weighting Method',
                'MAPE',
                // 4. Monthly Forecast Columns (12 months in chronological order)
                'Forecast Sep_2025',
                'Forecast Oct_2025',
                'Forecast Nov_2025',
                'Forecast Dec_2025',
                'Forecast Jan_2026',
                'Forecast Feb_2026',
                'Forecast Mar_2026',
                'Forecast Apr_2026',
                'Forecast May_2026',
                'Forecast Jun_2026',
                'Forecast Jul_2026',
                'Forecast Aug_2026',
            ];
            // Only include columns that exist in the data
            const headers = preferredOrder.filter(h => h in fullData.results[0]);
            
            // Generate CSV content with proper escaping
            const csvRows = [headers.join(',')];
            
            fullData.results.forEach(row => {
                const values = headers.map(h => {
                    let v = (row as any)[h]; // Type assertion to fix TypeScript error
                    
                    // Handle different data types properly
                    if (v === null || v === undefined) {
                        return '';
                    }
                    
                    if (typeof v === 'string') {
                        // Escape quotes and wrap in quotes if contains comma, quote, or newline
                        const escaped = v.replace(/"/g, '""');
                        if (escaped.includes(',') || escaped.includes('"') || escaped.includes('\n') || escaped.includes('\r')) {
                            return `"${escaped}"`;
                        }
                        return escaped;
                    }
                    
                    if (typeof v === 'number') {
                        return v.toString();
                    }
                    
                    if (typeof v === 'boolean') {
                        return v ? 'Yes' : 'No';
                    }
                    
                    // For other types, convert to string
                    return String(v);
                });
                csvRows.push(values.join(','));
            });
            
            const csvContent = csvRows.join('\n');
            
            // Create and download the file
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            if (link.href) {
                URL.revokeObjectURL(link.href);
            }
            const url = URL.createObjectURL(blob);
            link.href = url;
            
            // Generate filename with timestamp
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
            link.setAttribute('download', `forecast_results_${timestamp}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            toast({
                title: "Download Complete",
                description: `Downloaded ${fullData.total_count} forecast results successfully`,
            });

        } catch (error) {
            console.error('Download error:', error);
            toast({
                title: "Download Failed",
                description: "Failed to download forecast results. Please try again.",
                variant: "destructive",
            });
        }
    };

    const paginatedResults = forecastData?.results.slice(0, visibleCount) || [];
    
    if (!mounted) {
        return null;
    }
    
    if (loading) {
        return (
            <div className="flex flex-col gap-8">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Forecast Results & Analysis
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Loading forecast results...
                    </p>
                </div>
                <div className="flex items-center justify-center h-64">
                    <div className="flex items-center gap-2">
                        <Radio className="h-6 w-6 animate-pulse text-muted-foreground" />
                        <Music className="h-8 w-8 animate-bounce text-muted-foreground" />
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col gap-8">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Forecast Results & Analysis
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        Search, filter, and analyze the forecast results from your engine.
                    </p>
                </div>
                
                <Card>
                    <CardContent className="flex flex-col items-center justify-center h-64">
                        <AlertCircle className="h-12 w-12 text-destructive mb-4" />
                        <h3 className="text-lg font-semibold mb-2">Failed to load forecast results</h3>
                        <p className="text-muted-foreground text-center mb-4">{error}</p>
                        <Button onClick={handleRefresh} variant="outline">
                            <Volume2 className="mr-2 h-4 w-4 animate-pulse" />
                            Retry
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!forecastData) {
        return (
            <div className="flex flex-col gap-8">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        Forecast Results & Analysis
                    </h1>
                    <p className="text-muted-foreground text-sm">
                        No forecast data available. Please run a forecast first.
                    </p>
                </div>
            </div>
        );
    }
    
    return (
        <div className="flex flex-col gap-8">
        <div>
            <h1 className="text-2xl font-semibold tracking-tight">
                Forecast Results & Analysis
            </h1>
            <p className="text-muted-foreground text-sm">
                Search, filter, and analyze the forecast results from your engine.
            </p>
        </div>

        <Card>
            <CardHeader>
                <CardTitle>Forecast Results Table</CardTitle>
                <div className="flex justify-between items-center gap-4">
                    <CardDescription>
                        A comprehensive list of all SKUs with their forecast data.
                    </CardDescription>
                    <div className="flex items-center gap-2 ml-auto">
                        <div className="relative flex-1 md:grow-0">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                type="search"
                                placeholder="Search Model Codes..."
                                className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[320px]"
                                value={searchTerm}
                                onChange={(e) => handleSearch(e.target.value)}
                            />
                        </div>
                        <Button variant="outline" onClick={handleRefresh}>
                            <Music className="mr-2 h-4 w-4 animate-pulse" />
                            Refresh
                        </Button>
                         <Button variant="outline" onClick={handleDownload}>
                            <Download className="mr-2 h-4 w-4" />
                            Download
                        </Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
            <Table>
                <TableHeader>
                <TableRow>
                    <TableHead className="w-[120px] px-2 py-2 text-xs">Model Code</TableHead>
                    <TableHead className="min-w-[180px] px-2 py-2 text-xs">Material Name</TableHead>
                    <TableHead className="w-[80px] px-2 py-2 text-center text-xs">Tier</TableHead>
                    <TableHead className="w-[140px] px-2 py-2 text-xs">Method</TableHead>
                    <TableHead className="w-[90px] px-2 py-2 text-right text-xs">
                        <div className="flex flex-col items-end">
                            <span>Historical</span>
                            <span className="text-[10px] text-muted-foreground font-normal">(All Time)</span>
                        </div>
                    </TableHead>
                    <TableHead className="w-[80px] px-2 py-2 text-right text-xs">
                        <div className="flex flex-col items-end">
                            <span>Last 12M</span>
                            <span className="text-[10px] text-muted-foreground font-normal">Volume</span>
                        </div>
                    </TableHead>
                    <TableHead className="w-[90px] px-2 py-2 text-right text-xs">
                        <div className="flex flex-col items-end">
                            <span>Forecast</span>
                            <span className="text-[10px] text-muted-foreground font-normal">12M</span>
                        </div>
                    </TableHead>
                    <TableHead className="w-[70px] px-2 py-2 text-right text-xs">
                        <div className="flex flex-col items-end">
                            <span>Growth</span>
                            <span className="text-[10px] text-muted-foreground font-normal">%</span>
                        </div>
                    </TableHead>
                    <TableHead className="w-[60px] px-2 py-2 text-right text-xs">MASE</TableHead>
                    <TableHead className="w-[100px] px-2 py-2 text-center text-xs">MASE Status</TableHead>
                    <TableHead className="w-[60px] px-2 py-2 text-right text-xs">MAPE</TableHead>
                    <TableHead className="w-[60px] px-2 py-2 text-right text-xs">WAPE</TableHead>
                    <TableHead className="w-[70px] px-2 py-2 text-right text-xs">Confidence</TableHead>
                    <TableHead className="w-[90px] px-2 py-2 text-center text-xs">Quality</TableHead>
                    <TableHead className="w-[60px] px-2 py-2 text-center text-xs">QA</TableHead>
                    <TableHead className="w-[55px] px-2 py-2 text-center text-xs">Flat?</TableHead>
                    <TableHead className="w-[110px] text-center px-2 py-2 text-xs">Actions</TableHead>
                </TableRow>
                </TableHeader>
                <TableBody>
                {paginatedResults.map((result, index) => {
                    // Calculate growth percentage
                    const growthPct = result.volume12M > 0 
                        ? ((result.totalDemandForecast - result.volume12M) / result.volume12M) * 100 
                        : 0;
                    
                    return (
                        <TableRow key={result.modelCode} className={index % 2 === 0 ? "bg-background" : "bg-muted/50"}>
                            <TableCell className="font-medium font-mono text-[11px] px-2 py-2">{result.modelCode}</TableCell>
                            <TableCell className="px-2 py-2 max-w-[180px] truncate text-xs" title={result.materialName}>{result.materialName}</TableCell>
                            <TableCell className="px-2 py-2 text-center">
                                <Badge 
                                    variant="outline"
                                    {...getTierBadgeProps(result.tier)}
                                    className="w-fit text-[10px] py-0 px-1"
                                >
                                    {result.tier}
                                </Badge>
                            </TableCell>
                            <TableCell className="px-2 py-2 text-xs">{result.method}</TableCell>
                            <TableCell className="font-mono px-2 py-2 text-right tabular-nums text-xs">{result.totalVolume.toLocaleString()}</TableCell>
                            <TableCell className="font-mono px-2 py-2 text-right tabular-nums text-xs">{result.volume12M.toLocaleString()}</TableCell>
                            <TableCell className="font-mono px-2 py-2 text-right tabular-nums text-xs">{result.totalDemandForecast.toLocaleString()}</TableCell>
                            <TableCell className="font-mono px-2 py-2 text-right tabular-nums text-xs">
                                <span className={growthPct >= 0 ? "text-green-600" : "text-red-600"}>
                                    {growthPct >= 0 ? "+" : ""}{growthPct.toFixed(1)}%
                                </span>
                            </TableCell>
                            <TableCell className="font-mono px-2 py-2 text-right tabular-nums text-xs">
                                {result.mase != null ? result.mase.toFixed(2) : '-'}
                            </TableCell>
                            <TableCell className="px-2 py-2 text-center">
                                {result.maseStatus ? (
                                    <Badge 
                                        variant="outline"
                                        className={
                                            result.maseStatus === 'EXCELLENT' ? 
                                                "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 text-[10px] py-0 px-1" :
                                            result.maseStatus === 'GOOD' ? 
                                                "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 text-[10px] py-0 px-1" :
                                            result.maseStatus === 'ACCEPTABLE' ? 
                                                "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 text-[10px] py-0 px-1" :
                                                "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 text-[10px] py-0 px-1"
                                        }
                                    >
                                        {result.maseStatus}
                                    </Badge>
                                ) : '-'}
                            </TableCell>
                            <TableCell className="font-mono px-2 py-2 text-right tabular-nums text-xs">
                                {result.mape != null ? `${result.mape.toFixed(1)}%` : '-'}
                            </TableCell>
                            <TableCell className="font-mono px-2 py-2 text-right tabular-nums text-xs">
                                {result.wapeScore != null ? `${result.wapeScore.toFixed(1)}%` : '-'}
                            </TableCell>
                            <TableCell className="font-mono px-2 py-2 text-right tabular-nums text-xs">{result.confidenceScore.toFixed(1)}%</TableCell>
                            <TableCell className="px-2 py-2 text-center">
                                {result.qualityGrade ? (
                                    <Badge 
                                        variant="outline"
                                        className={
                                            result.qualityGrade === 'EXCELLENT' ? 
                                                "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 text-[10px] py-0 px-1" :
                                            result.qualityGrade === 'GOOD' ? 
                                                "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 text-[10px] py-0 px-1" :
                                            result.qualityGrade === 'FAIR' ? 
                                                "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 text-[10px] py-0 px-1" :
                                                "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 text-[10px] py-0 px-1"
                                        }
                                    >
                                        {result.qualityGrade}
                                    </Badge>
                                ) : '-'}
                            </TableCell>
                            <TableCell className="px-2 py-2 text-center">
                                <Badge 
                                    variant="outline"
                                    className={!result.qaFlag ? 
                                        "bg-green-100 text-green-800 border-green-200 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800 text-[10px] py-0 px-1" : 
                                        "bg-red-100 text-red-800 border-red-200 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800 text-[10px] py-0 px-1"
                                    }
                                >
                                    {!result.qaFlag ? "Pass" : "Fail"}
                                </Badge>
                            </TableCell>
                            <TableCell className="px-2 py-2 text-center">
                                <Badge 
                                    variant="outline"
                                    className={result.flatForecast ? 
                                        "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800 text-[10px] py-0 px-1" : 
                                        "bg-green-100 text-green-800 border-green-200 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800 text-[10px] py-0 px-1"
                                    }
                                >
                                    {result.flatForecast ? "Yes" : "No"}
                                </Badge>
                            </TableCell>
                            
                            <TableCell className="text-center px-2 py-2">
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button variant="outline" size="sm" className="text-xs py-1 px-2 h-7">
                                            <BarChartIcon className="mr-1 h-3 w-3" />
                                            View Chart
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent 
                                        className="w-[900px]"
                                        collisionPadding={20}
                                        style={{
                                            maxHeight: 'var(--radix-popover-content-available-height)',
                                        }}
                                    >
                                        <div className="space-y-4">
                                            <div>
                                                <h4 className="font-medium leading-none">Forecast vs Historical Sales for {result.modelCode}</h4>
                                                <p className="text-sm text-muted-foreground">
                                                    Compare 12-month forecast with the last 24 months of historical sales data.
                                                </p>
                                                {result.flatForecast && (
                                                    <div className="flex items-center gap-2 mt-2">
                                                        <AlertCircle className="h-5 w-5 text-orange-500" />
                                                        <span className="text-sm text-orange-600 font-semibold">Flat forecast detected: All forecast values are identical for this SKU.</span>
                                                    </div>
                                                )}
                                            </div>
                                            
                                            {/* Two Charts: Forecast and Unified Historical */}
                                            <div className="grid grid-cols-1 gap-6 py-4">
                                                {/* Forecast Chart */}
                                                <div className="space-y-2">
                                                    <h4 className="font-medium text-center">Forecast ({getCurrentYear()}-{getCurrentYear() + 1})</h4>
                                                    <div className="min-h-[250px] h-[250px] w-full overflow-visible">
                                                        <ChartContainer config={chartConfig} className="w-full h-full">
                                                            <LineChart
                                                                accessibilityLayer
                                                                data={result.monthly}
                                                                margin={{ top: 20, right: 20, bottom: 70, left: 50 }}
                                                                style={result.flatForecast ? { opacity: 0.6, filter: 'grayscale(0.5)' } : {}}
                                                            >
                                                                <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
                                                                <XAxis
                                                                    dataKey="month"
                                                                    tickLine={false}
                                                                    tickMargin={10}
                                                                    axisLine={false}
                                                                    interval={0}
                                                                    tick={{ fontSize: 9 } as any}
                                                                    angle={-45}
                                                                    height={80}
                                                                    tickFormatter={(value) => {
                                                                        if (typeof value === 'string') {
                                                                            if (value.includes(' ')) {
                                                                                const [month, year] = value.split(' ');
                                                                                if (year && year.length === 4) {
                                                                                    return `${month} '${year.slice(-2)}`;
                                                                                }
                                                                            }
                                                                        }
                                                                        return value;
                                                                    }}
                                                                />
                                                                <YAxis 
                                                                    domain={['auto', 'auto']}
                                                                    allowDataOverflow={false}
                                                                    scale="linear"
                                                                    tickFormatter={(value) => {
                                                                        if (value === 0) return '0';
                                                                        if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
                                                                        return value.toString();
                                                                    }}
                                                                />
                                                                <Tooltip 
                                                                    content={<ChartTooltipContent 
                                                                        labelKey="month"
                                                                        indicator="dot" 
                                                                        formatter={(value: any, name: any) => [
                                                                            `${Math.round(value).toLocaleString()} units`,
                                                                            String(name)
                                                                        ]}
                                                                    />} 
                                                                />
                                                                <Legend />
                                                                <Area
                                                                    type="monotone"
                                                                    dataKey="forecast"
                                                                    fill={chartConfig.forecast.color}
                                                                    fillOpacity={0.2}
                                                                    stroke="transparent"
                                                                />
                                                                <Line
                                                                    type="monotone"
                                                                    dataKey="forecast"
                                                                    stroke={chartConfig.forecast.color}
                                                                    strokeWidth={chartConfig.forecast.strokeWidth}
                                                                    dot={{ fill: chartConfig.forecast.color, strokeWidth: 2, r: 4 }}
                                                                    activeDot={{ r: 6, stroke: chartConfig.forecast.color, strokeWidth: 2 }}
                                                                    name="Forecast"
                                                                />
                                                            </LineChart>
                                                        </ChartContainer>
                                                    </div>
                                                </div>

                                                {/* Unified Historical Chart (Last 24 Months) */}
                                                <div className="space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <h4 className="font-medium text-center flex-1">
                                                            Historical Sales (Last {historicalDataCache[result.modelCode] ? Math.min(24, historicalDataCache[result.modelCode].length) : 24} Months)
                                                        </h4>
                                                        {!historicalDataCache[result.modelCode] && (
                                                            <Button 
                                                                variant="outline" 
                                                                size="sm"
                                                                onClick={() => fetchHistoricalData(result.modelCode)}
                                                                disabled={loadingHistorical[result.modelCode]}
                                                            >
                                                                {loadingHistorical[result.modelCode] ? 'Loading...' : 'Load Historical Data'}
                                                            </Button>
                                                        )}
                                                    </div>
                                                    <div className="min-h-[250px] h-[250px] w-full overflow-visible">
                                                        {historicalDataCache[result.modelCode] ? (
                                                            (() => {
                                                                const historicalData = getLast24MonthsHistoricalData(historicalDataCache[result.modelCode]);
                                                                
                                                                if (historicalData.length === 0) {
                                                                    return (
                                                                        <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                                                                            No historical sales data available for this SKU.
                                                                        </div>
                                                                    );
                                                                }
                                                                
                                                                return (
                                                                    <ChartContainer config={chartConfig} className="w-full h-full">
                                                                        <LineChart
                                                                            accessibilityLayer
                                                                            data={historicalData}
                                                                            margin={{ top: 20, right: 20, bottom: 70, left: 50 }}
                                                                        >
                                                                            <CartesianGrid strokeDasharray="3 3" stroke="#e0e7ff" />
                                                                            <XAxis
                                                                                dataKey="monthDisplay"
                                                                                tickLine={false}
                                                                                tickMargin={10}
                                                                                axisLine={false}
                                                                                interval={0}
                                                                                tick={{ fontSize: 9 } as any}
                                                                                angle={-45}
                                                                                height={80}
                                                                            />
                                                                            <YAxis 
                                                                                domain={['auto', 'auto']}
                                                                                allowDataOverflow={false}
                                                                                scale="linear"
                                                                                tickFormatter={(value) => {
                                                                                    if (value === 0) return '0';
                                                                                    if (value >= 1000) return `${(value / 1000).toFixed(0)}K`;
                                                                                    return value.toString();
                                                                                }}
                                                                            />
                                                                            <Tooltip 
                                                                                labelFormatter={(label, payload) => {
                                                                                    // Show full month name in tooltip
                                                                                    if (payload && payload.length > 0) {
                                                                                        const data = payload[0].payload;
                                                                                        return data.month;
                                                                                    }
                                                                                    return label;
                                                                                }}
                                                                                formatter={(value: any, name: string) => [
                                                                                    `${Math.round(value).toLocaleString()} units`,
                                                                                    name
                                                                                ]}
                                                                            />
                                                                            <Legend />
                                                                            <Area
                                                                                type="monotone"
                                                                                dataKey="sales"
                                                                                fill={chartConfig.historical.color}
                                                                                fillOpacity={0.2}
                                                                                stroke="transparent"
                                                                            />
                                                                            <Line
                                                                                type="monotone"
                                                                                dataKey="sales"
                                                                                stroke={chartConfig.historical.color}
                                                                                strokeWidth={chartConfig.historical.strokeWidth}
                                                                                dot={{ fill: chartConfig.historical.color, strokeWidth: 2, r: 3 }}
                                                                                activeDot={{ r: 5, stroke: chartConfig.historical.color, strokeWidth: 2 }}
                                                                                name="Historical Sales"
                                                                            />
                                                                        </LineChart>
                                                                    </ChartContainer>
                                                                );
                                                            })()
                                                        ) : (
                                                            <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                                                                {loadingHistorical[result.modelCode] ? 'Loading historical data...' : 'Click "Load Historical Data" to view past 24 months of sales'}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Historical Data Summary */}
                                            {historicalDataCache[result.modelCode] && historicalDataCache[result.modelCode].length > 0 && (
                                                <div className="space-y-2">
                                                    <h5 className="text-sm font-medium">Historical Sales Summary</h5>
                                                    <div className="text-sm text-muted-foreground">
                                                        Total Historical Sales: {historicalDataCache[result.modelCode].reduce((sum, m) => sum + m.sales, 0).toLocaleString()} units
                                                        <br />
                                                        Average Monthly Sales: {Math.round(historicalDataCache[result.modelCode].reduce((sum, m) => sum + m.sales, 0) / historicalDataCache[result.modelCode].length).toLocaleString()} units
                                                        <br />
                                                        Historical Period: {historicalDataCache[result.modelCode].length} months
                                                        <br />
                                                        Displayed Period: Last {Math.min(24, historicalDataCache[result.modelCode].length)} months
                                                        
                                                        {/* Year-by-year breakdown for multi-year data */}
                                                        {aggregateByYear(historicalDataCache[result.modelCode]).length > 1 && (
                                                            <div className="mt-2 pt-2 border-t">
                                                                <strong>Sales by Year:</strong>
                                                                <br />
                                                                {aggregateByYear(historicalDataCache[result.modelCode]).map(({ year, total }) => (
                                                                    <span key={year} className="inline-block mr-4">
                                                                        {year}: {total.toLocaleString()} units
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </PopoverContent>
                                </Popover>
                            </TableCell>
                        </TableRow>
                    );
                })}
                </TableBody>
            </Table>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Results Controls</CardTitle>
                <CardDescription>
                    Adjust the number of results displayed and apply filters.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2">
                    <Label>Number of Results: {visibleCount}</Label>
                    <Slider
                        value={[visibleCount]}
                        onValueChange={handleSliderChange}
                        max={forecastData.results.length}
                        min={1}
                        step={1}
                        className="w-full"
                    />
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-4 pb-4">
                    <div className="space-y-2">
                        <Label>Tier Filter</Label>
                        <Select value={tierFilter} onValueChange={(value) => { setTierFilter(value); setCurrentPage(1); }}>
                            <SelectTrigger className="w-[140px]">
                                <SelectValue placeholder="All Tiers" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Tiers</SelectItem>
                                <SelectItem value="Flagship">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                                        Flagship
                                    </div>
                                </SelectItem>
                                <SelectItem value="Core">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                                        Core
                                    </div>
                                </SelectItem>
                                <SelectItem value="LongTail">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                                        LongTail
                                    </div>
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Method Filter</Label>
                        <Select value={methodFilter} onValueChange={(value) => { setMethodFilter(value); setCurrentPage(1); }}>
                            <SelectTrigger className="w-[200px]">
                                <SelectValue placeholder="All Methods" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Methods</SelectItem>
                                {availableMethods.map((method) => (
                                    <SelectItem key={method} value={method}>
                                        {method.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <Label>Pagination</Label>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                disabled={currentPage <= 1}
                            >
                                Previous
                            </Button>
                            <span className="text-sm">
                                Page {currentPage} of {forecastData.pagination.pages}
                            </span>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(Math.min(forecastData.pagination.pages, currentPage + 1))}
                                disabled={currentPage >= forecastData.pagination.pages}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
        </div>
    );
}
