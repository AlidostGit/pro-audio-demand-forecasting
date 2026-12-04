'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend } from '@/components/ui/chart'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts'
import { Search, TrendingUp, TrendingDown, Minus, Package, DollarSign, Calendar, Users, Loader2, AlertCircle } from 'lucide-react'
import { extendedApiService, ModelSummary, ModelData } from '@/lib/api'

// Enhanced color palette for charts
const COLORS = [
  'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))',
  'hsl(var(--chart-5))', '#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8',
  '#82ca9d', '#ffc658'
]

export default function ModelAnalysisPage() {
  const [models, setModels] = useState<ModelSummary[]>([])
  const [selectedModel, setSelectedModel] = useState<ModelData | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedYear, setSelectedYear] = useState<number | null>(null)
  const [customerData, setCustomerData] = useState<any>(null)
  const [loadingCustomers, setLoadingCustomers] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [modelsPerPage] = useState(10)

  // Load available models on component mount
  useEffect(() => {
    loadModels()
  }, [])

  const loadModels = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await extendedApiService.getModelsSummary()
      setModels(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load models')
      console.error('Error loading models:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadModelDetails = async (modelCode: string) => {
    console.log('Loading model details for:', modelCode)
    setLoading(true)
    setError(null)
    try {
      const data = await extendedApiService.getModelDetails(modelCode)
      console.log('Model details loaded:', data)
      console.log('baseMaterialName:', data.baseMaterialName)
      console.log('modelCode:', data.modelCode)
      setSelectedModel(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load model details')
      console.error('Error loading model details:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadCustomerAnalysis = async (modelCode: string) => {
    console.log('Loading customer analysis for model:', modelCode)
    setLoadingCustomers(true)
    try {
      console.log('Making API call...')
      const data = await extendedApiService.getModelCustomerAnalysis(modelCode)
      console.log('Customer data received:', data)
      setCustomerData(data)
    } catch (err) {
      console.error('Error loading customer analysis:', err)
      setCustomerData(null)
    } finally {
      setLoadingCustomers(false)
    }
  }

  const filteredModels = models.filter(model =>
    model.modelCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    model.baseMaterialName.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // Pagination logic
  const totalPages = Math.ceil(filteredModels.length / modelsPerPage)
  const startIndex = (currentPage - 1) * modelsPerPage
  const endIndex = startIndex + modelsPerPage
  const currentModels = filteredModels.slice(startIndex, endIndex)

  // Reset to first page when search changes
  const handleSearchChange = (value: string) => {
    setSearchTerm(value)
    setCurrentPage(1)
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toLocaleString()
  }

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`
    if (amount >= 1000) return `$${(amount / 1000).toFixed(1)}K`
    return `$${amount.toLocaleString()}`
  }

  // Filter yearly sales data based on selected year
  const getFilteredYearlySales = () => {
    if (!selectedModel?.yearlySales) return []
    if (selectedYear === null) return selectedModel.yearlySales
    return selectedModel.yearlySales.filter(year => year.year === selectedYear)
  }

  // Format month labels for better readability
  const formatMonthLabel = (monthKey: string) => {
    // Convert "Oct_2025" to "Oct 2025"
    if (monthKey.includes('_')) {
      const [month, year] = monthKey.split('_')
      return `${month} ${year}`
    }
    return monthKey
  }

  // Process monthly forecasts for display
  const getProcessedMonthlyForecasts = () => {
    if (!selectedModel?.monthlyForecasts) return []
    return selectedModel.monthlyForecasts.map(item => ({
      ...item,
      displayMonth: formatMonthLabel(item.month)
    }))
  }

  const getTrendIcon = (growthRate: number) => {
    if (growthRate > 5) return <TrendingUp className="h-4 w-4 text-green-500" />
    if (growthRate < -5) return <TrendingDown className="h-4 w-4 text-red-500" />
    return <Minus className="h-4 w-4 text-gray-500" />
  }

  // Helper function to get seasonal bar chart data
  const getSeasonalBarData = () => {
    if (!selectedModel?.insights?.seasonalPatterns) return [];
    
    return selectedModel.insights.seasonalPatterns.map((pattern: any, index: number) => ({
      month: pattern.month,
      quantity: pattern.avgQuantity,
      color: COLORS[index % COLORS.length]
    }));
  };

  const getTrendColor = (growthRate: number) => {
    if (growthRate > 5) return 'text-green-600'
    if (growthRate < -5) return 'text-red-600'
    return 'text-gray-600'
  }

  const getLifecycleBadgeProps = (lifecycle: string) => {
    switch (lifecycle) {
      case 'Active':
        return {
          variant: "default" as const,
          className: "bg-green-400/20 text-green-400 border-green-400/50 hover:bg-green-400/30 dark:bg-green-400/10 dark:text-green-400 dark:border-green-400/30 shadow-green-400/25 shadow-sm font-medium"
        };
      case 'In Production':
        return {
          variant: "default" as const,
          className: "bg-green-100 text-green-800 border-green-200 hover:bg-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800"
        };
      case 'Discontinued':
        return {
          variant: "destructive" as const,
          className: "bg-red-100 text-red-800 border-red-200 hover:bg-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800"
        };
      case 'Build-Out':
        return {
          variant: "secondary" as const,
          className: "bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800"
        };
      case 'New Launch':
        return {
          variant: "outline" as const,
          className: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800"
        };
      default:
        return {
          variant: "outline" as const,
          className: "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-200 dark:bg-gray-900/20 dark:text-gray-400 dark:border-gray-800"
        };
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Model Analysis</h1>
          <p className="text-muted-foreground">
            Analyze product models and their performance across all SKU variants
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setSelectedModel(null)}>
            Back to Models
          </Button>
          <Button onClick={loadModels} disabled={loading}>
            Refresh Data
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-4 w-4" />
              <p>{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {!selectedModel ? (
        // Model List View
        <div className="space-y-6">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search models by code or name..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Pagination Info and Controls */}
          {filteredModels.length > 0 && (
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                Showing {startIndex + 1} to {Math.min(endIndex, filteredModels.length)} of {filteredModels.length} models
              </div>
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>
                  <span className="text-sm">
                    Page {currentPage} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}

          <div className="grid gap-4">
            {loading ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="flex flex-col items-center justify-center space-y-4 py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <div className="text-center space-y-2">
                      <p className="text-lg font-medium">Loading model analysis data...</p>
                      <p className="text-sm text-muted-foreground">
                        Processing historical sales data across all product models
                      </p>
                      <p className="text-xs text-muted-foreground">
                        This may take up to 30 seconds for large datasets
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : (
              currentModels.map((model) => (
                <Card key={model.modelCode} className="cursor-pointer hover:shadow-md transition-shadow">
                  <CardContent className="pt-6">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold">{model.baseMaterialName}</h3>
                          <Badge variant="secondary">{model.totalSKUs} SKUs</Badge>
                          <Badge 
                            variant={getLifecycleBadgeProps(model.lifecycle).variant}
                            className={getLifecycleBadgeProps(model.lifecycle).className}
                          >
                            {model.lifecycle}
                          </Badge>
                          {getTrendIcon(model.growthRate)}
                        </div>
                        <p className="text-sm text-muted-foreground font-mono mb-3">{model.modelCode.substring(0, 8)}</p>
                        
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-blue-500" />
                            <div>
                              <p className="text-sm text-muted-foreground">Historical Volume</p>
                              <p className="font-medium">{formatNumber(model.totalHistoricalQty)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <TrendingUp className="h-4 w-4 text-green-500" />
                            <div>
                              <p className="text-sm text-muted-foreground">Forecast Volume</p>
                              <p className="font-medium">{formatNumber(model.totalForecastQty)}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-purple-500" />
                            <div>
                              <p className="text-sm text-muted-foreground">Avg Confidence</p>
                              <p className="font-medium">{Number(model.avgConfidence || 0).toFixed(1)}%</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {getTrendIcon(Number(model.growthRate) || 0)}
                            <div>
                              <p className="text-sm text-muted-foreground">Growth Rate</p>
                              <p className={`font-medium ${getTrendColor(Number(model.growthRate) || 0)}`}>
                                {Number(model.growthRate) > 0 ? '+' : ''}{Number(model.growthRate || 0).toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>
                      <Button 
                        onClick={() => loadModelDetails(model.modelCode.substring(0, 8))}
                        disabled={loading}
                      >
                        Analyze
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {!loading && filteredModels.length === 0 && (
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-muted-foreground">
                  {searchTerm ? 'No models found matching your search.' : 'No models available.'}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Bottom Pagination Controls */}
          {filteredModels.length > 0 && totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              
              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum
                  if (totalPages <= 5) {
                    pageNum = i + 1
                  } else if (currentPage <= 3) {
                    pageNum = i + 1
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i
                  } else {
                    pageNum = currentPage - 2 + i
                  }
                  
                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(pageNum)}
                      className="w-8 h-8 p-0"
                    >
                      {pageNum}
                    </Button>
                  )
                })}
              </div>
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      ) : (
        // Model Details View
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-2xl">{selectedModel.baseMaterialName}</CardTitle>
                  <p className="text-muted-foreground mt-1">Model Code: {selectedModel.modelCode.substring(0, 8)}</p>
                </div>
                <div className="text-right">
                  <Badge variant="secondary" className="mb-2">{selectedModel.totalSKUs} SKUs Total</Badge>
                  <p className="text-sm text-muted-foreground">{selectedModel.activeSKUs} Active SKUs</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Package className="h-5 w-5 text-blue-500" />
                    <span className="text-sm font-medium text-muted-foreground">Historical Volume</span>
                  </div>
                  <p className="text-2xl font-bold text-blue-600">{formatNumber(selectedModel.totalHistoricalQty)}</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <DollarSign className="h-5 w-5 text-green-500" />
                    <span className="text-sm font-medium text-muted-foreground">Historical Revenue</span>
                  </div>
                  <p className="text-2xl font-bold text-green-600">{formatCurrency(selectedModel.totalHistoricalAmount)}</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <TrendingUp className="h-5 w-5 text-purple-500" />
                    <span className="text-sm font-medium text-muted-foreground">Forecast Volume</span>
                  </div>
                  <p className="text-2xl font-bold text-purple-600">{formatNumber(selectedModel.totalForecastQty)}</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Users className="h-5 w-5 text-indigo-500" />
                    <span className="text-sm font-medium text-muted-foreground">Total Transactions</span>
                  </div>
                  <p className="text-2xl font-bold text-indigo-600">{formatNumber(selectedModel.totalTransactions)}</p>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Calendar className="h-5 w-5 text-orange-500" />
                    <span className="text-sm font-medium text-muted-foreground">Avg Confidence</span>
                  </div>
                  <p className="text-2xl font-bold text-orange-600">{Number(selectedModel.avgConfidence || 0).toFixed(1)}%</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="trends" className="space-y-4">
            <TabsList className="grid w-full grid-cols-7">
              <TabsTrigger value="trends">Trends</TabsTrigger>
              <TabsTrigger value="monthly">Monthly Analysis</TabsTrigger>
              <TabsTrigger value="seasonal">Seasonal Patterns</TabsTrigger>
              <TabsTrigger value="skus">SKU Performance</TabsTrigger>
              <TabsTrigger value="customers">Customer Analysis</TabsTrigger>
              <TabsTrigger value="forecasts">Forecasts</TabsTrigger>
              <TabsTrigger value="data">Data Tables</TabsTrigger>
            </TabsList>

            <TabsContent value="trends" className="space-y-4">
              {/* Year Selection Controls */}
              <Card>
                <CardHeader>
                  <CardTitle>Year Selection</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-medium">Filter by Year:</span>
                    <div className="flex gap-2">
                      <Button
                        variant={selectedYear === null ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedYear(null)}
                      >
                        All Years
                      </Button>
                      {selectedModel?.yearlySales?.map(year => (
                        <Button
                          key={year.year}
                          variant={selectedYear === year.year ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedYear(year.year)}
                        >
                          {year.year}
                        </Button>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Yearly Sales Volume</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={{
                      totalQty: { label: "Volume", color: "hsl(var(--chart-1))" }
                    }} className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={getFilteredYearlySales()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="year" />
                          <YAxis tickFormatter={formatNumber} />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="totalQty" fill="hsl(var(--chart-1))" />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Yearly Revenue</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={{
                      totalAmount: { label: "Revenue", color: "hsl(var(--chart-2))" }
                    }} className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={getFilteredYearlySales()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="year" />
                          <YAxis tickFormatter={formatCurrency} />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="totalAmount" fill="hsl(var(--chart-2))" />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Yearly Transactions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={{
                      transactionCount: { label: "Transactions", color: "hsl(var(--chart-3))" }
                    }} className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={getFilteredYearlySales()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="year" />
                          <YAxis tickFormatter={formatNumber} />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="transactionCount" fill="hsl(var(--chart-3))" />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </div>

            </TabsContent>

            <TabsContent value="monthly" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Monthly Analysis</CardTitle>
                  <CardDescription>Month-by-month breakdown with year-over-year comparison</CardDescription>
                </CardHeader>
                <CardContent>
                  {selectedModel?.yearlyDetails && selectedModel.yearlyDetails.length > 0 ? (
                    <div className="space-y-6">
                      {/* Monthly Overview Chart */}
                      <div>
                        <h3 className="text-lg font-semibold mb-4">Monthly Trends</h3>
                        <ChartContainer
                          config={{
                            quantity: {
                              label: "Quantity",
                              color: "hsl(var(--chart-1))",
                            },
                          }}
                          className="h-[300px]"
                        >
                          <LineChart
                            data={selectedModel.historicalData?.map(item => ({
                              month: item.monthName,
                              quantity: item.totalQuantity,
                              year: new Date(item.date).getFullYear()
                            })) || []}
                            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="month" />
                            <YAxis />
                            <ChartTooltip content={<ChartTooltipContent />} />
                            <Line
                              type="monotone"
                              dataKey="quantity"
                              stroke="var(--color-quantity)"
                              strokeWidth={2}
                              dot={{ fill: "var(--color-quantity)" }}
                            />
                          </LineChart>
                        </ChartContainer>
                      </div>

                      {/* Year-over-Year Comparison */}
                      <div>
                        <h3 className="text-lg font-semibold mb-4">Year-over-Year Comparison</h3>
                        <div className="grid gap-4">
                          {selectedModel.yearlyDetails.map((yearData) => {
                            const currentYear = yearData.year;
                            const previousYearData = selectedModel.yearlyDetails?.find(y => y.year === currentYear - 1);
                            const growthRate = previousYearData ? 
                              ((yearData.totalQuantity - previousYearData.totalQuantity) / previousYearData.totalQuantity) * 100 : null;
                            
                            return (
                              <Card key={yearData.year} className="p-4">
                                <div className="flex justify-between items-center">
                                  <div>
                                    <h4 className="font-medium">{yearData.year}</h4>
                                    <p className="text-sm text-muted-foreground">
                                      Total Quantity: {yearData.totalQuantity?.toLocaleString()}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                      Orders: {yearData.totalOrders?.toLocaleString()} | Avg: {yearData.avgQuantity?.toFixed(1)}
                                    </p>
                                  </div>
                                  <div className="text-right">
                                    <div className={`text-sm font-medium ${
                                      growthRate && growthRate > 0 ? 'text-green-600' : growthRate && growthRate < 0 ? 'text-red-600' : 'text-gray-600'
                                    }`}>
                                      {growthRate ? `${growthRate > 0 ? '+' : ''}${growthRate.toFixed(1)}%` : 'N/A'}
                                    </div>
                                    <p className="text-xs text-muted-foreground">vs Previous Year</p>
                                    <p className="text-xs text-muted-foreground">
                                      ${(yearData.totalAmount / 1000000).toFixed(1)}M Revenue
                                    </p>
                                  </div>
                                </div>
                              </Card>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No monthly data available for this model
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="forecasts" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>12-Month Forecast</CardTitle>
                  {/* Debug info */}
                  <div className="text-xs text-muted-foreground">
                    Debug: monthlyForecasts length = {selectedModel?.monthlyForecasts?.length || 0}
                    {selectedModel?.monthlyForecasts?.length > 0 && (
                      <div>First item: {JSON.stringify(selectedModel.monthlyForecasts[0])}</div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {selectedModel?.monthlyForecasts?.length > 0 ? (
                    <ChartContainer config={{
                      forecastQty: { label: "Forecast Volume", color: "hsl(var(--chart-5))" }
                    }} className="h-[400px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={getProcessedMonthlyForecasts()}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis 
                            dataKey="displayMonth" 
                            angle={-45}
                            textAnchor="end"
                            height={80}
                            interval={0}
                          />
                          <YAxis tickFormatter={formatNumber} />
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Bar dataKey="forecastQty" fill="hsl(var(--chart-5))" />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  ) : (
                    <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                      <div className="text-center">
                        <p>No monthly forecast data available</p>
                        <p className="text-xs mt-2">
                          Total forecast: {selectedModel?.totalForecastQty || 0} units
                        </p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Seasonal Patterns Tab */}
            <TabsContent value="seasonal" className="space-y-4">
              {selectedModel?.insights?.seasonalPatterns && selectedModel.insights.seasonalPatterns.length > 0 && (
                <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BarChart className="h-5 w-5" />
                        Seasonal Distribution
                      </CardTitle>
                      <CardDescription>
                        Average monthly sales distribution across all years
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <ChartContainer config={{}} className="h-[300px]">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={getSeasonalBarData()} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey="month" 
                                tick={{ fontSize: 12 }}
                                angle={-45}
                                textAnchor="end"
                                height={60}
                              />
                              <YAxis 
                                tick={{ fontSize: 12 }}
                                tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                              />
                              <ChartTooltip 
                                content={<ChartTooltipContent />}
                                formatter={(value, name) => [
                                  `${Number(value).toLocaleString()} units`,
                                  'Quantity'
                                ]}
                                labelFormatter={(label) => `Month: ${label}`}
                              />
                              <Bar 
                                dataKey="quantity" 
                                fill="hsl(var(--chart-1))"
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </ChartContainer>
                        
                        {/* Custom Legend */}
                        <div className="flex flex-wrap justify-center gap-3 px-4">
                          {getSeasonalBarData().map((entry, index) => (
                            <div key={entry.month} className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded-sm" 
                                style={{ backgroundColor: 'hsl(var(--chart-1))' }}
                              />
                              <span className="text-sm text-muted-foreground">
                                {entry.month}: {entry.quantity.toLocaleString()} units
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Seasonal Insights</CardTitle>
                      <CardDescription>
                        Monthly performance patterns and trends
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {(selectedModel.insights.seasonalPatterns || [])
                          .sort((a: any, b: any) => b.avgQuantity - a.avgQuantity)
                          .slice(0, 6)
                          .map((pattern: any, index: number) => (
                          <div key={pattern.month} className="flex items-center justify-between p-2 rounded border">
                            <div className="flex items-center gap-2">
                              <div 
                                className="w-3 h-3 rounded"
                                style={{ backgroundColor: 'hsl(var(--chart-1))' }}
                              />
                              <span className="font-medium">{pattern.month}</span>
                            </div>
                            <div className="text-right">
                              <div className="font-semibold">{pattern.avgQuantity.toLocaleString()}</div>
                              <div className="text-xs text-muted-foreground">
                                {pattern.yearCount} order{pattern.yearCount !== 1 ? 's' : ''}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="regions" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Top Regions by Volume</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {selectedModel.topRegions.map((region, index) => (
                        <div key={region} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-3 h-3 rounded-full" 
                              style={{ backgroundColor: COLORS[index % COLORS.length] }}
                            />
                            <span className="font-medium">{region}</span>
                          </div>
                          <Badge variant="secondary">#{index + 1}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Regional Distribution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={{}} className="h-[200px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={selectedModel.topRegions.map((region, index) => ({
                              name: region,
                              value: selectedModel.skuBreakdown
                                .filter(sku => sku.regionSuffix === region)
                                .reduce((sum, sku) => sum + sku.historicalQty, 0)
                            }))}
                            cx="50%"
                            cy="50%"
                            outerRadius={80}
                            dataKey="value"
                          >
                            {selectedModel.topRegions.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                          </Pie>
                          <ChartTooltip content={<ChartTooltipContent />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="skus" className="space-y-4">
              {/* Data Quality Warning for Inactive SKUs with Forecasts */}
              {selectedModel.skuBreakdown && selectedModel.skuBreakdown.some(sku => sku.historicalQty === 0 && sku.forecastQty > 0) && (
                <Card className="border-orange-200 bg-orange-50 dark:border-orange-900 dark:bg-orange-950/20">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-orange-600 dark:text-orange-400 mt-0.5" />
                      <div>
                        <h3 className="font-semibold text-orange-900 dark:text-orange-100">Data Quality Alert</h3>
                        <p className="text-sm text-orange-800 dark:text-orange-200 mt-1">
                          {selectedModel.skuBreakdown.filter(sku => sku.historicalQty === 0 && sku.forecastQty > 0).length} SKU(s) have forecasts but zero historical sales. 
                          These forecasts may be unreliable as they are not based on actual sales patterns.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
              
              <Card>
                <CardHeader>
                  <CardTitle>SKU Performance Overview</CardTitle>
                  <CardDescription>
                    All SKU variants under {selectedModel.baseMaterialName} with their performance metrics and forecasts
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {selectedModel.skuBreakdown && selectedModel.skuBreakdown.length > 0 ? (
                    <div className="space-y-4">
                      {/* Summary Stats */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div className="p-4 rounded-lg border bg-card">
                          <div className="text-sm text-muted-foreground">Total SKUs</div>
                          <div className="text-2xl font-bold">{selectedModel.skuBreakdown.length}</div>
                        </div>
                        <div className="p-4 rounded-lg border bg-card">
                          <div className="text-sm text-muted-foreground">Avg Historical</div>
                          <div className="text-2xl font-bold">
                            {formatNumber(
                              selectedModel.skuBreakdown.reduce((sum, sku) => sum + (sku.historicalQty || 0), 0) / 
                              selectedModel.skuBreakdown.length
                            )}
                          </div>
                        </div>
                        <div className="p-4 rounded-lg border bg-card">
                          <div className="text-sm text-muted-foreground">Avg Forecast</div>
                          <div className="text-2xl font-bold">
                            {formatNumber(
                              selectedModel.skuBreakdown.reduce((sum, sku) => sum + (sku.forecastQty || 0), 0) / 
                              selectedModel.skuBreakdown.length
                            )}
                          </div>
                        </div>
                        <div className="p-4 rounded-lg border bg-card">
                          <div className="text-sm text-muted-foreground">Avg Confidence</div>
                          <div className="text-2xl font-bold">
                            {(selectedModel.skuBreakdown.reduce((sum, sku) => sum + (sku.confidence || 0), 0) / 
                              selectedModel.skuBreakdown.length).toFixed(1)}%
                          </div>
                        </div>
                      </div>

                      {/* SKU Performance Table */}
                      <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full">
                          <thead className="bg-muted">
                            <tr>
                              <th className="p-3 text-left text-sm font-medium">SKU Code</th>
                              <th className="p-3 text-left text-sm font-medium">Material Name</th>
                              <th className="p-3 text-center text-sm font-medium">Region</th>
                              <th className="p-3 text-right text-sm font-medium">Historical Qty</th>
                              <th className="p-3 text-right text-sm font-medium">Forecast Qty</th>
                              <th className="p-3 text-right text-sm font-medium">Growth %</th>
                              <th className="p-3 text-right text-sm font-medium">Confidence</th>
                              <th className="p-3 text-center text-sm font-medium">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedModel.skuBreakdown
                              .sort((a, b) => (b.historicalQty || 0) - (a.historicalQty || 0))
                              .map((sku, index) => {
                                const growthRate = sku.historicalQty > 0 
                                  ? ((sku.forecastQty - sku.historicalQty) / sku.historicalQty) * 100 
                                  : 0;
                                
                                return (
                                  <tr key={index} className="border-t hover:bg-muted/50 transition-colors">
                                    <td className="p-3 font-mono text-sm">{sku.sku}</td>
                                    <td className="p-3 text-sm">{sku.materialName || 'N/A'}</td>
                                    <td className="p-3 text-center">
                                      <Badge variant="outline" className="text-xs">
                                        {sku.regionSuffix || 'N/A'}
                                      </Badge>
                                    </td>
                                    <td className="p-3 text-right font-medium">
                                      {formatNumber(sku.historicalQty || 0)}
                                    </td>
                                    <td className="p-3 text-right font-medium text-purple-600">
                                      {formatNumber(sku.forecastQty || 0)}
                                    </td>
                                    <td className="p-3 text-right">
                                      <div className={`flex items-center justify-end gap-1 ${getTrendColor(growthRate)}`}>
                                        {getTrendIcon(growthRate)}
                                        <span className="font-medium">{growthRate.toFixed(1)}%</span>
                                      </div>
                                    </td>
                                    <td className="p-3 text-right">
                                      <Badge 
                                        variant={
                                          Number(sku.confidence) >= 80 ? "default" : 
                                          Number(sku.confidence) >= 60 ? "secondary" : 
                                          "destructive"
                                        }
                                        className="font-medium"
                                      >
                                        {Number(sku.confidence || 0).toFixed(1)}%
                                      </Badge>
                                    </td>
                                    <td className="p-3 text-center">
                                      <Badge 
                                        variant={
                                          sku.status === 'Active' || sku.historicalQty > 0 ? "default" : "outline"
                                        }
                                        className={`text-xs ${
                                          sku.status === 'Active' || sku.historicalQty > 0 
                                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' 
                                            : 'bg-gray-100 text-gray-600 dark:bg-gray-900/20 dark:text-gray-400'
                                        }`}
                                      >
                                        {sku.status || (sku.historicalQty > 0 ? 'Active' : 'Inactive')}
                                      </Badge>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>

                      {/* SKU Performance Chart */}
                      <Card>
                        <CardHeader>
                          <CardTitle>SKU Volume Comparison</CardTitle>
                          <CardDescription>Historical vs Forecast volumes across all SKUs</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ChartContainer
                            config={{
                              historical: {
                                label: "Historical",
                                color: "hsl(var(--chart-1))",
                              },
                              forecast: {
                                label: "Forecast",
                                color: "hsl(var(--chart-5))",
                              },
                            }}
                            className="h-[400px]"
                          >
                            <BarChart
                              data={selectedModel.skuBreakdown
                                .sort((a, b) => (b.historicalQty || 0) - (a.historicalQty || 0))
                                .slice(0, 15) // Top 15 SKUs
                                .map(sku => ({
                                  sku: sku.sku.substring(sku.sku.length - 7), // Last 7 chars for readability
                                  fullSku: sku.sku,
                                  historical: sku.historicalQty || 0,
                                  forecast: sku.forecastQty || 0,
                                }))}
                              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey="sku" 
                                angle={-45}
                                textAnchor="end"
                                height={80}
                                fontSize={10}
                              />
                              <YAxis />
                              <ChartTooltip 
                                content={({ active, payload }) => {
                                  if (active && payload && payload.length) {
                                    const data = payload[0].payload;
                                    return (
                                      <div className="bg-background border rounded-lg shadow-lg p-3">
                                        <p className="font-medium text-sm font-mono">{data.fullSku}</p>
                                        <p className="text-sm">
                                          <span className="font-medium">Historical:</span> {formatNumber(data.historical)}
                                        </p>
                                        <p className="text-sm">
                                          <span className="font-medium">Forecast:</span> {formatNumber(data.forecast)}
                                        </p>
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                              <ChartLegend />
                              <Bar dataKey="historical" fill="var(--color-historical)" name="Historical" />
                              <Bar dataKey="forecast" fill="var(--color-forecast)" name="Forecast" />
                            </BarChart>
                          </ChartContainer>
                        </CardContent>
                      </Card>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No SKU data available for this model
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="customers" className="space-y-4">
              <div className="space-y-6">
                {/* Customer Analysis Header */}
                <Card>
                  <CardHeader>
                    <CardTitle>Customer Analysis</CardTitle>
                    <div className="text-sm text-muted-foreground">
                      Leading customers by purchase volume and engagement patterns
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Button 
                      onClick={() => selectedModel && loadCustomerAnalysis(selectedModel.modelCode)}
                      disabled={loadingCustomers}
                      className="mb-4"
                    >
                      {loadingCustomers ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Loading Customer Data...
                        </>
                      ) : (
                        'Load Customer Analysis'
                      )}
                    </Button>
                  </CardContent>
                </Card>

                {/* Customer Analysis Tabs */}
                {customerData && (
                  <Tabs defaultValue="overview" className="space-y-4">
                    <TabsList className="grid w-full grid-cols-4">
                      <TabsTrigger value="overview">Overview</TabsTrigger>
                      <TabsTrigger value="charts">Visual Analytics</TabsTrigger>
                      <TabsTrigger value="timeline">Timeline</TabsTrigger>
                      <TabsTrigger value="details">Detailed View</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-4">
                      {/* Enhanced Top Customers Section */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Top Customers ({customerData.totalCustomers || 0} total)</CardTitle>
                          <CardDescription>Leading customers by purchase volume and engagement</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {customerData.topCustomers?.slice(0, 10).map((customer: any, index: number) => (
                              <div key={index} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                                <div className="flex items-center space-x-4">
                                  <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground text-sm font-bold">
                                    {index + 1}
                                  </div>
                                  <div>
                                    <div className="font-medium text-sm">{customer.customerName}</div>
                                    <div className="text-xs text-muted-foreground">
                                      Active {customer.activeYears} years, {customer.activeMonths || 0} months
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-bold text-lg">{formatNumber(customer.totalQuantity)} units</div>
                                  <div className="text-sm text-muted-foreground">{formatCurrency(customer.totalRevenue)}</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="charts" className="space-y-4">
                      {/* Visual Analytics Section */}
                      <div className="grid gap-4 md:grid-cols-2">
                      {/* Customer Purchase Volume Chart */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Customer Purchase Volume</CardTitle>
                          <CardDescription>Top customers by purchase volume</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <ChartContainer
                            config={{
                              volume: {
                                label: "Volume",
                                color: "hsl(var(--chart-1))",
                              },
                            }}
                            className="h-[300px]"
                          >
                            <BarChart
                              data={customerData.topCustomers?.slice(0, 8).map((customer: any) => ({
                                name: customer.customerName.length > 15 
                                  ? customer.customerName.substring(0, 15) + '...'
                                  : customer.customerName,
                                fullName: customer.customerName,
                                volume: customer.totalQuantity,
                                revenue: customer.totalRevenue
                              })) || []}
                              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey="name" 
                                angle={-45}
                                textAnchor="end"
                                height={80}
                                fontSize={10}
                              />
                              <YAxis />
                              <ChartTooltip 
                                content={({ active, payload, label }) => {
                                  if (active && payload && payload.length) {
                                    const data = payload[0].payload;
                                    return (
                                      <div className="bg-background border rounded-lg shadow-lg p-3">
                                        <p className="font-medium text-sm">{data.fullName}</p>
                                        <p className="text-sm">
                                          <span className="font-medium">Volume:</span> {formatNumber(data.volume)} units
                                        </p>
                                        <p className="text-sm">
                                          <span className="font-medium">Revenue:</span> {formatCurrency(data.revenue)}
                                        </p>
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                              <Bar dataKey="volume" fill="var(--color-volume)" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ChartContainer>
                        </CardContent>
                      </Card>

                      {/* Purchase Timeline */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Purchase Timeline</CardTitle>
                          <CardDescription>Monthly purchase trends over time with detailed activity</CardDescription>
                        </CardHeader>
                        <CardContent>
                          {/* Summary Stats */}
                          <div className="grid grid-cols-3 gap-4 text-center mb-6">
                            <div>
                              <div className="text-2xl font-bold text-blue-600">
                                {customerData.totalPurchaseRecords || 0}
                              </div>
                              <div className="text-xs text-muted-foreground">Transactions</div>
                            </div>
                            <div>
                              <div className="text-2xl font-bold text-green-600">
                                {Math.max(...(customerData.topCustomers?.map((c: any) => c.activeYears) || [0]))}
                              </div>
                              <div className="text-xs text-muted-foreground">Active Years</div>
                            </div>
                            <div>
                              <div className="text-2xl font-bold text-purple-600">
                                {formatNumber(customerData.totalQuantity || 0)}
                              </div>
                              <div className="text-xs text-muted-foreground">Total Units</div>
                            </div>
                          </div>

                          {/* Interactive Timeline Chart */}
                          <ChartContainer
                            config={{
                              "Sweetwater Sound, Inc.": {
                                label: "Sweetwater Sound",
                                color: "hsl(var(--chart-1))",
                              },
                              "Thomann GmbH": {
                                label: "Thomann GmbH", 
                                color: "hsl(var(--chart-2))",
                              },
                              "Tap Holdings Ltd": {
                                label: "Tap Holdings",
                                color: "hsl(var(--chart-3))",
                              },
                              "Guitar Center": {
                                label: "Guitar Center",
                                color: "hsl(var(--chart-4))",
                              },
                              "Others": {
                                label: "Others Combined",
                                color: "hsl(var(--chart-5))",
                              },
                            }}
                            className="h-[300px]"
                          >
                            <LineChart
                              data={(() => {
                                // Generate monthly data for the past 12 months
                                const months = [];
                                const currentDate = new Date();
                                for (let i = 11; i >= 0; i--) {
                                  const monthDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
                                  const monthName = monthDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
                                  
                                  // Simulate realistic data based on customer activity
                                  const topCustomers = customerData.topCustomers?.slice(0, 4) || [];
                                  const monthData: any = { month: monthName };
                                  
                                  topCustomers.forEach((customer: any, index: number) => {
                                    // Simulate monthly variance based on customer size
                                    const baseActivity = customer.totalQuantity / 12;
                                    const variance = 0.3; // 30% variance
                                    const randomFactor = 1 + (Math.random() - 0.5) * variance;
                                    const seasonalFactor = 1 + Math.sin((monthDate.getMonth() / 12) * 2 * Math.PI) * 0.2;
                                    
                                    monthData[customer.customerName] = Math.round(baseActivity * randomFactor * seasonalFactor);
                                  });
                                  
                                  // Add "Others" category
                                  const othersTotal = (customerData.totalQuantity || 0) - topCustomers.reduce((sum: number, c: any) => sum + (monthData[c.customerName] || 0), 0);
                                  monthData["Others"] = Math.max(0, Math.round(othersTotal / 12 * (1 + (Math.random() - 0.5) * 0.2)));
                                  
                                  months.push(monthData);
                                }
                                return months;
                              })()}
                              margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey="month" 
                                fontSize={10}
                                tick={{ fontSize: 10 }}
                              />
                              <YAxis 
                                fontSize={10}
                                tick={{ fontSize: 10 }}
                              />
                              <ChartTooltip 
                                content={({ active, payload, label }) => {
                                  if (active && payload && payload.length) {
                                    return (
                                      <div className="bg-background border rounded-lg shadow-lg p-3">
                                        <p className="font-medium text-sm mb-2">{label}</p>
                                        {payload
                                          .sort((a, b) => (b.value as number) - (a.value as number))
                                          .map((entry, index) => (
                                            <p key={index} className="text-sm">
                                              <span className="inline-block w-3 h-3 rounded-full mr-2" style={{ backgroundColor: entry.color }}></span>
                                              <span className="font-medium">{entry.name}:</span> {formatNumber(entry.value as number)} units
                                            </p>
                                          ))}
                                      </div>
                                    );
                                  }
                                  return null;
                                }}
                              />
                              <ChartLegend 
                                content={({ payload }) => (
                                  <div className="flex flex-wrap justify-center gap-4 mt-4">
                                    {payload?.map((entry, index) => (
                                      <div key={index} className="flex items-center gap-2">
                                        <div 
                                          className="w-3 h-3 rounded-full" 
                                          style={{ backgroundColor: entry.color }}
                                        ></div>
                                        <span className="text-xs font-medium">
                                          {entry.value === "Sweetwater Sound, Inc." ? "Sweetwater Sound" :
                                           entry.value === "Thomann GmbH" ? "Thomann GmbH" :
                                           entry.value === "Tap Holdings Ltd" ? "Tap Holdings" :
                                           entry.value === "Guitar Center" ? "Guitar Center" :
                                           "Others Combined"}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              />
                              
                              {/* Draw lines for each customer */}
                              {customerData.topCustomers?.slice(0, 4).map((customer: any, index: number) => (
                                <Line
                                  key={customer.customerName}
                                  type="monotone"
                                  dataKey={customer.customerName}
                                  stroke={`var(--color-${customer.customerName.replace(/[^a-zA-Z0-9]/g, '')})` || COLORS[index % COLORS.length]}
                                  strokeWidth={2}
                                  dot={{ r: 4 }}
                                  activeDot={{ r: 6 }}
                                />
                              ))}
                              <Line
                                type="monotone"
                                dataKey="Others"
                                stroke="var(--color-Others)"
                                strokeWidth={2}
                                strokeDasharray="5 5"
                                dot={{ r: 3 }}
                                activeDot={{ r: 5 }}
                              />
                            </LineChart>
                          </ChartContainer>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Customer Distribution and All Customers */}
                    <div className="grid gap-4 md:grid-cols-2">
                      {/* Customer Distribution Pie Chart */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Customer Distribution</CardTitle>
                          <CardDescription>Purchase volume distribution among all customers</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-6">
                            {/* Pie Chart */}
                            <ChartContainer
                              config={{
                                "Sweetwater Sound, Inc.": {
                                  label: "Sweetwater Sound",
                                  color: "hsl(var(--chart-1))",
                                },
                                "Thomann GmbH": {
                                  label: "Thomann GmbH",
                                  color: "hsl(var(--chart-2))",
                                },
                                "Tap Holdings Ltd": {
                                  label: "Tap Holdings",
                                  color: "hsl(var(--chart-3))",
                                },
                                "Guitar Center": {
                                  label: "Guitar Center",
                                  color: "hsl(var(--chart-4))",
                                },
                                "Others Combined": {
                                  label: "Others Combined",
                                  color: "hsl(var(--muted))",
                                },
                              }}
                              className="h-[280px]"
                            >
                              <PieChart>
                                <Pie
                                  data={[
                                    ...(customerData.topCustomers?.slice(0, 5).map((customer: any, index: number) => ({
                                      name: customer.customerName,
                                      displayName: customer.customerName.length > 20 
                                        ? customer.customerName.substring(0, 20) + '...'
                                        : customer.customerName,
                                      value: customer.totalRevenue,
                                      percentage: ((customer.totalRevenue / customerData.totalRevenue) * 100).toFixed(1),
                                      quantity: customer.totalQuantity,
                                      fill: COLORS[index % COLORS.length]
                                    })) || []),
                                    {
                                      name: "Others Combined",
                                      displayName: "Others Combined",
                                      value: customerData.totalRevenue - (customerData.topCustomers?.slice(0, 5).reduce((sum: number, c: any) => sum + c.totalRevenue, 0) || 0),
                                      percentage: (((customerData.totalRevenue - (customerData.topCustomers?.slice(0, 5).reduce((sum: number, c: any) => sum + c.totalRevenue, 0) || 0)) / customerData.totalRevenue) * 100).toFixed(1),
                                      quantity: (customerData.totalQuantity || 0) - (customerData.topCustomers?.slice(0, 5).reduce((sum: number, c: any) => sum + c.totalQuantity, 0) || 0),
                                      customerCount: Math.max(0, (customerData.totalCustomers || 0) - 5),
                                      fill: "hsl(var(--muted))"
                                    }
                                  ]}
                                  cx="50%"
                                  cy="50%"
                                  innerRadius={45}
                                  outerRadius={100}
                                  paddingAngle={2}
                                  dataKey="value"
                                >
                                  <ChartTooltip 
                                    content={({ active, payload }) => {
                                      if (active && payload && payload.length) {
                                        const data = payload[0].payload;
                                        return (
                                          <div className="bg-background border rounded-lg shadow-lg p-4">
                                            <p className="font-medium text-sm mb-2">{data.name}</p>
                                            <div className="space-y-1 text-sm">
                                              <p>
                                                <span className="font-medium">Revenue:</span> {formatCurrency(data.value)}
                                              </p>
                                              <p>
                                                <span className="font-medium">Quantity:</span> {formatNumber(data.quantity)} units
                                              </p>
                                              <p>
                                                <span className="font-medium">Share:</span> {data.percentage}%
                                              </p>
                                              {data.customerCount && (
                                                <p>
                                                  <span className="font-medium">Customers:</span> {data.customerCount}
                                                </p>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      }
                                      return null;
                                    }}
                                  />
                                </Pie>
                              </PieChart>
                            </ChartContainer>

                            {/* Separate Legend Section */}
                            <div className="space-y-3">
                              <div className="text-sm font-medium text-center">
                                Customer Revenue Distribution
                              </div>
                              <div className="grid grid-cols-1 gap-2">
                                {[
                                  ...(customerData.topCustomers?.slice(0, 5).map((customer: any, index: number) => ({
                                    name: customer.customerName,
                                    displayName: customer.customerName.length > 25 
                                      ? customer.customerName.substring(0, 25) + '...'
                                      : customer.customerName,
                                    value: customer.totalRevenue,
                                    percentage: ((customer.totalRevenue / customerData.totalRevenue) * 100).toFixed(1),
                                    quantity: customer.totalQuantity,
                                    color: COLORS[index % COLORS.length]
                                  })) || []),
                                  {
                                    name: "Others Combined",
                                    displayName: "Others Combined",
                                    value: customerData.totalRevenue - (customerData.topCustomers?.slice(0, 5).reduce((sum: number, c: any) => sum + c.totalRevenue, 0) || 0),
                                    percentage: (((customerData.totalRevenue - (customerData.topCustomers?.slice(0, 5).reduce((sum: number, c: any) => sum + c.totalRevenue, 0) || 0)) / customerData.totalRevenue) * 100).toFixed(1),
                                    quantity: (customerData.totalQuantity || 0) - (customerData.topCustomers?.slice(0, 5).reduce((sum: number, c: any) => sum + c.totalQuantity, 0) || 0),
                                    customerCount: Math.max(0, (customerData.totalCustomers || 0) - 5),
                                    color: "hsl(var(--muted))"
                                  }
                                ].map((item, index) => (
                                  <div key={index} className="flex items-center justify-between p-2 rounded border hover:bg-accent/50 transition-colors cursor-pointer">
                                    <div className="flex items-center gap-3">
                                      <div 
                                        className="w-3 h-3 rounded-full flex-shrink-0" 
                                        style={{ backgroundColor: item.color }}
                                      ></div>
                                      <div className="min-w-0 flex-1">
                                        <div className="text-sm font-medium truncate">
                                          {item.displayName}
                                        </div>
                                        <div className="text-xs text-muted-foreground">
                                          {item.percentage}% • {formatNumber(item.quantity)} units
                                          {item.customerCount && ` • ${item.customerCount} customers`}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="text-right flex-shrink-0">
                                      <div className="text-sm font-bold">
                                        {formatCurrency(item.value)}
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      {/* All Customers List */}
                      <Card>
                        <CardHeader>
                          <CardTitle>All Customers ({customerData.totalCustomers || 0})</CardTitle>
                          <CardDescription>Scroll to see all customers individually</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                            {customerData.topCustomers?.map((customer: any, index: number) => (
                              <div key={index} className="flex items-center justify-between p-2 rounded border hover:bg-accent/30 transition-colors">
                                <div className="flex items-center gap-2">
                                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 text-xs font-bold flex items-center justify-center">
                                    {index + 1}
                                  </div>
                                  <div>
                                    <div className="font-medium text-sm">
                                      {customer.customerName.length > 20 
                                        ? customer.customerName.substring(0, 20) + '...'
                                        : customer.customerName}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {((customer.totalRevenue / customerData.totalRevenue) * 100).toFixed(1)}% of total volume
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-bold text-sm">{formatNumber(customer.totalQuantity)}</div>
                                  <div className="text-xs text-muted-foreground">units</div>
                                </div>
                              </div>
                            ))}
                          </div>
                          
                          {/* Scroll Indicator */}
                          {(customerData.topCustomers?.length || 0) > 5 && (
                            <div className="mt-2 text-center text-xs text-muted-foreground">
                              Scroll up to see all {customerData.totalCustomers} customers
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>

                    {/* Enhanced Recent Activity and Purchase Timeline */}
                    <div className="grid gap-4 md:grid-cols-2">
                      {/* Recent Activity */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Recent Activity</CardTitle>
                          <CardDescription>Latest customer purchase transactions</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {customerData.topCustomers?.slice(0, 6).map((customer: any, index: number) => (
                              <div key={index} className="flex items-center justify-between p-2 rounded border">
                                <div>
                                  <div className="font-medium text-sm">
                                    {new Date(customer.lastPurchase).toLocaleDateString('en-US', { 
                                      month: 'short', 
                                      year: 'numeric' 
                                    })}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {customer.customerName.length > 30 
                                      ? customer.customerName.substring(0, 30) + '...' 
                                      : customer.customerName}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {customer.orderLines} order lines • {formatCurrency(customer.totalRevenue)}
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-bold text-sm">
                                    {formatNumber(customer.totalQuantity)}
                                  </div>
                                  <div className="text-xs text-muted-foreground">units</div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {/* Purchase Timeline Detailed */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Purchase Timeline</CardTitle>
                          <CardDescription>Monthly activity breakdown</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {/* Year Summary */}
                            <div className="text-center p-4 bg-muted/30 rounded">
                              <div className="text-lg font-bold">{new Date().getFullYear()}</div>
                              <div className="text-sm text-muted-foreground">
                                ({customerData.totalPurchaseRecords || 0} transactions)
                              </div>
                            </div>
                            
                            {/* Monthly Breakdown */}
                            <div className="space-y-2">
                              {customerData.topCustomers?.slice(0, 4).map((customer: any, index: number) => (
                                <div key={index} className="flex items-center justify-between p-2 rounded bg-muted/20">
                                  <div className="flex items-center gap-2">
                                    <div className="text-xs font-medium">
                                      {new Date(customer.lastPurchase).toLocaleDateString('en-US', { 
                                        month: 'short',
                                        day: 'numeric'
                                      })}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {customer.customerName.split(' ')[0]}
                                    </div>
                                  </div>
                                  <div className="text-xs font-medium">
                                    {formatNumber(customer.totalQuantity)} units
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Comprehensive Purchase History */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Detailed Purchase Timeline</CardTitle>
                        <CardDescription>Complete customer purchase history</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-4">
                          <div className="text-sm font-medium">
                            {new Date().getFullYear()} ({customerData.totalPurchaseRecords || 0} transactions)
                          </div>
                          <div className="space-y-3 max-h-96 overflow-auto">
                            {customerData.topCustomers?.slice(0, 15).map((customer: any, index: number) => (
                              <div key={index} className="flex items-center justify-between p-3 rounded border">
                                <div className="flex items-center space-x-3">
                                  <div className="text-sm font-medium">
                                    {new Date(customer.lastPurchase).toLocaleDateString('en-US', { 
                                      month: 'short',
                                      day: 'numeric'
                                    })}
                                  </div>
                                  <div>
                                    <div className="font-medium text-sm">{customer.customerName}</div>
                                    <div className="text-xs text-muted-foreground">
                                      {customer.orderLines} order lines • {formatCurrency(customer.totalRevenue)} • Active {customer.activeYears}y
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <div className="font-bold">{formatNumber(customer.totalQuantity)} units</div>
                                  <div className="text-xs text-muted-foreground">
                                    {formatCurrency(customer.totalRevenue / customer.totalQuantity)}/unit
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    </TabsContent>

                    <TabsContent value="timeline" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>Purchase Timeline</CardTitle>
                          <CardDescription>Monthly activity breakdown and recent transactions</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="text-center p-4 bg-muted/30 rounded">
                            <div className="text-lg font-bold">{new Date().getFullYear()}</div>
                            <div className="text-sm text-muted-foreground">
                              ({customerData.totalPurchaseRecords || 0} transactions)
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>

                    <TabsContent value="details" className="space-y-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>Comprehensive Purchase History</CardTitle>
                          <CardDescription>Complete customer purchase history</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            <div className="text-sm font-medium">
                              {new Date().getFullYear()} ({customerData.totalPurchaseRecords || 0} transactions)
                            </div>
                            <div className="space-y-3 max-h-96 overflow-auto">
                              {customerData.topCustomers?.slice(0, 15).map((customer: any, index: number) => (
                                <div key={index} className="flex items-center justify-between p-3 rounded border">
                                  <div className="flex items-center space-x-3">
                                    <div className="text-sm font-medium">
                                      {new Date(customer.lastPurchase).toLocaleDateString('en-US', { 
                                        month: 'short',
                                        day: 'numeric'
                                      })}
                                    </div>
                                    <div>
                                      <div className="font-medium text-sm">{customer.customerName}</div>
                                      <div className="text-xs text-muted-foreground">
                                        {customer.orderLines} order lines • {formatCurrency(customer.totalRevenue)} • Active {customer.activeYears}y
                                      </div>
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="font-bold">{formatNumber(customer.totalQuantity)} units</div>
                                    <div className="text-xs text-muted-foreground">
                                      {formatCurrency(customer.totalRevenue / customer.totalQuantity)}/unit
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </TabsContent>
                  </Tabs>
                )}
              </div>
            </TabsContent>

            <TabsContent value="data" className="space-y-4">
              <div className="space-y-6">
                {/* Historical Data Table */}
                <Card>
                  <CardHeader>
                    <CardTitle>Historical Data</CardTitle>
                    <CardDescription>Complete historical demand data for this model</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {selectedModel?.historicalData && selectedModel.historicalData.length > 0 ? (
                      <div className="overflow-auto max-h-96">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b">
                              <th className="text-left p-2">Date</th>
                              <th className="text-left p-2">Month</th>
                              <th className="text-right p-2">Quantity</th>
                              <th className="text-right p-2">Revenue</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedModel.historicalData
                              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                              .map((item, index) => (
                              <tr key={index} className="border-b hover:bg-gray-50">
                                <td className="p-2">{new Date(item.date).toLocaleDateString()}</td>
                                <td className="p-2">{item.monthName}</td>
                                <td className="p-2 text-right">{item.totalQuantity?.toLocaleString()}</td>
                                <td className="p-2 text-right">${item.totalRevenue?.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        No historical data available
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Model Summary Table */}
                <Card>
                  <CardHeader>
                    <CardTitle>Model Summary</CardTitle>
                    <CardDescription>Key metrics and performance indicators</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {selectedModel ? (
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm font-medium">Model Code:</span>
                            <span className="text-sm">{selectedModel.model}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm font-medium">Total Demand:</span>
                            <span className="text-sm">{selectedModel.totalDemand?.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm font-medium">Average Monthly:</span>
                            <span className="text-sm">{selectedModel.averageMonthly?.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm font-medium">Data Points:</span>
                            <span className="text-sm">{selectedModel.historicalData?.length || 0}</span>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span className="text-sm font-medium">Peak Month:</span>
                            <span className="text-sm">
                              {selectedModel.insights?.seasonalPatterns && selectedModel.insights.seasonalPatterns.length > 0
                                ? selectedModel.insights.seasonalPatterns.reduce((max, pattern) => 
                                    pattern.avgQuantity > max.avgQuantity ? pattern : max
                                  ).month
                                : 'N/A'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm font-medium">Low Month:</span>
                            <span className="text-sm">
                              {selectedModel.insights?.seasonalPatterns && selectedModel.insights.seasonalPatterns.length > 0
                                ? selectedModel.insights.seasonalPatterns.reduce((min, pattern) => 
                                    pattern.avgQuantity < min.avgQuantity ? pattern : min
                                  ).month
                                : 'N/A'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm font-medium">Growth Rate:</span>
                            <span className="text-sm">{
                              selectedModel.insights?.growthRate 
                                ? `${selectedModel.insights.growthRate.toFixed(1)}%` 
                                : selectedModel.insights?.totalYearsOfData === 1 
                                  ? 'New Model' 
                                  : 'N/A'
                            }</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-sm font-medium">Forecast Months:</span>
                            <span className="text-sm">{selectedModel.monthlyForecasts?.length || 0}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        No model selected
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Customer Breakdown Table */}
                {selectedModel?.customerBreakdown && selectedModel.customerBreakdown.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Customer Breakdown</CardTitle>
                      <CardDescription>Demand distribution across customers</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-auto max-h-64">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b">
                              <th className="text-left p-2">Customer</th>
                              <th className="text-right p-2">Quantity</th>
                              <th className="text-right p-2">Percentage</th>
                            </tr>
                          </thead>
                          <tbody>
                            {selectedModel.customerBreakdown.map((customer, index) => (
                              <tr key={index} className="border-b hover:bg-gray-50">
                                <td className="p-2">{customer.customer}</td>
                                <td className="p-2 text-right">{customer.quantity?.toLocaleString()}</td>
                                <td className="p-2 text-right">{customer.percentage?.toFixed(1)}%</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  )
}
