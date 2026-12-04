'use client';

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
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import React from 'react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Search, RefreshCw, AlertCircle, CheckCircle, X } from 'lucide-react';
import { apiService, QAResponse, FlaggedSKU } from '@/lib/api';

interface QAPageProps {}

export default function QAPage({}: QAPageProps) {
    const [qaData, setQAData] = React.useState<QAResponse | null>(null);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [searchTerm, setSearchTerm] = React.useState('');
    const [tierFilter, setTierFilter] = React.useState('all');
    const [currentPage, setCurrentPage] = React.useState(1);
    const [pageSize, setPageSize] = React.useState(50);
    const [isSearching, setIsSearching] = React.useState(false);
    const [reviewDialogOpen, setReviewDialogOpen] = React.useState(false);
    const [selectedSKU, setSelectedSKU] = React.useState<FlaggedSKU | null>(null);
    const [reviewComments, setReviewComments] = React.useState('');
    const [reviewStatus, setReviewStatus] = React.useState<'approved' | 'rejected' | 'pending'>('pending');
    const [monthlyForecast, setMonthlyForecast] = React.useState<number[]>(Array(12).fill(0));
    const { toast } = useToast();

    const fetchQAData = React.useCallback(async (resetPage = false) => {
        try {
            setIsSearching(true);
            setError(null);
            
            const page = resetPage ? 1 : currentPage;
            if (resetPage) {
                setCurrentPage(1);
            }
            
            console.log(`Fetching QA data - Page: ${page}, Size: ${pageSize}, Search: ${searchTerm}, Tier: ${tierFilter}`);
            
            const response = await apiService.getQAData({
                page: page,
                limit: pageSize,
                search: searchTerm || undefined,
                tier: tierFilter !== "all" ? tierFilter : undefined,
            });
            
            console.log('QA API Response:', response);
            setQAData(response);
            console.log(`QA Data loaded: ${response.total_flagged || 0} items need review`);
            
        } catch (error) {
            console.error('Error fetching QA data:', error);
            setError(`Failed to load QA data: ${error instanceof Error ? error.message : 'Unknown error'}`);
            toast({
                title: "Error",
                description: "Failed to load QA data. Please check your connection.",
                variant: "destructive",
            });
        } finally {
            setIsSearching(false);
            setLoading(false);
        }
    }, [currentPage, pageSize, searchTerm, tierFilter, toast]);

    const handleReview = (sku: FlaggedSKU) => {
        setSelectedSKU(sku);
        setReviewComments('');
        setReviewStatus('pending');
        
        // Initialize monthly forecast with equal distribution
        const monthlyValue = sku.forecastedValue ? Math.round(sku.forecastedValue / 12) : 0;
        setMonthlyForecast(Array(12).fill(monthlyValue));
        
        setReviewDialogOpen(true);
    };

    const handleSaveReview = async () => {
        if (!selectedSKU) return;

        try {
            await apiService.saveReview({
                sku: selectedSKU.sku,
                status: reviewStatus,
                comment: reviewComments,
                reviewer_name: 'current-user', // Would come from auth context
                manual_forecasts: monthlyForecast, // Include 12-month rolling forecast
            });

            toast({
                title: "Review Saved",
                description: `Review for ${selectedSKU.sku} has been saved successfully with forecast adjustments.`,
            });

            setReviewDialogOpen(false);
            fetchQAData(); // Refresh the data
        } catch (error) {
            console.error('Error saving review:', error);
            toast({
                title: "Error",
                description: "Failed to save review. Please try again.",
                variant: "destructive",
            });
        }
    };

    const handleRefresh = () => {
        setLoading(true);
        fetchQAData();
    };

    // Initial load
    React.useEffect(() => {
        setLoading(true);
        fetchQAData();
    }, [fetchQAData]);

    // Handle search/filter changes with debouncing
    React.useEffect(() => {
        const timer = setTimeout(() => {
            if (!loading) {
                fetchQAData(true); // Reset to page 1 when search/filter changes
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [searchTerm, tierFilter]);

    const getTierBadgeProps = (tier: string) => {
        switch (tier) {
            case 'Flagship':
                return { className: 'bg-red-100 text-red-800 border-red-200' };
            case 'Core':
                return { className: 'bg-blue-100 text-blue-800 border-blue-200' };
            case 'LongTail':
                return { className: 'bg-gray-100 text-gray-800 border-gray-200' };
            default:
                return { className: 'bg-gray-100 text-gray-600 border-gray-200' };
        }
    };

    const getQualityGradeBadge = (grade: string) => {
        switch (grade) {
            case 'EXCELLENT':
                return { className: 'bg-green-100 text-green-800 border-green-200' };
            case 'GOOD':
                return { className: 'bg-blue-100 text-blue-800 border-blue-200' };
            case 'ACCEPTABLE':
                return { className: 'bg-yellow-100 text-yellow-800 border-yellow-200' };
            case 'NEEDS_REVIEW':
                return { className: 'bg-red-100 text-red-800 border-red-200' };
            default:
                return { className: 'bg-gray-100 text-gray-600 border-gray-200' };
        }
    };

    if (loading) {
        return (
            <div className="container mx-auto py-6">
                <Card>
                    <CardContent className="flex flex-col items-center justify-center h-64">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                        <p className="mt-4 text-gray-600">Loading QA data...</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mx-auto py-6">
                <Card>
                    <CardContent className="flex flex-col items-center justify-center h-64">
                        <p className="text-red-600 mb-4">{error}</p>
                        <Button 
                            onClick={() => window.location.reload()} 
                            variant="outline"
                        >
                            Retry
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!qaData) {
        return (
            <div className="container mx-auto py-6">
                <Card>
                    <CardContent className="flex flex-col items-center justify-center h-64">
                        <p className="text-gray-600">No QA data available.</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-6 space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">QA Review Dashboard</h1>
                    <p className="text-muted-foreground mt-1">
                        Review and approve forecast quality for flagged SKUs
                    </p>
                </div>
                <Button onClick={handleRefresh} variant="outline" disabled={loading}>
                    <RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            {/* QA Metrics Summary */}
            {qaData?.qa_metrics && (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Total SKUs</CardTitle>
                            <AlertCircle className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{qaData.qa_metrics.total_skus?.toLocaleString() || 0}</div>
                            <p className="text-xs text-muted-foreground">Forecasts generated</p>
                        </CardContent>
                    </Card>
                    
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Needs Review</CardTitle>
                            <X className="h-4 w-4 text-red-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-red-600">{qaData.qa_metrics.qa_flagged?.toLocaleString() || 0}</div>
                            <p className="text-xs text-muted-foreground">
                                {(qaData.qa_metrics.qa_flag_rate || 0).toFixed(1)}% flagged
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">Quality Pass Rate</CardTitle>
                            <CheckCircle className="h-4 w-4 text-green-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-600">
                                {(qaData.qa_metrics.quality_pass_rate || 0).toFixed(1)}%
                            </div>
                            <p className="text-xs text-muted-foreground">
                                {(qaData.qa_metrics.excellent_forecasts + qaData.qa_metrics.good_forecasts)?.toLocaleString() || 0} SKUs
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">MASE Quality</CardTitle>
                            <CheckCircle className="h-4 w-4 text-blue-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-sm font-bold space-y-1">
                                <div className="flex justify-between">
                                    <span className="text-green-600">Excellent:</span>
                                    <span>{qaData.qa_metrics.excellent_forecasts?.toLocaleString() || 0}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-blue-600">Good:</span>
                                    <span>{qaData.qa_metrics.good_forecasts?.toLocaleString() || 0}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Search and Filter Controls */}
            <Card>
                <CardHeader>
                    <div className="flex flex-col space-y-4 md:flex-row md:items-center md:justify-between md:space-y-0">
                        <div className="flex flex-col space-y-2 md:flex-row md:items-center md:space-y-0 md:space-x-4">
                            <div className="relative w-full md:w-80">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search by SKU or Material Name..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    disabled={isSearching}
                                    className="pl-8"
                                />
                            </div>
                            <Select value={tierFilter} onValueChange={setTierFilter}>
                                <SelectTrigger className="w-full md:w-40">
                                    <SelectValue placeholder="Filter by tier" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Tiers</SelectItem>
                                    <SelectItem value="Flagship">Flagship</SelectItem>
                                    <SelectItem value="Core">Core</SelectItem>
                                    <SelectItem value="LongTail">Long Tail</SelectItem>
                                </SelectContent>
                            </Select>
                            <Select value={pageSize.toString()} onValueChange={(value) => {
                                setPageSize(parseInt(value));
                                setCurrentPage(1);
                            }}>
                                <SelectTrigger className="w-full md:w-32">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="20">20 per page</SelectItem>
                                    <SelectItem value="50">50 per page</SelectItem>
                                    <SelectItem value="100">100 per page</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="text-sm text-muted-foreground">
                            {isSearching ? (
                                <span className="flex items-center gap-2">
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                                    Searching...
                                </span>
                            ) : (
                                <span>
                                    Showing {((qaData.current_page - 1) * qaData.page_size) + 1}-{Math.min(qaData.current_page * qaData.page_size, qaData.total_flagged)} of {qaData.total_flagged?.toLocaleString() || '0'} items
                                </span>
                            )}
                        </div>
                    </div>
                </CardHeader>
            </Card>

            {/* Main Review Table */}
            <Card>
                <CardHeader>
                    <CardTitle>Items Requiring QA Review</CardTitle>
                    <CardDescription>
                        SKUs flagged for quality issues - High MAPE (&gt;30%), Low Confidence, or Flat Forecasts
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[120px]">Model Code</TableHead>
                                    <TableHead className="min-w-[200px]">Material Name</TableHead>
                                    <TableHead className="w-[80px] text-center">Tier</TableHead>
                                    <TableHead className="w-[140px]">Method</TableHead>
                                    <TableHead className="w-[100px] text-right">Historical</TableHead>
                                    <TableHead className="w-[100px] text-right">Forecast</TableHead>
                                    <TableHead className="w-[80px] text-right">Growth %</TableHead>
                                    <TableHead className="w-[70px] text-right">MASE</TableHead>
                                    <TableHead className="w-[70px] text-right">MAPE</TableHead>
                                    <TableHead className="w-[90px] text-center">Quality</TableHead>
                                    <TableHead className="w-[80px] text-center">Flat?</TableHead>
                                    <TableHead className="w-[100px] text-center">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {qaData.flagged_skus && qaData.flagged_skus.length > 0 ? (
                                    qaData.flagged_skus.map((sku, index) => {
                                        const growth = (sku.historicalSales ?? 0) > 0 
                                            ? (((sku.forecastedValue ?? 0) - (sku.historicalSales ?? 0)) / (sku.historicalSales ?? 0)) * 100 
                                            : 0;
                                        
                                        return (
                                            <TableRow key={sku.sku} className={index % 2 === 0 ? "bg-background" : "bg-muted/50"}>
                                                <TableCell className="font-medium font-mono text-xs">{sku.sku}</TableCell>
                                                <TableCell className="max-w-[200px] truncate text-xs" title={sku.materialName || 'N/A'}>
                                                    {sku.materialName || 'N/A'}
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Badge 
                                                        variant="outline"
                                                        {...getTierBadgeProps(sku.tier)}
                                                        className="text-[10px] px-1 py-0"
                                                    >
                                                        {sku.tier}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-xs">{sku.method || 'N/A'}</TableCell>
                                                <TableCell className="text-right font-mono text-xs">
                                                    {sku.historicalSales?.toLocaleString() || 'N/A'}
                                                </TableCell>
                                                <TableCell className="text-right font-mono text-xs font-semibold text-blue-600">
                                                    {sku.forecastedValue?.toLocaleString() || 'N/A'}
                                                </TableCell>
                                                <TableCell className="text-right font-mono text-xs">
                                                    <span className={growth >= 0 ? "text-green-600" : "text-red-600"}>
                                                        {growth >= 0 ? "+" : ""}{growth.toFixed(1)}%
                                                    </span>
                                                </TableCell>
                                                <TableCell className="text-right font-mono text-xs">
                                                    {sku.mase != null ? sku.mase.toFixed(2) : '-'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Badge 
                                                        variant="outline" 
                                                        className={
                                                            sku.mape > 50 ? 'bg-red-100 text-red-800 border-red-200 text-[10px] px-1 py-0' : 
                                                            sku.mape > 30 ? 'bg-orange-100 text-orange-800 border-orange-200 text-[10px] px-1 py-0' : 
                                                            'bg-green-100 text-green-800 border-green-200 text-[10px] px-1 py-0'
                                                        }
                                                    >
                                                        {sku.mape?.toFixed(1) || 'N/A'}%
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Badge 
                                                        variant="outline"
                                                        {...getQualityGradeBadge(sku.qualityGrade || 'NEEDS_REVIEW')}
                                                        className="text-[10px] px-1 py-0"
                                                    >
                                                        {sku.qualityGrade || 'REVIEW'}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    {sku.flatForecast ? (
                                                        <Badge variant="outline" className="bg-orange-100 text-orange-800 border-orange-200 text-[10px] px-1 py-0">
                                                            Yes
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200 text-[10px] px-1 py-0">
                                                            No
                                                        </Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-center">
                                                    <Button 
                                                        variant="outline" 
                                                        size="sm"
                                                        className="h-7 text-xs"
                                                        onClick={() => handleReview(sku)}
                                                    >
                                                        Review
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={12} className="h-24 text-center">
                                            <div className="flex flex-col items-center justify-center text-muted-foreground">
                                                <CheckCircle className="h-8 w-8 mb-2 text-green-600" />
                                                <p className="font-medium">No items need review!</p>
                                                <p className="text-sm">All forecasts meet quality standards</p>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                    
                    {/* Pagination Controls */}
                    {qaData.total_flagged > qaData.page_size && (
                        <div className="flex items-center justify-between mt-4 pt-4 border-t">
                            <div className="text-sm text-muted-foreground">
                                Page {qaData.current_page} of {Math.ceil(qaData.total_flagged / qaData.page_size)}
                            </div>
                            <div className="flex items-center space-x-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setCurrentPage(1);
                                    }}
                                    disabled={qaData.current_page <= 1 || isSearching}
                                >
                                    <ChevronsLeft className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setCurrentPage(prev => Math.max(1, prev - 1));
                                    }}
                                    disabled={qaData.current_page <= 1 || isSearching}
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </Button>
                                <span className="text-sm font-medium px-2">
                                    {qaData.current_page}
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setCurrentPage(prev => prev + 1);
                                    }}
                                    disabled={qaData.current_page >= Math.ceil(qaData.total_flagged / qaData.page_size) || isSearching}
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                        setCurrentPage(Math.ceil(qaData.total_flagged / qaData.page_size));
                                    }}
                                    disabled={qaData.current_page >= Math.ceil(qaData.total_flagged / qaData.page_size) || isSearching}
                                >
                                    <ChevronsRight className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Review Dialog */}
            <Dialog open={reviewDialogOpen} onOpenChange={setReviewDialogOpen}>
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>Review SKU: {selectedSKU?.sku}</DialogTitle>
                        <DialogDescription>
                            Provide your review and comments for this forecast.
                        </DialogDescription>
                    </DialogHeader>
                    
                    {selectedSKU && (
                        <div className="grid gap-4 py-4">
                            {/* SKU Details Summary */}
                            <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                                <div>
                                    <Label className="text-xs text-muted-foreground">Tier</Label>
                                    <div className="font-medium">{selectedSKU.tier}</div>
                                </div>
                                <div>
                                    <Label className="text-xs text-muted-foreground">Method</Label>
                                    <div className="font-medium">{selectedSKU.method}</div>
                                </div>
                                <div>
                                    <Label className="text-xs text-muted-foreground">MAPE</Label>
                                    <div className="font-medium text-red-600">{selectedSKU.mape?.toFixed(1)}%</div>
                                </div>
                                <div>
                                    <Label className="text-xs text-muted-foreground">MASE</Label>
                                    <div className="font-medium">{selectedSKU.mase?.toFixed(2) || 'N/A'}</div>
                                </div>
                                <div>
                                    <Label className="text-xs text-muted-foreground">Historical Sales</Label>
                                    <div className="font-medium">{selectedSKU.historicalSales?.toLocaleString()}</div>
                                </div>
                                <div>
                                    <Label className="text-xs text-muted-foreground">Forecast</Label>
                                    <div className="font-medium text-blue-600">{selectedSKU.forecastedValue?.toLocaleString()}</div>
                                </div>
                            </div>

                            {/* Review Status */}
                            <div className="grid gap-2">
                                <Label htmlFor="status">Review Decision</Label>
                                <Select value={reviewStatus} onValueChange={(value: any) => setReviewStatus(value)}>
                                    <SelectTrigger id="status">
                                        <SelectValue placeholder="Select review decision" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="approved">
                                            <div className="flex items-center">
                                                <CheckCircle className="mr-2 h-4 w-4 text-green-600" />
                                                Approve - Forecast is acceptable
                                            </div>
                                        </SelectItem>
                                        <SelectItem value="rejected">
                                            <div className="flex items-center">
                                                <X className="mr-2 h-4 w-4 text-red-600" />
                                                Reject - Needs re-forecasting
                                            </div>
                                        </SelectItem>
                                        <SelectItem value="pending">
                                            <div className="flex items-center">
                                                <AlertCircle className="mr-2 h-4 w-4 text-yellow-600" />
                                                Pending - Needs more review
                                            </div>
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Comments */}
                            <div className="grid gap-2">
                                <Label htmlFor="comments">Comments</Label>
                                <Textarea
                                    id="comments"
                                    placeholder="Enter your review comments here..."
                                    value={reviewComments}
                                    onChange={(e) => setReviewComments(e.target.value)}
                                    rows={4}
                                />
                            </div>

                            {/* 12-Month Rolling Forecast */}
                            <div className="grid gap-2">
                                <div className="flex items-center justify-between">
                                    <Label>12-Month Rolling Forecast Adjustment</Label>
                                    <span className="text-xs text-muted-foreground">
                                        Total: {monthlyForecast.reduce((a, b) => a + b, 0).toLocaleString()}
                                    </span>
                                </div>
                                <div className="grid grid-cols-4 gap-2 p-4 bg-muted rounded-lg max-h-64 overflow-y-auto">
                                    {monthlyForecast.map((value, index) => {
                                        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                        const currentMonth = new Date().getMonth();
                                        const monthIndex = (currentMonth + index) % 12;
                                        
                                        return (
                                            <div key={index} className="flex flex-col gap-1">
                                                <Label htmlFor={`month-${index}`} className="text-xs text-muted-foreground">
                                                    {monthNames[monthIndex]}
                                                </Label>
                                                <Input
                                                    id={`month-${index}`}
                                                    type="number"
                                                    min="0"
                                                    value={value}
                                                    onChange={(e) => {
                                                        const newForecast = [...monthlyForecast];
                                                        newForecast[index] = parseInt(e.target.value) || 0;
                                                        setMonthlyForecast(newForecast);
                                                    }}
                                                    className="h-8 text-xs"
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Adjust the monthly forecast values as needed. Original forecast: {selectedSKU?.forecastedValue?.toLocaleString()}
                                </p>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setReviewDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleSaveReview}>
                            Save Review & Forecast
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}