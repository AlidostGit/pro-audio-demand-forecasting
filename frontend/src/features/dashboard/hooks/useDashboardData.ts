/**
 * Dashboard hooks for data management
 */
import { useDashboardMetrics, useSystemStatus, usePerformanceMetrics, useCategoryAnalysis } from '../../../hooks/use-api';
import { useFilters, usePagination } from '../../../hooks/use-data';

export function useDashboardData() {
  const metrics = useDashboardMetrics();
  const status = useSystemStatus();
  const performance = usePerformanceMetrics();
  const categories = useCategoryAnalysis();

  return {
    metrics,
    status,
    performance,
    categories,
    isLoading: metrics.loading || status.loading || performance.loading || categories.loading,
    hasError: metrics.error || status.error || performance.error || categories.error,
    refresh: () => {
      metrics.refetch();
      status.refetch();
      performance.refetch();
      categories.refetch();
    },
  };
}

export function useDashboardFilters() {
  return useFilters({
    initialFilters: {
      dateRange: '30d',
      category: '',
      status: 'all',
    },
  });
}

export function useDashboardPagination() {
  return usePagination({
    initialPageSize: 20,
  });
}
