'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { RefreshCw, Users } from 'lucide-react';
import { CustomerPulseFilters } from './customer-pulse-filters';
import { OrderFulfillmentAnalysisTab } from './order-fulfillment-analysis-tab';
import { PurchaseAnalysisTab } from './purchase-analysis-tab';
import type { CustomerPulseFiltersState } from './types';

export type { CustomerPulseFiltersState };

interface CustomerPulseCardProps {
  brand?: string;
  category?: string;
}

export function CustomerPulseCard({ brand, category }: CustomerPulseCardProps) {
  const [activeTab, setActiveTab] = useState<'fulfillment' | 'purchase'>('fulfillment');
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Local filters state (synced with global dashboard filters)
  const [filters, setFilters] = useState<CustomerPulseFiltersState>({
    timePeriod: '12m',
    brand: brand || null,
    category: category || null,
    region: null,
    customer: null,
    model: null,
  });

  // Sync global brand and category filters with local state
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      brand: brand || null,
      category: category || null,
    }));
  }, [brand, category]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setLastRefresh(new Date());
    // The refresh will be handled by child components via lastRefresh prop
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  const handleFilterChange = (newFilters: Partial<CustomerPulseFiltersState>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const handleClearFilters = () => {
    setFilters({
      timePeriod: '12m',
      brand: brand || null,
      category: category || null,
      region: null,
      customer: null,
      model: null,
    });
  };

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-xl">Customer Pulse</CardTitle>
            </div>
            <CardDescription>
              Order fulfillment performance and purchase analysis by customer
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Filters Section */}
        <div className="pt-4">
          <CustomerPulseFilters
            filters={filters}
            onFilterChange={handleFilterChange}
            onClearFilters={handleClearFilters}
          />
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'fulfillment' | 'purchase')}>
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="fulfillment" className="text-sm">
              Order Fulfillment Analysis
            </TabsTrigger>
            <TabsTrigger value="purchase" className="text-sm">
              Purchase Analysis
            </TabsTrigger>
          </TabsList>

          <TabsContent value="fulfillment" className="space-y-6">
            <OrderFulfillmentAnalysisTab
              filters={filters}
              lastRefresh={lastRefresh}
            />
          </TabsContent>

          <TabsContent value="purchase" className="space-y-6">
            <PurchaseAnalysisTab
              filters={filters}
              lastRefresh={lastRefresh}
            />
          </TabsContent>
        </Tabs>

        {/* Last Updated Footer */}
        <div className="mt-6 pt-4 border-t text-xs text-muted-foreground text-right">
          Last updated: {lastRefresh.toLocaleTimeString()}
        </div>
      </CardContent>
    </Card>
  );
}
