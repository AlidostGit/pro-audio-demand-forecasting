'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart3, 
  LineChart, 
  PieChart, 
  TrendingUp, 
  TrendingDown,
  Download,
  RefreshCw,
  Calendar,
  Filter
} from 'lucide-react';

const AnalyticsCharts: React.FC = () => {
  const [selectedTimeframe, setSelectedTimeframe] = useState('30d');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(false);

  const chartData = {
    forecastAccuracy: [
      { month: 'Jan', accuracy: 89.2 },
      { month: 'Feb', accuracy: 91.5 },
      { month: 'Mar', accuracy: 90.8 },
      { month: 'Apr', accuracy: 92.3 },
      { month: 'May', accuracy: 94.1 },
      { month: 'Jun', accuracy: 93.7 },
      { month: 'Jul', accuracy: 94.2 }
    ],
    categoryPerformance: [
      { category: 'Electronics', accuracy: 96.2, forecasts: 3240 },
      { category: 'Clothing', accuracy: 93.8, forecasts: 2890 },
      { category: 'Home & Garden', accuracy: 91.5, forecasts: 2156 },
      { category: 'Sports', accuracy: 89.7, forecasts: 1847 },
      { category: 'Books', accuracy: 87.3, forecasts: 1203 }
    ],
    demandTrends: [
      { period: 'Q1 2024', demand: 12500 },
      { period: 'Q2 2024', demand: 15800 },
      { period: 'Q3 2024', demand: 18200 },
      { period: 'Q4 2024', demand: 22100 },
      { period: 'Q1 2025', demand: 19800 },
      { period: 'Q2 2025', demand: 24500 }
    ]
  };

  const handleRefreshData = async () => {
    setIsLoading(true);
    // Simulate data refresh
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsLoading(false);
  };

  const handleExportChart = (chartType: string) => {
    console.log(`Exporting ${chartType} chart`);
  };

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <Select value={selectedTimeframe} onValueChange={setSelectedTimeframe}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7d">Last 7 days</SelectItem>
                <SelectItem value="30d">Last 30 days</SelectItem>
                <SelectItem value="90d">Last 90 days</SelectItem>
                <SelectItem value="1y">Last year</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center space-x-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="electronics">Electronics</SelectItem>
                <SelectItem value="clothing">Clothing</SelectItem>
                <SelectItem value="home">Home & Garden</SelectItem>
                <SelectItem value="sports">Sports</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button onClick={handleRefreshData} disabled={isLoading} variant="outline">
          {isLoading ? (
            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="mr-2 h-4 w-4" />
          )}
          Refresh Data
        </Button>
      </div>

      <Tabs defaultValue="accuracy" className="space-y-4">
        <TabsList>
          <TabsTrigger value="accuracy">Accuracy Trends</TabsTrigger>
          <TabsTrigger value="performance">Category Performance</TabsTrigger>
          <TabsTrigger value="demand">Demand Analysis</TabsTrigger>
          <TabsTrigger value="comparison">Model Comparison</TabsTrigger>
        </TabsList>

        <TabsContent value="accuracy" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center">
                  <LineChart className="mr-2 h-5 w-5" />
                  Forecast Accuracy Trends
                </CardTitle>
                <CardDescription>Monthly accuracy rates over time</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => handleExportChart('accuracy')}>
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </CardHeader>
            <CardContent>
              <div className="h-80 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
                <div className="text-center">
                  <LineChart className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500">Line Chart: Forecast Accuracy Trends</p>
                  <div className="mt-4 space-y-2">
                    {chartData.forecastAccuracy.map((item, index) => (
                      <div key={index} className="flex justify-between text-sm">
                        <span>{item.month}</span>
                        <span className="font-medium">{item.accuracy}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                  <span className="text-sm">Current Period</span>
                </div>
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-green-600">+2.1% improvement</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="flex items-center">
                  <BarChart3 className="mr-2 h-5 w-5" />
                  Category Performance Analysis
                </CardTitle>
                <CardDescription>Accuracy and volume by product category</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => handleExportChart('performance')}>
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </CardHeader>
            <CardContent>
              <div className="h-80 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
                <div className="text-center">
                  <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500">Bar Chart: Category Performance</p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {chartData.categoryPerformance.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-4 h-4 bg-blue-500 rounded" style={{ backgroundColor: `hsl(${index * 60}, 70%, 50%)` }}></div>
                      <span className="font-medium">{item.category}</span>
                    </div>
                    <div className="flex items-center space-x-4">
                      <Badge variant="outline">{item.accuracy}% accuracy</Badge>
                      <span className="text-sm text-muted-foreground">{item.forecasts.toLocaleString()} forecasts</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="demand" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center">
                    <TrendingUp className="mr-2 h-5 w-5" />
                    Demand Trends
                  </CardTitle>
                  <CardDescription>Quarterly demand analysis</CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={() => handleExportChart('demand')}>
                  <Download className="mr-2 h-4 w-4" />
                  Export
                </Button>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
                  <div className="text-center">
                    <TrendingUp className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-gray-500">Area Chart: Demand Trends</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  {chartData.demandTrends.slice(-4).map((item, index) => (
                    <div key={index} className="text-center">
                      <p className="text-sm text-muted-foreground">{item.period}</p>
                      <p className="text-lg font-semibold">{item.demand.toLocaleString()}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <PieChart className="mr-2 h-5 w-5" />
                  Seasonal Distribution
                </CardTitle>
                <CardDescription>Demand distribution by season</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
                  <div className="text-center">
                    <PieChart className="mx-auto h-8 w-8 text-gray-400 mb-2" />
                    <p className="text-gray-500">Pie Chart: Seasonal Distribution</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                    <span className="text-sm">Spring: 22%</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                    <span className="text-sm">Summer: 28%</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                    <span className="text-sm">Fall: 25%</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                    <span className="text-sm">Winter: 25%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="comparison" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Model Performance Comparison</CardTitle>
                <CardDescription>Compare accuracy across different ML models</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => handleExportChart('comparison')}>
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </CardHeader>
            <CardContent>
              <div className="h-80 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-lg">
                <div className="text-center">
                  <BarChart3 className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                  <p className="text-gray-500">Comparison Chart: Model Performance</p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border-l-4 border-green-500">
                  <div>
                    <p className="font-medium">LSTM Neural Network</p>
                    <p className="text-sm text-muted-foreground">Deep learning model</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-green-600">94.2%</p>
                    <div className="flex items-center text-sm text-green-600">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      Best performer
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border-l-4 border-blue-500">
                  <div>
                    <p className="font-medium">Random Forest</p>
                    <p className="text-sm text-muted-foreground">Ensemble learning</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-blue-600">89.7%</p>
                    <p className="text-sm text-muted-foreground">Stable performance</p>
                  </div>
                </div>
                
                <div className="flex items-center justify-between p-3 bg-orange-50 rounded-lg border-l-4 border-orange-500">
                  <div>
                    <p className="font-medium">ARIMA</p>
                    <p className="text-sm text-muted-foreground">Time series analysis</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-semibold text-orange-600">87.3%</p>
                    <div className="flex items-center text-sm text-orange-600">
                      <TrendingDown className="h-3 w-3 mr-1" />
                      Needs improvement
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AnalyticsCharts;
