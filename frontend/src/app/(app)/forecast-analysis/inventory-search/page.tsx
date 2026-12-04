'use client';

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { extendedApiService } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Search, Download, Package, DollarSign, Warehouse, AlertCircle, RefreshCw } from 'lucide-react';

interface InventoryItem {
  sku: string;
  description: string;
  product_type: string;
  brand: string;
  warehouse: string;
  on_hand_qty: number;
  reserved_qty: number;
  available_qty: number;
  on_order: number;
  lifecycle: string;
  net: number;
  snapshot_time: string;
}

export default function InventorySearchPage() {
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [lifecycle, setLifecycle] = useState('All');
  const [warehouse, setWarehouse] = useState('All');
  const [productType, setProductType] = useState('All');
  
  // Pagination states
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  
  // Sorting states
  const [sortBy, setSortBy] = useState('on_hand');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Fetch filter options
  const { data: filterOptions } = useQuery({
    queryKey: ['inventoryFilters'],
    queryFn: () => extendedApiService.getInventoryFilters(),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Fetch search results
  const { data: searchData, isLoading: searchLoading, refetch } = useQuery({
    queryKey: ['inventorySearch', searchTerm, lifecycle, warehouse, productType, sortBy, sortOrder, page, pageSize],
    queryFn: () => extendedApiService.searchInventory({
      search: searchTerm,
      lifecycle,
      warehouse,
      product_type: productType,
      sort_by: sortBy,
      sort_order: sortOrder,
      page,
      page_size: pageSize,
    }),
    enabled: searchTerm.length > 0, // Only run query when user has entered a search term
    staleTime: 30 * 1000, // 30 seconds
  });

  // Reset to first page when filters change
  useEffect(() => {
    setPage(1);
  }, [searchTerm, lifecycle, warehouse, productType, sortBy, sortOrder]);

  // Handle search
  const handleSearch = () => {
    setSearchTerm(searchInput);
  };

  // Handle sort
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  // Get lifecycle badge color
  const getLifecycleBadgeColor = (lifecycle: string) => {
    switch (lifecycle?.toUpperCase()) {
      case 'CURRENT':
      case 'ACTIVE':
        return 'bg-green-500/20 text-green-700 border-green-500/30';
      case 'PHASE OUT':
      case 'PHASEOUT':
        return 'bg-yellow-500/20 text-yellow-700 border-yellow-500/30';
      case 'DISCONTINUED':
      case 'OBSOLETE':
        return 'bg-red-500/20 text-red-700 border-red-500/30';
      case 'NEW':
        return 'bg-blue-500/20 text-blue-700 border-blue-500/30';
      default:
        return 'bg-gray-500/20 text-gray-700 border-gray-500/30';
    }
  };

  // Export to CSV
  const handleExportCSV = async () => {
    try {
      // Fetch ALL results for export (use empty string to get everything)
      const allData = await extendedApiService.searchInventory({
        search: searchTerm || '',
        lifecycle,
        warehouse,
        product_type: productType,
        sort_by: sortBy,
        sort_order: sortOrder,
        page: 1,
        page_size: 999999, // Get all results
      });

      if (!allData?.data || allData.data.length === 0) return;

      const headers = ['SKU', 'Description', 'Product Type', 'Brand', 'Warehouse', 'On Hand Qty', 'Reserved Qty', 'Available Qty', 'On Order', 'Lifecycle'];
      const rows = allData.data.map((item: any) => [
        item.sku,
        item.description,
        item.product_type,
        item.brand,
        item.warehouse,
        item.on_hand_qty,
        item.reserved_qty,
        item.available_qty,
        item.on_order || 0,
        item.lifecycle,
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `inventory-${searchTerm || 'all'}-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting CSV:', error);
    }
  };

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Format number
  const formatNumber = (value: number) => {
    return new Intl.NumberFormat('en-US').format(value);
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Inventory Search Portal</h1>
          <p className="text-gray-600 mt-1">Search and analyze inventory across all warehouses</p>
        </div>
        <Button
          onClick={() => refetch()}
          variant="outline"
          className="gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Search</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search bar */}
          <div className="flex gap-2">
            <div className="flex-1">
              <Input
                placeholder="Search by product name or SKU..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              />
            </div>
            <Button onClick={handleSearch} className="gap-2">
              <Search className="h-4 w-4" />
              Search
            </Button>
          </div>

          {/* Page Size filter only */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Page Size</label>
              <Select value={pageSize.toString()} onValueChange={(v) => setPageSize(parseInt(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="50">50 per page</SelectItem>
                  <SelectItem value="100">100 per page</SelectItem>
                  <SelectItem value="250">250 per page</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Search Results</CardTitle>
            {searchData && (
              <p className="text-sm text-muted-foreground mt-1">
                Showing {((page - 1) * pageSize) + 1} to {Math.min(page * pageSize, searchData.pagination.total_count)} of {formatNumber(searchData.pagination.total_count)} results
              </p>
            )}
          </div>
          <Button
            onClick={handleExportCSV}
            variant="outline"
            className="gap-2"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </CardHeader>
        <CardContent>
          {searchLoading ? (
            <div className="text-center py-12">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent"></div>
              <p className="mt-4 text-muted-foreground">Loading inventory data...</p>
            </div>
          ) : searchData?.data && searchData.data.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('sku')}>
                        SKU {sortBy === 'sku' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('description')}>
                        Description {sortBy === 'description' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('product_type')}>
                        Type {sortBy === 'product_type' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('brand')}>
                        Brand {sortBy === 'brand' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('warehouse')}>
                        WH {sortBy === 'warehouse' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                      <TableHead className="text-right cursor-pointer" onClick={() => handleSort('on_hand')}>
                        On Hand {sortBy === 'on_hand' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                      <TableHead className="text-right cursor-pointer" onClick={() => handleSort('reserved')}>
                        Reserved {sortBy === 'reserved' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                      <TableHead className="text-right cursor-pointer" onClick={() => handleSort('available')}>
                        Available {sortBy === 'available' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                      <TableHead className="text-right cursor-pointer" onClick={() => handleSort('on_order')}>
                        On Order {sortBy === 'on_order' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                      <TableHead className="cursor-pointer" onClick={() => handleSort('lifecycle')}>
                        Lifecycle {sortBy === 'lifecycle' && (sortOrder === 'asc' ? '↑' : '↓')}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {searchData.data.map((item: any, index: number) => (
                      <TableRow key={`${item.sku}-${item.warehouse}-${index}`}>
                        <TableCell className="font-medium">{item.sku}</TableCell>
                        <TableCell className="max-w-xs truncate">{item.description}</TableCell>
                        <TableCell>{item.product_type}</TableCell>
                        <TableCell>{item.brand}</TableCell>
                        <TableCell>{item.warehouse}</TableCell>
                        <TableCell className="text-right">{formatNumber(item.on_hand_qty)}</TableCell>
                        <TableCell className="text-right">{formatNumber(item.reserved_qty)}</TableCell>
                        <TableCell className="text-right">{formatNumber(item.available_qty)}</TableCell>
                        <TableCell className="text-right">{formatNumber(item.on_order)}</TableCell>
                        <TableCell>
                          <Badge className={getLifecycleBadgeColor(item.lifecycle)}>
                            {item.lifecycle}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-muted-foreground">
                  Page {page} of {searchData.pagination.total_pages}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={!searchData.pagination.has_prev}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => p + 1)}
                    disabled={!searchData.pagination.has_next}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No inventory found matching your search criteria</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
