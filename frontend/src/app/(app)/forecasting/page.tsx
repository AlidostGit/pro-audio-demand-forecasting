'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth/auth-provider';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Database,
  AlertCircle,
} from 'lucide-react';
import { apiService } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { API_BASE } from '@/lib/apiBase';

export default function ForecastingPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { toast } = useToast();

  // All state hooks declared first, always in same order
  const [isRunningForecast, setIsRunningForecast] = useState(false);
  const [lastForecastResult, setLastForecastResult] = useState<{
    success: boolean;
    output_file: string;
    message: string;
    execution_id?: string;
  } | null>(null);
  const [currentExecutionId, setCurrentExecutionId] = useState<string | null>(null);
  const [forecastProgress, setForecastProgress] = useState<{
    percent_complete: number;
    skus_done: number;
    skus_remaining: number;
    estimated_finish_time: string;
    is_complete: boolean;
  } | null>(null);
  const [lastRunDate, setLastRunDate] = useState<string | null>(null);
  const [skuLimit, setSkuLimit] = useState<string>(''); // Empty = no limit (full production)

  // Permission check
  useEffect(() => {
    if (!hasPermission('forecast.run')) {
      router.push('/dashboard');
    }
  }, [hasPermission, router]);

  // Fetch last forecast run date on mount
  useEffect(() => {
    const fetchLastRun = async () => {
      try {
        const response = await apiService.getLastForecastRun();
        if (response.success && response.last_run_date) {
          setLastRunDate(response.last_run_date);
        }
      } catch (error) {
        console.error('Error fetching last forecast run:', error);
      }
    };
    fetchLastRun();
  }, []);

  // Poll for forecast progress
  useEffect(() => {
    if (!currentExecutionId) return;

    const pollProgress = async () => {
      try {
        const response = await fetch(`${API_BASE}/forecast/progress/${currentExecutionId}`);
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setForecastProgress({
              percent_complete: data.percent_complete || 0,
              skus_done: data.skus_done || 0,
              skus_remaining: data.skus_remaining || 0,
              estimated_finish_time: data.estimated_finish_time || '',
              is_complete: data.is_complete || false,
            });

            // Stop polling when complete
            if (data.is_complete) {
              setIsRunningForecast(false);
              setCurrentExecutionId(null);
              toast({
                title: "Forecast Complete",
                description: `Processed ${data.skus_done} SKUs successfully`,
              });
            }
          }
        }
      } catch (error) {
        console.error('Error polling progress:', error);
      }
    };

    // Poll immediately, then every 10 seconds
    pollProgress();
    const interval = setInterval(pollProgress, 10000);

    return () => clearInterval(interval);
  }, [currentExecutionId, toast]);

  // Run forecast function
  const runProductionForecast = async () => {
    try {
      setIsRunningForecast(true);
      setForecastProgress(null); // Reset progress
      
      const limitValue = skuLimit.trim() ? parseInt(skuLimit, 10) : undefined;
      const isTestRun = limitValue !== undefined;
      
      toast({
        title: isTestRun ? "Starting Test Forecast" : "Starting Production Forecast",
        description: isTestRun 
          ? `Testing with ${limitValue} SKUs...` 
          : "Running forecast with current threshold configuration...",
      });

      const result = await apiService.runForecast({
        limit: limitValue,
        test_parse: false, // Production mode
      });
      
      console.log('Forecast started - execution_id:', result.execution_id);
      setLastForecastResult(result);

      // Start polling if we got an execution_id
      if (result.success && result.execution_id) {
        console.log('Starting progress polling for:', result.execution_id);
        setCurrentExecutionId(result.execution_id);
      } else {
        // If no execution_id, just mark as complete
        console.warn('No execution_id received from backend');
        setIsRunningForecast(false);
        toast({
          title: "Forecast Complete",
          description: result.message || "Production forecast completed successfully",
        });
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to run forecast';
      setLastForecastResult({
        success: false,
        output_file: '',
        message: errorMessage
      });
      
      toast({
        title: "Forecast Error",
        description: errorMessage,
        variant: "destructive",
      });
      setIsRunningForecast(false);
    }
  };

  // Early return AFTER all hooks
  if (!hasPermission('forecast.run')) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
          <p className="text-muted-foreground">You don't have permission to access the forecasting module.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-4">
            Demand Forecasting
          </h1>
          <p className="text-lg text-muted-foreground">
            Forecast scheduled to run every Sunday
          </p>
          {lastRunDate && (
            <p className="text-sm text-muted-foreground mt-2">
              Last run: {new Date(lastRunDate).toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric'
              })}
            </p>
          )}
        </div>

        {/* Production Forecast */}
        <Card className="shadow-lg bg-card border-border">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-primary">
              Production Forecast
            </CardTitle>
            <CardDescription>
              Database-only forecasting with unified quality thresholds.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* SKU Limit Input */}
            <div className="space-y-2">
              <Label htmlFor="sku-limit" className="text-sm font-medium">
                SKU Limit (optional)
              </Label>
              <Input
                id="sku-limit"
                type="number"
                min="1"
                placeholder="Leave empty for full production run (all SKUs)"
                value={skuLimit}
                onChange={(e) => setSkuLimit(e.target.value)}
                disabled={isRunningForecast}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">
                Enter a number (e.g., 100) to test with limited SKUs, or leave empty to process all active SKUs
              </p>
            </div>

            <Button 
              onClick={runProductionForecast}
              disabled={isRunningForecast}
              className="w-full bg-green-600 hover:bg-green-700 text-white py-3 text-lg font-medium"
              size="lg"
            >
              {isRunningForecast ? (
                <>
                  <Database className="mr-2 h-5 w-5 animate-pulse" />
                  Running Forecast...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-5 w-5" />
                  {skuLimit.trim() ? `Run Test (${skuLimit} SKUs)` : 'Run Production Forecast'}
                </>
              )}
            </Button>

            {/* Progress Display */}
            {isRunningForecast && forecastProgress && (
              <div className="mt-6 space-y-3">
                <div className="flex justify-between text-sm text-muted-foreground">
                  <span>Progress: {forecastProgress.percent_complete.toFixed(1)}%</span>
                  <span>{forecastProgress.skus_done} / {forecastProgress.skus_done + forecastProgress.skus_remaining} SKUs</span>
                </div>
                
                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div 
                    className="bg-green-600 h-full transition-all duration-500 ease-out"
                    style={{ width: `${forecastProgress.percent_complete}%` }}
                  />
                </div>
                
                {forecastProgress.estimated_finish_time && (
                  <div className="text-sm text-muted-foreground text-center">
                    Estimated completion: {new Date(forecastProgress.estimated_finish_time).toLocaleTimeString()}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}