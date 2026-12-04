'use client';

import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { API_BASE } from '@/lib/apiBase';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { X, Calendar, MapPin, User, Package } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import type { CustomerPulseFiltersState } from './types';

interface FilterOption {
  customerName?: string;
  region?: string;
  orderCount?: number;
  totalValue?: number;
  modelCode?: string;
  productName?: string;
}

interface FilterOptionsData {
  customers: FilterOption[];
  models: FilterOption[];
}

interface CustomerPulseFiltersProps {
  filters: CustomerPulseFiltersState;
  onFilterChange: (filters: Partial<CustomerPulseFiltersState>) => void;
  onClearFilters: () => void;
}

export function CustomerPulseFilters({
  filters,
  onFilterChange,
  onClearFilters,
}: CustomerPulseFiltersProps) {
  // Fetch filter options from API
  const { data: filterOptions, isLoading } = useQuery<{ data: FilterOptionsData }>({
    queryKey: ['customer-pulse-filter-options', filters.brand, filters.category, filters.region],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters.brand) params.append('brand', filters.brand);
      if (filters.category) params.append('category', filters.category);
      if (filters.region) params.append('region', filters.region);
      params.append('time_period', filters.timePeriod);

      const response = await fetch(
        `${API_BASE}/customer-pulse/filter-options?${params.toString()}`
      );
      if (!response.ok) throw new Error('Failed to fetch filter options');
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const customers = Array.isArray(filterOptions?.data?.customers) ? filterOptions.data.customers : [];
  const models = Array.isArray(filterOptions?.data?.models) ? filterOptions.data.models : [];

  // Get the selected model's ProductName for display
  const selectedModel = models.find(m => m.modelCode === filters.model);
  const modelDisplayName = selectedModel?.productName || filters.model;

  // Count active filters (excluding timePeriod, brand, category as they come from parent)
  const activeFilterCount = [
    filters.region,
    filters.customer,
    filters.model,
  ].filter(Boolean).length;

  return (
    <div className="space-y-3">
      {/* Time Period Buttons */}
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm font-medium text-muted-foreground mr-2">Period:</span>
        <div className="flex gap-2">
          {(['3m', '6m', '12m', 'all'] as const).map((period) => (
            <Button
              key={period}
              variant={filters.timePeriod === period ? 'default' : 'outline'}
              size="sm"
              onClick={() => onFilterChange({ timePeriod: period })}
              className="h-8"
            >
              {period === 'all' ? 'All Time' : period.toUpperCase()}
            </Button>
          ))}
        </div>
      </div>

      {/* Filter Dropdowns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Region Filter */}
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <Select
            value={filters.region || 'all'}
            onValueChange={(value) => onFilterChange({ region: value === 'all' ? null : value })}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder="All Regions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              <SelectItem value="AMER">AMER</SelectItem>
              <SelectItem value="EMEA">EMEA</SelectItem>
              <SelectItem value="APAC">APAC</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Customer Filter */}
        <div className="flex items-center gap-2">
          <User className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <Select
            value={filters.customer || 'all'}
            onValueChange={(value) => onFilterChange({ customer: value === 'all' ? null : value })}
            disabled={isLoading || customers.length === 0}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder={isLoading ? 'Loading...' : 'All Customers'} />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              <SelectItem value="all">All Customers</SelectItem>
              {customers.map((customer) => (
                <SelectItem
                  key={customer.customerName}
                  value={customer.customerName || ''}
                >
                  <div className="flex items-center justify-between gap-4 w-full">
                    <span className="truncate">{customer.customerName}</span>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Badge variant="secondary" className="text-xs">
                        {customer.region}
                      </Badge>
                      <span>{customer.orderCount} orders</span>
                    </div>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Model Filter */}
        <div className="flex items-center gap-2">
          <Package className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <Select
            value={filters.model || 'all'}
            onValueChange={(value) => onFilterChange({ model: value === 'all' ? null : value })}
            disabled={isLoading || models.length === 0}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder={isLoading ? 'Loading...' : 'All Models'} />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              <SelectItem value="all">All Models</SelectItem>
              {models.map((model) => (
                <SelectItem
                  key={model.modelCode}
                  value={model.modelCode || ''}
                >
                  <div className="flex flex-col gap-0.5 w-full">
                    <div className="flex items-center justify-between gap-4 w-full">
                      <span className="text-sm font-medium truncate">
                        {model.productName || model.modelCode}
                      </span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">
                        {model.orderCount} orders
                      </span>
                    </div>
                    {model.productName && model.modelCode && (
                      <span className="font-mono text-xs text-muted-foreground">
                        {model.modelCode}
                      </span>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Active Filters Display */}
      {activeFilterCount > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-muted-foreground">Active filters:</span>
          {filters.region && (
            <Badge variant="secondary" className="gap-1">
              <MapPin className="h-3 w-3" />
              {filters.region}
              <button
                onClick={() => onFilterChange({ region: null })}
                className="ml-1 hover:bg-secondary-foreground/10 rounded-full p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.customer && (
            <Badge variant="secondary" className="gap-1">
              <User className="h-3 w-3" />
              {filters.customer}
              <button
                onClick={() => onFilterChange({ customer: null })}
                className="ml-1 hover:bg-secondary-foreground/10 rounded-full p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          {filters.model && (
            <Badge variant="secondary" className="gap-1">
              <Package className="h-3 w-3" />
              <span className="truncate max-w-[200px]">{modelDisplayName}</span>
              <button
                onClick={() => onFilterChange({ model: null })}
                className="ml-1 hover:bg-secondary-foreground/10 rounded-full p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-6 px-2 text-xs"
          >
            Clear all
          </Button>
        </div>
      )}
    </div>
  );
}
