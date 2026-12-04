'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { 
  Filter, 
  Calendar as CalendarIcon, 
  Search, 
  RefreshCw, 
  Save,
  Download,
  Upload,
  Trash2,
  Plus,
  Settings
} from 'lucide-react';
import { format } from 'date-fns';

interface FilterState {
  dateRange: {
    from: Date | undefined;
    to: Date | undefined;
  };
  categories: string[];
  accuracy: [number, number];
  models: string[];
  status: string[];
  regions: string[];
  searchTerm: string;
  customFilters: Array<{
    id: string;
    field: string;
    operator: string;
    value: string;
  }>;
}

const AnalyticsFilters: React.FC = () => {
  const [filters, setFilters] = useState<FilterState>({
    dateRange: { from: undefined, to: undefined },
    categories: [],
    accuracy: [80, 100],
    models: [],
    status: [],
    regions: [],
    searchTerm: '',
    customFilters: []
  });

  const [savedFilters] = useState([
    { id: '1', name: 'High Accuracy Models', description: 'Models with >95% accuracy', count: 3 },
    { id: '2', name: 'Recent Forecasts', description: 'Last 30 days forecasts', count: 1247 },
    { id: '3', name: 'Electronics Category', description: 'Electronics-specific analysis', count: 567 },
    { id: '4', name: 'Quarterly Review', description: 'Q3 2025 performance data', count: 89 }
  ]);

  const availableCategories = [
    'Electronics', 'Clothing', 'Home & Garden', 'Sports', 'Books', 
    'Automotive', 'Health & Beauty', 'Toys & Games'
  ];

  const availableModels = [
    'LSTM Neural Network', 'Random Forest', 'ARIMA', 'Neural Network',
    'Decision Tree', 'Linear Regression', 'Support Vector Machine'
  ];

  const availableRegions = [
    'North America', 'Europe', 'Asia Pacific', 'Latin America', 
    'Middle East', 'Africa'
  ];

  const statusOptions = [
    'Active', 'Inactive', 'Training', 'Deployed', 'Error', 'Scheduled'
  ];

  const handleCategoryChange = (category: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      categories: checked 
        ? [...prev.categories, category]
        : prev.categories.filter(c => c !== category)
    }));
  };

  const handleModelChange = (model: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      models: checked 
        ? [...prev.models, model]
        : prev.models.filter(m => m !== model)
    }));
  };

  const handleStatusChange = (status: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      status: checked 
        ? [...prev.status, status]
        : prev.status.filter(s => s !== status)
    }));
  };

  const handleRegionChange = (region: string, checked: boolean) => {
    setFilters(prev => ({
      ...prev,
      regions: checked 
        ? [...prev.regions, region]
        : prev.regions.filter(r => r !== region)
    }));
  };

  const addCustomFilter = () => {
    const newFilter = {
      id: Date.now().toString(),
      field: '',
      operator: 'equals',
      value: ''
    };
    setFilters(prev => ({
      ...prev,
      customFilters: [...prev.customFilters, newFilter]
    }));
  };

  const removeCustomFilter = (id: string) => {
    setFilters(prev => ({
      ...prev,
      customFilters: prev.customFilters.filter(f => f.id !== id)
    }));
  };

  const updateCustomFilter = (id: string, field: string, value: string) => {
    setFilters(prev => ({
      ...prev,
      customFilters: prev.customFilters.map(f => 
        f.id === id ? { ...f, [field]: value } : f
      )
    }));
  };

  const clearAllFilters = () => {
    setFilters({
      dateRange: { from: undefined, to: undefined },
      categories: [],
      accuracy: [80, 100],
      models: [],
      status: [],
      regions: [],
      searchTerm: '',
      customFilters: []
    });
  };

  const saveFilterSet = () => {
    console.log('Saving filter set:', filters);
  };

  const applyFilters = () => {
    console.log('Applying filters:', filters);
  };

  const exportFilteredData = () => {
    console.log('Exporting filtered data');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Advanced Filters</h2>
          <p className="text-muted-foreground">Configure detailed filters for analytics data</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={clearAllFilters}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Clear All
          </Button>
          <Button variant="outline" onClick={saveFilterSet}>
            <Save className="mr-2 h-4 w-4" />
            Save Filters
          </Button>
          <Button onClick={applyFilters}>
            <Filter className="mr-2 h-4 w-4" />
            Apply Filters
          </Button>
        </div>
      </div>

      <Tabs defaultValue="basic" className="space-y-4">
        <TabsList>
          <TabsTrigger value="basic">Basic Filters</TabsTrigger>
          <TabsTrigger value="advanced">Advanced</TabsTrigger>
          <TabsTrigger value="custom">Custom Rules</TabsTrigger>
          <TabsTrigger value="saved">Saved Filters</TabsTrigger>
        </TabsList>

        <TabsContent value="basic" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Search and Date Range */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Search className="mr-2 h-4 w-4" />
                  Search & Date Range
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="search">Search Term</Label>
                  <Input
                    id="search"
                    placeholder="Search forecasts, categories, models..."
                    value={filters.searchTerm}
                    onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Date Range</Label>
                  <div className="flex space-x-2">
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {filters.dateRange.from ? (
                            filters.dateRange.to ? (
                              <>
                                {format(filters.dateRange.from, "LLL dd, y")} -{" "}
                                {format(filters.dateRange.to, "LLL dd, y")}
                              </>
                            ) : (
                              format(filters.dateRange.from, "LLL dd, y")
                            )
                          ) : (
                            <span>Pick a date range</span>
                          )}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          initialFocus
                          mode="range"
                          defaultMonth={filters.dateRange.from}
                          selected={filters.dateRange}
                          onSelect={(range) => setFilters(prev => ({ 
                            ...prev, 
                            dateRange: {
                              from: range?.from,
                              to: range?.to
                            }
                          }))}
                          numberOfMonths={2}
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Accuracy Range: {filters.accuracy[0]}% - {filters.accuracy[1]}%</Label>
                  <Slider
                    value={filters.accuracy}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, accuracy: value as [number, number] }))}
                    max={100}
                    min={0}
                    step={1}
                    className="w-full"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Categories */}
            <Card>
              <CardHeader>
                <CardTitle>Product Categories</CardTitle>
                <CardDescription>Filter by product categories</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {availableCategories.map((category) => (
                    <div key={category} className="flex items-center space-x-2">
                      <Checkbox
                        id={`category-${category}`}
                        checked={filters.categories.includes(category)}
                        onCheckedChange={(checked) => handleCategoryChange(category, checked as boolean)}
                      />
                      <Label htmlFor={`category-${category}`} className="text-sm font-normal">
                        {category}
                      </Label>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-1">
                  {filters.categories.map((category) => (
                    <Badge key={category} variant="secondary" className="text-xs">
                      {category}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Models */}
            <Card>
              <CardHeader>
                <CardTitle>ML Models</CardTitle>
                <CardDescription>Filter by machine learning models</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {availableModels.map((model) => (
                    <div key={model} className="flex items-center space-x-2">
                      <Checkbox
                        id={`model-${model}`}
                        checked={filters.models.includes(model)}
                        onCheckedChange={(checked) => handleModelChange(model, checked as boolean)}
                      />
                      <Label htmlFor={`model-${model}`} className="text-sm font-normal">
                        {model}
                      </Label>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-1">
                  {filters.models.map((model) => (
                    <Badge key={model} variant="secondary" className="text-xs">
                      {model}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Status and Regions */}
            <Card>
              <CardHeader>
                <CardTitle>Status & Regions</CardTitle>
                <CardDescription>Filter by status and geographical regions</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Status</Label>
                  <div className="mt-2 space-y-2">
                    {statusOptions.map((status) => (
                      <div key={status} className="flex items-center space-x-2">
                        <Checkbox
                          id={`status-${status}`}
                          checked={filters.status.includes(status)}
                          onCheckedChange={(checked) => handleStatusChange(status, checked as boolean)}
                        />
                        <Label htmlFor={`status-${status}`} className="text-sm font-normal">
                          {status}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium">Regions</Label>
                  <div className="mt-2 space-y-2">
                    {availableRegions.map((region) => (
                      <div key={region} className="flex items-center space-x-2">
                        <Checkbox
                          id={`region-${region}`}
                          checked={filters.regions.includes(region)}
                          onCheckedChange={(checked) => handleRegionChange(region, checked as boolean)}
                        />
                        <Label htmlFor={`region-${region}`} className="text-sm font-normal">
                          {region}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="advanced" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Advanced Filter Options</CardTitle>
              <CardDescription>Configure advanced filtering parameters</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Include Outliers</Label>
                      <p className="text-sm text-muted-foreground">Include statistical outliers in results</p>
                    </div>
                    <Switch />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Real-time Data</Label>
                      <p className="text-sm text-muted-foreground">Include real-time streaming data</p>
                    </div>
                    <Switch defaultChecked />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Seasonal Adjustment</Label>
                      <p className="text-sm text-muted-foreground">Apply seasonal data adjustments</p>
                    </div>
                    <Switch defaultChecked />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="confidence-level">Confidence Level</Label>
                    <Select defaultValue="95">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="90">90%</SelectItem>
                        <SelectItem value="95">95%</SelectItem>
                        <SelectItem value="99">99%</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="aggregation">Data Aggregation</Label>
                    <Select defaultValue="daily">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="weekly">Weekly</SelectItem>
                        <SelectItem value="monthly">Monthly</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="smoothing">Data Smoothing</Label>
                    <Select defaultValue="none">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        <SelectItem value="moving-average">Moving Average</SelectItem>
                        <SelectItem value="exponential">Exponential Smoothing</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="custom" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Custom Filter Rules</CardTitle>
                <CardDescription>Create custom filtering rules with specific conditions</CardDescription>
              </div>
              <Button onClick={addCustomFilter} size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Add Rule
              </Button>
            </CardHeader>
            <CardContent>
              {filters.customFilters.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Settings className="mx-auto h-12 w-12 mb-4 opacity-50" />
                  <p>No custom rules defined</p>
                  <p className="text-sm">Click "Add Rule" to create your first custom filter</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filters.customFilters.map((filter, index) => (
                    <div key={filter.id} className="flex items-center space-x-4 p-4 border rounded-lg">
                      <Select
                        value={filter.field}
                        onValueChange={(value) => updateCustomFilter(filter.id, 'field', value)}
                      >
                        <SelectTrigger className="w-40">
                          <SelectValue placeholder="Field" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="accuracy">Accuracy</SelectItem>
                          <SelectItem value="volume">Volume</SelectItem>
                          <SelectItem value="category">Category</SelectItem>
                          <SelectItem value="date">Date</SelectItem>
                          <SelectItem value="model">Model</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select
                        value={filter.operator}
                        onValueChange={(value) => updateCustomFilter(filter.id, 'operator', value)}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="equals">Equals</SelectItem>
                          <SelectItem value="not-equals">Not Equals</SelectItem>
                          <SelectItem value="greater-than">Greater Than</SelectItem>
                          <SelectItem value="less-than">Less Than</SelectItem>
                          <SelectItem value="contains">Contains</SelectItem>
                        </SelectContent>
                      </Select>

                      <Input
                        placeholder="Value"
                        value={filter.value}
                        onChange={(e) => updateCustomFilter(filter.id, 'value', e.target.value)}
                        className="flex-1"
                      />

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => removeCustomFilter(filter.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="saved" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Saved Filter Sets</CardTitle>
              <CardDescription>Manage and apply saved filter configurations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {savedFilters.map((filter) => (
                  <div key={filter.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                    <div className="space-y-1">
                      <p className="font-medium">{filter.name}</p>
                      <p className="text-sm text-muted-foreground">{filter.description}</p>
                      <Badge variant="outline" className="text-xs">
                        {filter.count} results
                      </Badge>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" size="sm">
                        <Download className="mr-2 h-4 w-4" />
                        Load
                      </Button>
                      <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Export Options */}
      <Card>
        <CardHeader>
          <CardTitle>Export Filtered Data</CardTitle>
          <CardDescription>Export the filtered dataset in various formats</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex space-x-4">
            <Button variant="outline" onClick={exportFilteredData}>
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
            <Button variant="outline" onClick={exportFilteredData}>
              <Download className="mr-2 h-4 w-4" />
              Export Excel
            </Button>
            <Button variant="outline" onClick={exportFilteredData}>
              <Download className="mr-2 h-4 w-4" />
              Export JSON
            </Button>
            <Button variant="outline">
              <Upload className="mr-2 h-4 w-4" />
              Import Filters
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsFilters;
