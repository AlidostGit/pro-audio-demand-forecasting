/**
 * Enhanced Demand Forecast Engine V8.5.8 Data Integrity Alert Component
 * Displays critical data contamination warnings
 */
import React from 'react';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertTriangle, Database, Shield, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface DataIntegrityAlertProps {
  onRefresh?: () => void;
}

export default function DataIntegrityAlert({ onRefresh }: DataIntegrityAlertProps) {
  return (
    <Alert className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/50 mb-6">
      <AlertTriangle className="h-5 w-5 text-amber-600" />
      <AlertTitle className="text-amber-800 dark:text-amber-400 flex items-center gap-2">
        <Shield className="h-4 w-4" />
        Data Integrity Alert - Enhanced Demand Forecast Engine V8.5.8
        <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-300">
          CRITICAL
        </Badge>
      </AlertTitle>
      <AlertDescription className="text-amber-700 dark:text-amber-300 mt-2">
        <div className="space-y-2">
          <p className="font-semibold">
            Review input data quality before relying on forecasts.
          </p>
          <div className="text-sm">
            <p>Invalid or test orders can distort sales totals and forecasts.</p>
          </div>
          <div className="flex items-center gap-2 mt-3">
            <Database className="h-4 w-4" />
            <span className="text-xs font-medium">
              Review source data and refresh the dashboard after correcting any issues.
            </span>
            {onRefresh && (
              <Button 
                onClick={onRefresh} 
                size="sm" 
                variant="outline" 
                className="ml-auto border-amber-300 text-amber-800 hover:bg-amber-100"
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Refresh Clean Data
              </Button>
            )}
          </div>
        </div>
      </AlertDescription>
    </Alert>
  );
}