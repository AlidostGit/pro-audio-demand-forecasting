/**
 * Admin hooks for data management
 */
import { useMLModels, useDatabaseHealth, useSystemLogs } from '../../../hooks/use-api';
import { useFilters, usePagination } from '../../../hooks/use-data';

export function useAdminData() {
  const models = useMLModels();
  const database = useDatabaseHealth();
  const logs = useSystemLogs();

  const filters = useFilters({
    initialFilters: {
      logLevel: 'INFO',
      timeframe: '24h',
      service: 'all',
    },
  });

  const pagination = usePagination({
    initialPageSize: 100,
  });

  return {
    models,
    database,
    logs,
    filters,
    pagination,
    isLoading: models.loading || database.loading || logs.loading,
    hasError: models.error || database.error || logs.error,
    refresh: () => {
      models.refetch();
      database.refetch();
      logs.refetch();
    },
  };
}
