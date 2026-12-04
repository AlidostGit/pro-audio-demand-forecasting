/**
 * Analytics hooks for data management
 */
import { usePerformanceMetrics, useCategoryAnalysis } from '../../../hooks/use-api';
import { useFilters, usePagination } from '../../../hooks/use-data';

export function useAnalyticsData() {
  const performance = usePerformanceMetrics();
  const categories = useCategoryAnalysis();

  const filters = useFilters({
    initialFilters: {
      timeframe: '6m',
      category: '',
      metric: 'accuracy',
      comparison: 'month',
    },
  });

  const pagination = usePagination({
    initialPageSize: 25,
  });

  return {
    performance,
    categories,
    filters,
    pagination,
    isLoading: performance.loading || categories.loading,
    hasError: performance.error || categories.error,
    refresh: () => {
      performance.refetch();
      categories.refetch();
    },
  };
}
