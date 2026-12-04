/**
 * TypeScript type definitions for API responses and data structures
 */

// Base API Response Types
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  error_type?: string;
  message?: string;
  cached?: boolean;
  timestamp: string;
}

export interface PaginatedResponse<T = any> extends APIResponse<T[]> {
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
  has_next: boolean;
  has_prev: boolean;
}

export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

export interface ValidationErrorResponse extends APIResponse {
  validation_errors: ValidationError[];
}

// Dashboard Types
export interface DashboardMetrics {
  total_skus: number;
  active_skus: number;
  inactive_skus: number;
  forecast_accuracy: number;
  data_freshness: string;
  processing_status: string;
  trend_analysis: TrendAnalysis;
}

export interface SystemStatusItem {
  metric: string;
  value: string;
  status: 'OK' | 'Warning' | 'Error';
  description: string;
}

export interface TrendAnalysis {
  direction?: 'increasing' | 'decreasing' | 'stable';
  strength?: 'weak' | 'moderate' | 'strong';
  confidence?: number;
}

export interface PerformanceMetrics {
  query_performance: {
    average_response_time: number;
    slow_queries_count: number;
    total_queries: number;
  };
  forecast_performance: {
    average_processing_time: number;
    success_rate: number;
    failed_forecasts: number;
  };
  system_resources: {
    cpu_usage: number;
    memory_usage: number;
    disk_usage: number;
  };
  data_quality: {
    completeness: number;
    accuracy: number;
    consistency: number;
  };
}

// Forecast Types
export type LifecycleStatus = 'Active' | 'Inactive' | 'Discontinued' | 'New Launch';

export interface MonthlyForecast {
  month: string;
  forecast: number;
  historical: number;
  confidence?: number;
}

export interface HistoricalData {
  month: string;
  sales: number;
}

export interface ForecastItem {
  model_code: string;
  category: string;
  sub_category?: string;
  lifecycle_status: LifecycleStatus;
  total_forecast: number;
  forecast_date?: string;
  confidence_score: number;
  monthly_forecasts: MonthlyForecast[];
  last_updated?: string;
  created_date?: string;
}

export interface ForecastWithHistorical {
  monthly: MonthlyForecast[];
  historicalData: HistoricalData[];
}

export interface ForecastFilters {
  category?: string;
  lifecycle_status?: LifecycleStatus;
  model_code?: string;
  page?: number;
  per_page?: number;
}

export interface ForecastReview {
  model_code: string;
  approved: boolean;
  comments?: string;
  monthly_adjustments?: Record<string, number>;
  reviewer_id?: string;
  review_date?: string;
}

export interface ForecastAccuracy {
  overall_accuracy: number;
  mape: number;
  bias: number;
  forecast_vs_actual: {
    forecast_total: number;
    actual_total: number;
    variance_percent: number;
  };
  accuracy_by_category: Array<{
    category: string;
    accuracy: number;
    mape: number;
  }>;
}

// Category Types
export interface CategorySummary {
  category: string;
  total_skus: number;
  active_skus: number;
  forecast_accuracy: number;
  total_forecast: number;
  growth_rate: number;
}

// ML Types
export interface MLModel {
  model_id: string;
  model_type: string;
  created_at: string;
  accuracy: number;
  status: 'active' | 'deprecated' | 'training';
}

export interface FeatureImportance {
  feature: string;
  importance: number;
  description: string;
}

export interface TrainingResult {
  model_id: string;
  training_samples: number;
  accuracy: number;
  mape: number;
  rmse: number;
  training_time: number;
  features_used: string[];
  model_type: string;
  validation_score: number;
}

// Cache Types
export interface CacheStats {
  enabled: boolean;
  total_entries: number;
  total_size_bytes: number;
  total_accesses: number;
  max_size: number;
  default_ttl: number;
  memory_usage_percent: number;
}

// Admin Types
export interface DatabaseHealth {
  status: 'healthy' | 'warning' | 'critical';
  connection_pool: {
    active_connections: number;
    idle_connections: number;
    max_connections: number;
  };
  query_performance: {
    average_response_time: number;
    slow_queries: number;
    failed_queries: number;
  };
  storage: {
    disk_usage_percent: number;
    data_size_gb: number;
    log_size_gb: number;
  };
  last_backup?: string;
}

export interface LogEntry {
  timestamp: string;
  level: 'INFO' | 'WARNING' | 'ERROR' | 'DEBUG';
  module: string;
  message: string;
}

// Chart Types
export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

export interface TimeSeriesDataPoint {
  date: string;
  value: number;
  forecast?: number;
  actual?: number;
}

export interface TrendDataPoint {
  period: string;
  forecast_volume: number;
  actual_volume: number;
  accuracy: number;
}

// Component Props Types
export interface DashboardCardProps {
  title: string;
  value: string | number;
  description?: string;
  status?: 'success' | 'warning' | 'error';
  icon?: React.ReactNode;
  loading?: boolean;
}

export interface DataTableProps<T = any> {
  data: T[];
  columns: TableColumn<T>[];
  loading?: boolean;
  pagination?: boolean;
  pageSize?: number;
  searchable?: boolean;
  sortable?: boolean;
}

export interface TableColumn<T = any> {
  key: keyof T;
  title: string;
  sortable?: boolean;
  render?: (value: any, record: T) => React.ReactNode;
  width?: string | number;
}

// Form Types
export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'textarea' | 'checkbox' | 'date';
  required?: boolean;
  options?: Array<{ label: string; value: string | number }>;
  placeholder?: string;
  validation?: {
    min?: number;
    max?: number;
    pattern?: string;
  };
}

// Hook Types
export interface UseApiOptions {
  onSuccess?: (data: any) => void;
  onError?: (error: string) => void;
  retry?: number;
  retryDelay?: number;
}

export interface UseApiResult<T = any> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

// Navigation Types
export interface NavItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
  children?: NavItem[];
  badge?: string | number;
}

// Utility Types
export type Await<T> = T extends PromiseLike<infer U> ? U : T;

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;
