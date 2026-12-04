/**
 * Custom React hook for API communication
 */
import { useState, useEffect, useCallback } from 'react';
import { APIResponse, UseApiOptions, UseApiResult } from '../types/api';
import { API_BASE } from '../lib/apiBase';

interface ApiClient {
  get<T = any>(url: string): Promise<APIResponse<T>>;
  post<T = any>(url: string, data?: any): Promise<APIResponse<T>>;
  put<T = any>(url: string, data?: any): Promise<APIResponse<T>>;
  delete<T = any>(url: string): Promise<APIResponse<T>>;
}

// Create API client
const createApiClient = (): ApiClient => {
  const baseURL = API_BASE;

  const request = async <T = any>(
    url: string,
    options: RequestInit = {}
  ): Promise<APIResponse<T>> => {
    const fullUrl = url.startsWith('http') ? url : `${baseURL}${url}`;
    
    const defaultOptions: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(fullUrl, defaultOptions);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      throw new Error(`API request failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  return {
    get: <T = any>(url: string) => request<T>(url, { method: 'GET' }),
    post: <T = any>(url: string, data?: any) => request<T>(url, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    }),
    put: <T = any>(url: string, data?: any) => request<T>(url, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    }),
    delete: <T = any>(url: string) => request<T>(url, { method: 'DELETE' }),
  };
};

// Global API client instance
const apiClient = createApiClient();

/**
 * Generic hook for API requests
 */
export function useApi<T = any>(
  url: string | null,
  options: UseApiOptions = {}
): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const { onSuccess, onError, retry = 0, retryDelay = 1000 } = options;

  const fetchData = useCallback(async (retryCount = 0): Promise<void> => {
    if (!url) return;

    setLoading(true);
    setError(null);

    try {
      const response = await apiClient.get<T>(url);
      
      if (response.success) {
        setData(response.data || null);
        onSuccess?.(response.data);
      } else {
        throw new Error(response.error || 'API request failed');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      
      if (retryCount < retry) {
        setTimeout(() => fetchData(retryCount + 1), retryDelay);
      } else {
        setError(errorMessage);
        onError?.(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  }, [url, onSuccess, onError, retry, retryDelay]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    refetch: fetchData,
  };
}

/**
 * Hook for dashboard metrics
 */
export function useDashboardMetrics() {
  return useApi('/dashboard/metrics');
}

/**
 * Hook for system status
 */
export function useSystemStatus() {
  return useApi('/dashboard/status');
}

/**
 * Hook for forecast data with filters
 */
export function useForecastData(filters: Record<string, any> = {}) {
  const queryParams = new URLSearchParams();
  
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      queryParams.append(key, String(value));
    }
  });

  const url = `/api/forecast/data${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
  
  return useApi(url);
}

/**
 * Hook for monthly forecast data
 */
export function useMonthlyForecast(modelCode: string | null, includeHistorical = false) {
  const url = modelCode 
    ? `/api/forecast/monthly/${modelCode}${includeHistorical ? '?include_historical=true' : ''}`
    : null;
  
  return useApi(url);
}

/**
 * Hook for performance metrics
 */
export function usePerformanceMetrics() {
  return useApi('/dashboard/performance');
}

/**
 * Hook for category analysis
 */
export function useCategoryAnalysis() {
  return useApi('/dashboard/categories');
}

/**
 * Hook for ML models
 */
export function useMLModels() {
  return useApi('/admin/ml/models');
}

/**
 * Hook for database health
 */
export function useDatabaseHealth() {
  return useApi('/admin/database/health');
}

/**
 * Hook for system logs
 */
export function useSystemLogs(level = 'INFO', limit = 100) {
  return useApi(`/api/admin/logs?level=${level}&limit=${limit}`);
}

/**
 * Hook for POST requests
 */
export function useApiMutation<T = any>() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mutate = useCallback(async (
    url: string,
    data?: any,
    method: 'POST' | 'PUT' | 'DELETE' = 'POST'
  ): Promise<T | null> => {
    setLoading(true);
    setError(null);

    try {
      let response: APIResponse<T>;
      
      switch (method) {
        case 'POST':
          response = await apiClient.post<T>(url, data);
          break;
        case 'PUT':
          response = await apiClient.put<T>(url, data);
          break;
        case 'DELETE':
          response = await apiClient.delete<T>(url);
          break;
      }

      if (response.success) {
        return response.data || null;
      } else {
        throw new Error(response.error || 'Request failed');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    mutate,
    loading,
    error,
  };
}

/**
 * Hook for updating forecast reviews
 */
export function useForecastReviewMutation() {
  const { mutate, loading, error } = useApiMutation();

  const updateReview = useCallback(async (modelCode: string, reviewData: any) => {
    return mutate(`/api/forecast/review/${modelCode}`, reviewData, 'POST');
  }, [mutate]);

  return {
    updateReview,
    loading,
    error,
  };
}

/**
 * Hook for training ML models
 */
export function useMLTrainingMutation() {
  const { mutate, loading, error } = useApiMutation();

  const trainModel = useCallback(async (trainingConfig: any) => {
    return mutate('/admin/ml/train', trainingConfig, 'POST');
  }, [mutate]);

  return {
    trainModel,
    loading,
    error,
  };
}

/**
 * Hook for cache management
 */
export function useCacheManagement() {
  const { mutate, loading, error } = useApiMutation();

  const manageCache = useCallback(async (operation: string, pattern?: string) => {
    const data = { operation, ...(pattern && { pattern }) };
    return mutate('/admin/cache/manage', data, 'POST');
  }, [mutate]);

  return {
    manageCache,
    loading,
    error,
  };
}

// Export the API client for direct use if needed
export { apiClient };
