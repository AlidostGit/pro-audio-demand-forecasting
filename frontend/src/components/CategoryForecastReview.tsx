import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
 BarChart, 
 Bar, 
 XAxis, 
 YAxis, 
 CartesianGrid, 
 Tooltip, 
 ResponsiveContainer,
 LineChart,
 Line
} from 'recharts';

interface CategoryForecast {
 sku: string;
 materialName: string;
 l1Category: string;
 l2Category: string;
 l3Category: string;
 categoryLevel: string;
 categoryConfidence: string;
 similarProducts: number;
 monthlyForecast: number[];
 totalForecast: number;
 method: string;
 recommendations: string[];
 humanApproved?: boolean;
 humanAdjusted?: boolean;
 adjustedForecast?: number[];
}

interface CategoryBasedForecastReview {
 categoryForecasts: CategoryForecast[];
 onApprove: (sku: string) => void;
 onAdjust: (sku: string, adjustedForecast: number[]) => void;
 onReject: (sku: string, reason: string) => void;
}

const CategoryBasedForecastReview: React.FC<CategoryBasedForecastReview> = ({
 categoryForecasts,
 onApprove,
 onAdjust,
 onReject
}) => {
 const [selectedSku, setSelectedSku] = useState<string | null>(null);
 const [adjustmentMode, setAdjustmentMode] = useState<string | null>(null);
 const [adjustedValues, setAdjustedValues] = useState<number[]>([]);

 const monthNames = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul'];

 const getConfidenceColor = (confidence: string) => {
 switch (confidence) {
 case 'High': return 'bg-green-100 text-green-800';
 case 'Medium': return 'bg-yellow-100 text-yellow-800';
 case 'Low': return 'bg-red-100 text-red-800';
 default: return 'bg-gray-100 text-gray-800';
 }
 };

 const getCategoryLevelColor = (level: string) => {
 switch (level) {
 case 'L3': return 'bg-blue-100 text-blue-800';
 case 'L2': return 'bg-purple-100 text-purple-800';
 case 'L1': return 'bg-indigo-100 text-indigo-800';
 default: return 'bg-gray-100 text-gray-800';
 }
 };

 const handleAdjustmentSubmit = (sku: string) => {
 if (adjustedValues.length === 12) {
 onAdjust(sku, adjustedValues);
 setAdjustmentMode(null);
 setAdjustedValues([]);
 }
 };

 const startAdjustment = (forecast: CategoryForecast) => {
 setAdjustmentMode(forecast.sku);
 setAdjustedValues([...forecast.monthlyForecast]);
 };

 const updateAdjustedValue = (index: number, value: number) => {
 const newValues = [...adjustedValues];
 newValues[index] = Math.max(0, value);
 setAdjustedValues(newValues);
 };

 const prepareForecastData = (forecast: CategoryForecast) => {
 const dataToUse = adjustmentMode === forecast.sku ? adjustedValues : forecast.monthlyForecast;
 return monthNames.map((month, index) => ({
 month,
 forecast: dataToUse[index] || 0,
 original: forecast.monthlyForecast[index] || 0
 }));
 };

 return (
 <div className="space-y-6">
 <div className="mb-6">
 <h2 className="text-2xl font-bold mb-2">Category-Based New Product Forecasts</h2>
 <p className="text-gray-600">
 Review and verify forecasts generated using similar product categories (L1/L2/L3 hierarchy)
 </p>
 </div>

 {/* Summary Stats */}
 <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
 <Card>
 <CardContent className="p-4">
 <div className="text-2xl font-bold">{categoryForecasts.length}</div>
 <div className="text-sm text-gray-600">New Products</div>
 </CardContent>
 </Card>
 <Card>
 <CardContent className="p-4">
 <div className="text-2xl font-bold text-green-600">
 {categoryForecasts.filter(f => f.categoryConfidence === 'High').length}
 </div>
 <div className="text-sm text-gray-600">High Confidence</div>
 </CardContent>
 </Card>
 <Card>
 <CardContent className="p-4">
 <div className="text-2xl font-bold text-yellow-600">
 {categoryForecasts.filter(f => f.categoryConfidence === 'Medium').length}
 </div>
 <div className="text-sm text-gray-600">Medium Confidence</div>
 </CardContent>
 </Card>
 <Card>
 <CardContent className="p-4">
 <div className="text-2xl font-bold">
 {categoryForecasts.reduce((sum, f) => sum + f.similarProducts, 0)}
 </div>
 <div className="text-sm text-gray-600">Similar Products Analyzed</div>
 </CardContent>
 </Card>
 </div>

 {/* Forecast Cards */}
 <div className="space-y-4">
 {categoryForecasts.map((forecast) => (
 <Card key={forecast.sku} className="border-l-4 border-l-blue-500">
 <CardHeader>
 <div className="flex justify-between items-start">
 <div>
 <CardTitle className="text-lg">{forecast.sku}</CardTitle>
 <p className="text-sm text-gray-600">{forecast.materialName}</p>
 </div>
 <div className="flex gap-2">
 <Badge className={getConfidenceColor(forecast.categoryConfidence)}>
 {forecast.categoryConfidence} Confidence
 </Badge>
 <Badge className={getCategoryLevelColor(forecast.categoryLevel)}>
 {forecast.categoryLevel} Category
 </Badge>
 </div>
 </div>
 </CardHeader>
 <CardContent>
 {/* Category Hierarchy */}
 <div className="mb-4 p-3 bg-gray-50 rounded-lg">
 <h4 className="font-semibold mb-2">Category Hierarchy</h4>
 <div className="flex items-center space-x-2 text-sm">
 <span className="px-2 py-1 bg-white rounded">{forecast.l1Category}</span>
 <span>→</span>
 <span className="px-2 py-1 bg-white rounded">{forecast.l2Category}</span>
 <span>→</span>
 <span className="px-2 py-1 bg-white rounded">{forecast.l3Category}</span>
 </div>
 <p className="text-xs text-gray-600 mt-2">
 Based on {forecast.similarProducts} similar products | Method: {forecast.method}
 </p>
 </div>

 {/* Forecast Visualization */}
 <div className="mb-4">
 <h4 className="font-semibold mb-2">Monthly Forecast</h4>
 <div className="h-64">
 <ResponsiveContainer width="100%" height="100%">
 <BarChart data={prepareForecastData(forecast)}>
 <CartesianGrid strokeDasharray="3 3" />
 <XAxis dataKey="month" />
 <YAxis />
 <Tooltip />
 <Bar 
 dataKey="forecast" 
 fill={adjustmentMode === forecast.sku ? "#f59e0b" : "#3b82f6"}
 name={adjustmentMode === forecast.sku ? "Adjusted" : "Category Forecast"}
 />
 {adjustmentMode === forecast.sku && (
 <Bar dataKey="original" fill="#e5e7eb" name="Original" />
 )}
 </BarChart>
 </ResponsiveContainer>
 </div>
 <div className="text-center mt-2">
 <span className="text-lg font-semibold">
 Total Annual Forecast: {
 adjustmentMode === forecast.sku 
 ? adjustedValues.reduce((sum, val) => sum + val, 0)
 : forecast.totalForecast
 } units
 </span>
 </div>
 </div>

 {/* Manual Adjustment Interface */}
 {adjustmentMode === forecast.sku && (
 <div className="mb-4 p-4 border rounded-lg bg-yellow-50">
 <h4 className="font-semibold mb-3">Adjust Monthly Forecasts</h4>
 <div className="grid grid-cols-6 gap-2 mb-4">
 {monthNames.map((month, index) => (
 <div key={month} className="text-center">
 <label className="text-xs text-gray-600 block">{month}</label>
 <input
 type="number"
 min="0"
 value={adjustedValues[index] || 0}
 onChange={(e) => updateAdjustedValue(index, parseInt(e.target.value) || 0)}
 className="w-full text-center border rounded px-1 py-1 text-sm"
 />
 </div>
 ))}
 </div>
 <div className="flex gap-2">
 <Button 
 onClick={() => handleAdjustmentSubmit(forecast.sku)}
 className="bg-green-600 hover:bg-green-700"
 >
 Save Adjustments
 </Button>
 <Button 
 variant="outline" 
 onClick={() => setAdjustmentMode(null)}
 >
 Cancel
 </Button>
 </div>
 </div>
 )}

 {/* Recommendations */}
 {forecast.recommendations.length > 0 && (
 <div className="mb-4">
 <h4 className="font-semibold mb-2">AI Recommendations</h4>
 <div className="space-y-1">
 {forecast.recommendations.map((rec, index) => (
 <Alert key={index} className="py-2">
 <AlertDescription className="text-sm">{rec}</AlertDescription>
 </Alert>
 ))}
 </div>
 </div>
 )}

 {/* Action Buttons */}
 <div className="flex gap-2 pt-4 border-t">
 <Button 
 onClick={() => onApprove(forecast.sku)}
 className="bg-green-600 hover:bg-green-700"
 disabled={forecast.humanApproved}
 >
 {forecast.humanApproved ? '[VERIFIED] Approved' : 'Approve Forecast'}
 </Button>
 <Button 
 variant="outline"
 onClick={() => startAdjustment(forecast)}
 disabled={adjustmentMode === forecast.sku}
 >
 Adjust Forecast
 </Button>
 <Button 
 variant="destructive"
 onClick={() => onReject(forecast.sku, 'Manual review required')}
 >
 Reject & Manual Review
 </Button>
 </div>

 {forecast.humanAdjusted && (
 <div className="mt-2 p-2 bg-blue-50 rounded text-sm text-blue-800">
 [VERIFIED] Forecast has been manually adjusted and approved
 </div>
 )}
 </CardContent>
 </Card>
 ))}
 </div>

 {/* Usage Instructions */}
 <Card className="bg-blue-50">
 <CardHeader>
 <CardTitle className="text-lg">How Category-Based Forecasting Works</CardTitle>
 </CardHeader>
 <CardContent>
 <div className="space-y-2 text-sm">
 <p><strong>L3 (Most Specific):</strong> Uses exact sub-category patterns (e.g., "Gaming Tablets")</p>
 <p><strong>L2 (Mid-Level):</strong> Falls back to broader category (e.g., "Tablets")</p>
 <p><strong>L1 (Broadest):</strong> Uses top-level category averages (e.g., "Electronics")</p>
 <p><strong>Confidence:</strong> Based on number of similar products and data quality</p>
 <p className="mt-3 p-2 bg-white rounded border-l-4 border-blue-500">
 <strong>Tip:</strong> High confidence forecasts from L3 categories are usually the most accurate. 
 Always review and adjust based on market knowledge and business strategy.
 </p>
 </div>
 </CardContent>
 </Card>
 </div>
 );
};

export default CategoryBasedForecastReview;
