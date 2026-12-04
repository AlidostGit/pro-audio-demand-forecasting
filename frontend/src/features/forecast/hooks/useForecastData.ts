/**
 * Forecast hooks for data management
 */
import { useForecastData as useApiForecastData, useMonthlyForecast } from '../../../hooks/use-api';
import { useFilters, usePagination, useSorting } from '../../../hooks/use-data';

export function useForecastData(initialFilters = {}) {
  const filters = useFilters({
    initialFilters: {
      dateRange: '30d',
      category: '',
      status: 'all',
      modelCode: '',
      ...initialFilters,
    },
  });

  const pagination = usePagination({
    initialPageSize: 50,
  });

  const sorting = useSorting({
    key: 'modelCode',
    direction: 'asc',
  });

  const apiData = useApiForecastData(filters.filters);

  return {
    ...apiData,
    filters,
    pagination,
    sorting,
  };
}

export function useForecastFilters() {
  return useFilters({
    initialFilters: {
      dateRange: '30d',
      category: '',
      status: 'all',
      modelCode: '',
      accuracy: '',
      reviewStatus: 'all',
    },
  });
}

export function useMonthlyForecastData(modelCode: string | null) {
  return useMonthlyForecast(modelCode, true); // Include historical data
}
