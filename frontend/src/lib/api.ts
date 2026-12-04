// API service for communicating with Flask backend

import { API_BASE } from './apiBase';

export interface DashboardMetrics {
  summary_cards: Array<{
    title: string;
    value: string;
    description: string;
  }>;
  tier_performance: Array<{
    tier: string;
    skus: string;
    confidence: string;
    mape: string;
  }>;
  system_status: Array<{
    metric: string;
    value: string;
    status: 'OK' | 'Warning' | 'Error';
    description: string;
  }>;
  execution_info: {
    execution_id: string | null;
    execution_timestamp: string | null;
    execution_timestamp_utc: string | null;
    data_age_hours: number | null;
  };
  additional_metrics: {
    total_skus: number;
    processed_skus: number;
    active_skus: number;
    inactive_skus: number;
    qa_flagged_skus: number;
    flat_forecasts: number;
    total_historical_volume: number;
    total_forecast_volume: number;
    enhanced_quality_metrics?: {
      excellent_forecasts: number;
      good_forecasts: number;
      acceptable_forecasts: number;
      needs_review_forecasts: number;
      flat_forecast_percentage: number;
      avg_quality_score: number;
      avg_seasonal_strength: number;
      avg_pattern_confidence: number;
      avg_variation_coefficient: number;
      avg_wape_score?: number;
    };
  };
}

export interface ForecastResult {
  modelCode: string;
  executionId?: string;
  materialName: string;
  tier: string;
  method: string;
  totalVolume: number;  // Historical (All Time) sales
  volume12M: number;  // Last 12 Months sales
  totalDemandForecast: number;
  mape: number | null;
  mase: number | null;  // Mean Absolute Scaled Error (Phase 1B primary metric)
  maseStatus?: string | null;  // EXCELLENT/GOOD/ACCEPTABLE/NEEDS_REVIEW
  confidenceScore: number;
  qaFlag: boolean;
  flatForecast: boolean;
  forecastStatus: string;
  forecastDate?: string;
  createdDate?: string;
  wapeScore?: number;  // Weighted Average Percentage Error
  qualityScore?: number;  // Overall quality metric (0-100)
  qualityGrade?: string;  // EXCELLENT/GOOD/FAIR/POOR
  seasonalStrength?: number;  // Seasonality strength (0-1)
  patternConfidence?: number;  // Pattern detection confidence (0-1)
  monthly: Array<{
    month: string;
    forecast: number;
    historical: number;
  }>;
}

export interface ForecastResultsResponse {
  results: ForecastResult[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
  filters: {
    search: string;
    tier: string;
    method: string;
  };
}

export interface QAMetrics {
  total_skus: number;
  qa_flagged: number;
  qa_flag_rate: number;
  quality_pass_rate: number;
  excellent_forecasts: number;
  good_forecasts: number;
  acceptable_forecasts: number;
  needs_review_forecasts: number;
  flat_forecasts: number;
  flat_forecast_rate: number;
  high_mape_count: number;
  high_mape_rate: number;
  low_confidence_count: number;
  low_confidence_rate: number;
}

export interface FlaggedSKU {
  sku: string;
  materialName?: string;
  tier: string;
  method?: string;
  historicalSales?: number;
  forecastedValue?: number;
  mase?: number | null;  // Phase 1B MASE metric
  mape: number;
  confidenceScore: number;
  qualityGrade?: string;
  flatForecast?: boolean;
  forecastStatus: string;
  flagReason: string;
  reviewer: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  comment: string;
  monthly: Array<{
    month: string;
    forecast: number;
    historical: Array<{
      year: number;
      value: number;
      monthKey: string;
    }>;
  }>;
  historicalTimeline?: Array<{
    month: string;
    monthKey: string;
    year: number;
    historical: number;
  }>;
}

export interface QAResponse {
  qa_metrics: QAMetrics;
  flagged_skus: FlaggedSKU[];
  total_flagged: number;
  total_count: number;
  current_page: number;
  page_size: number;
}

export interface SystemStatus {
  metric: string;
  value: string;
  status: 'OK' | 'Warning' | 'Error';
  description: string;
}

export interface SaveReviewInput {
  sku: string;
  status: 'approved' | 'rejected' | 'pending';
  comment?: string;
  manual_forecasts?: (number | null)[];
  calculation_logic?: string;
  reviewer_name?: string;
  reviewer_email?: string;
}

export interface AvailableSKU {
  sku: string;
  productName: string;
  lifecycle: string;
  recordCount: number;
  firstRecord: string | null;
  lastRecord: string | null;
  totalSalesQty: number;
  forecastVolume: number | null;
  avgConfidence: number | null;
  growthRate: number | null;
}

export interface HistoricalData {
  year: number;
  month: number;
  monthName: string;
  customerName: string;
  orderLines: number;
  totalQuantity: number;
  totalAmount: number;
  avgQuantityPerOrder: number;
  avgAmountPerOrder: number;
}

export interface YearlySummary {
  year: number;
  totalOrders: number;
  totalQuantity: number;
  totalAmount: number;
  avgQuantity: number;
  firstOrder: string | null;
  lastOrder: string | null;
}

export interface ForecastData {
  executionId: string;
  createdDate: string | null;
  tier: string | null;
  method: string | null;
  totalVolume: number;
  totalDemandForecast: number;
  mape: number;
  confidenceScore: number;
  qaFlag: boolean;
  flatForecast: boolean;
  monthlyForecasts: Array<{
    month: string;
    forecast: number;
  }>;
}

export interface CustomerPurchase {
  year: number;
  month: number;
  monthName: string;
  customerName: string;
  orderLines: number;
  totalQuantity: number;
  totalAmount: number;
  avgQuantityPerOrder: number;
  avgAmountPerOrder: number;
  firstPurchase: string | null;
  lastPurchase: string | null;
}

export interface TopCustomer {
  customerName: string;
  totalOrderLines: number;
  totalQuantity: number;
  totalAmount: number;
  firstPurchase: string | null;
  lastPurchase: string | null;
  activeYears: number;
  activeMonths: number;
}

export interface CustomerAnalysis {
  customerPurchases: CustomerPurchase[];
  topCustomers: TopCustomer[];
  totalCustomers: number;
  totalPurchaseRecords: number;
}

export interface SKUAnalysis {
  basicInfo: {
    sku: string;
    productName: string;
    lifecycle: string;
    itemGroup: string;
  };
  historicalData: HistoricalData[];
  yearlySummary: YearlySummary[];
  forecastData: ForecastData[];
  insights: {
    yearOverYearGrowth?: {
      quantityGrowth: number;
      amountGrowth: number;
      currentYear: number;
      previousYear: number;
    };
    totalYearsOfData: number;
    peakYear?: YearlySummary;
    seasonalPatterns?: Array<{
      month: string;
      avgQuantity: number;
      yearCount: number;
    }>;
  };
}

class ApiService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_BASE;
  }

  protected async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    console.log('🌐 API Request URL:', url);
    console.log('🔧 API Base URL:', this.baseUrl);
    
    try {
      // Create AbortController for timeout handling
      // Use longer timeout for dashboard metrics and forecasting due to complex operations
      const isDashboardMetrics = endpoint.includes('/dashboard/metrics');
      const isForecastRun = endpoint.includes('/forecast') && options?.method === 'POST';
      const isAnalysisEndpoint = endpoint.includes('/analysis'); // Add timeout for analysis endpoints
      const isForecastAnalysis = endpoint.includes('/forecast-analysis'); // Add timeout for forecast analysis (timeline, etc.)
      const isQAEndpoint = endpoint.includes('/qa'); // Add timeout for QA endpoints (large datasets)
      const isThresholdEndpoint = endpoint.includes('/thresholds'); // Add timeout for threshold endpoints
      const isInventorySearch = endpoint.includes('/inventory-search'); // Add timeout for inventory search (large tables)
      
      let timeoutDuration = 30000; // Default 30 seconds
      if (isDashboardMetrics) {
        timeoutDuration = 120000; // 120 seconds for dashboard (increased)
      } else if (isForecastRun) {
        timeoutDuration = 7200000; // 120 minutes for forecast execution (increased from 10 minutes to accommodate full production runs)
      } else if (isAnalysisEndpoint || isForecastAnalysis) {
        timeoutDuration = 300000; // 5 minutes for analysis endpoints (complex SQL queries on Azure SQL)
      } else if (isQAEndpoint) {
        timeoutDuration = 120000; // 2 minutes for QA endpoints (large datasets)
      } else if (isThresholdEndpoint) {
        timeoutDuration = 10000; // 10 seconds for threshold endpoints (simple operations)
      } else if (isInventorySearch) {
        timeoutDuration = 120000; // 2 minutes for inventory search (3.5M row tables)
      }
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutDuration);
      
      // Get token from localStorage for authentication
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          ...options?.headers,
        },
        signal: controller.signal,
        ...options,
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error: any) {
      console.error(`API request failed for ${endpoint}:`, error);
      
      // Handle AbortError (timeout) specifically for forecast operations
      const isForecastOperation = endpoint.includes('/forecast') && options?.method === 'POST';
      if (error.name === 'AbortError' && isForecastOperation) {
        throw new Error(
          'Forecast request timed out after 10 minutes. The forecast may still be processing in the background. ' +
          'Please check the Results page in a few minutes to see if the forecast completed successfully.'
        );
      } else if (error.name === 'AbortError') {
        throw new Error('Request timed out. Please try again or contact support if the issue persists.');
      }
      
      throw error;
    }
  }

  // Dashboard metrics
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    // Add cache busting parameter to force fresh data
    const cacheBuster = `?_cb=${Date.now()}`;
    const response = await this.request<{ success: boolean; data: DashboardMetrics }>(`/dashboard/metrics${cacheBuster}`);
    if (!response.success) {
      throw new Error('Failed to fetch dashboard metrics');
    }
    return response.data;
  }

  // Forecast results with pagination and filtering
  async getForecastResults(params: {
    page?: number;
    limit?: number;
    search?: string;
    tier?: string;
    method?: string;
    include_historical?: boolean;
  } = {}): Promise<ForecastResultsResponse> {
    const searchParams = new URLSearchParams();
    
    if (params.page) searchParams.append('page', params.page.toString());
    if (params.limit) searchParams.append('limit', params.limit.toString());
    if (params.search) searchParams.append('search', params.search);
    if (params.tier) searchParams.append('tier', params.tier);
    if (params.method) searchParams.append('method', params.method);
    if (params.include_historical) searchParams.append('include_historical', 'true');

    const endpoint = `/results${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    const response = await this.request<{ success: boolean; data: ForecastResultsResponse }>(endpoint);
    
    if (!response.success) {
      throw new Error('Failed to fetch forecast results');
    }
    return response.data;
  }

  // Get historical data for a specific SKU
  async getSkuHistoricalData(modelCode: string): Promise<{
    modelCode: string;
    historicalData: Array<{
      month: string;
      sales: number;
    }>;
  }> {
    const response = await this.request<{ 
      success: boolean; 
      data: {
        modelCode: string;
        historicalData: Array<{
          month: string;
          sales: number;
        }>;
      };
    }>(`/results/${encodeURIComponent(modelCode)}/historical`);
    
    if (!response.success) {
      throw new Error('Failed to fetch historical data');
    }
    return response.data;
  }

  // Export full forecast dataset without pagination
  async exportFullForecast(): Promise<{
    results: (ForecastResult & { 
      "Forecast Execution ID": string; 
      "Forecast Run Date": string; 
      "Data Execution ID": string;
      "Model Code": string;
      "Material Name": string;
      "Tier": string;
      "Method": string;
      "Total Volume": number;
      "Total Demand Forecast": number;
      "MAPE": number;
      "Confidence": number;
      "QA Flag": string;
      "Flat Forecast Detected": string;
      "Forecast Status": string;
      "WAPR Score": number;
      "Weighting Method": string;
      "Historical Months": number;
      "Recent Months Used": number;
      "Older Months Used": number;
      "Forecast Sep_2025": number;
      "Forecast Oct_2025": number;
      "Forecast Nov_2025": number;
      "Forecast Dec_2025": number;
      "Forecast Jan_2026": number;
      "Forecast Feb_2026": number;
      "Forecast Mar_2026": number;
      "Forecast Apr_2026": number;
      "Forecast May_2026": number;
      "Forecast Jun_2026": number;
      "Forecast Jul_2026": number;
      "Forecast Aug_2026": number;
    })[];
    total_count: number;
    execution_info: {
      forecast_execution_id: string;
      forecast_run_date: string;
      data_execution_id: string;
    };
  }> {
    const response = await this.request<{ 
      success: boolean; 
      data: {
        results: (ForecastResult & { 
          "Forecast Execution ID": string; 
          "Forecast Run Date": string; 
          "Data Execution ID": string;
          "Model Code": string;
          "Material Name": string;
          "Tier": string;
          "Method": string;
          "Total Volume": number;
          "Total Demand Forecast": number;
          "MAPE": number;
          "Confidence": number;
          "QA Flag": string;
          "Flat Forecast Detected": string;
          "Forecast Status": string;
          "WAPR Score": number;
          "Weighting Method": string;
          "Historical Months": number;
          "Recent Months Used": number;
          "Older Months Used": number;
          "Forecast Sep_2025": number;
          "Forecast Oct_2025": number;
          "Forecast Nov_2025": number;
          "Forecast Dec_2025": number;
          "Forecast Jan_2026": number;
          "Forecast Feb_2026": number;
          "Forecast Mar_2026": number;
          "Forecast Apr_2026": number;
          "Forecast May_2026": number;
          "Forecast Jun_2026": number;
          "Forecast Jul_2026": number;
          "Forecast Aug_2026": number;
        })[];
        total_count: number;
        execution_info: {
          forecast_execution_id: string;
          forecast_run_date: string;
          data_execution_id: string;
        };
      };
    }>('/export-full-forecast');
    
    if (!response.success) {
      throw new Error('Failed to export full forecast data');
    }
    return response.data;
  }

  // QA data
  async getQAData(params: { 
    page?: number; 
    limit?: number; 
    search?: string; 
    tier?: string; 
  } = {}): Promise<QAResponse> {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.search) queryParams.append('search', params.search);
    if (params.tier) queryParams.append('tier', params.tier);

    const url = `/qa${queryParams.toString() ? '?' + queryParams.toString() : ''}`;
    const response = await this.request<{ success: boolean; data: QAResponse }>(url);
    if (!response.success) {
      throw new Error('Failed to fetch QA data');
    }
    return response.data;
  }

  // QA metrics only
  async getQAMetrics(bustCache: boolean = false): Promise<any> {
    const url = bustCache ? '/qa/metrics?bypass_cache=true' : '/qa/metrics';
    const response = await this.request<{ success: boolean; data: any }>(url);
    if (!response.success) {
      throw new Error('Failed to fetch QA metrics');
    }
    return response.data;
  }

  // Forecast summary metrics (MAPE threshold-based)
  async getForecastSummary(bustCache: boolean = false): Promise<any> {
    const url = bustCache ? '/forecast/summary?bypass_cache=true' : '/forecast/summary';
    const response = await this.request<{ success: boolean; data: any }>(url);
    if (!response.success) {
      throw new Error('Failed to fetch forecast summary');
    }
    return response.data;
  }

  // Get forecast distribution (tier and method breakdown)
  async getForecastDistribution(bustCache: boolean = false): Promise<{
    tier_method_breakdown: Array<{
      tier: string;
      method: string;
      sku_count: number;
      avg_mase: number;
      qa_flagged: number;
      quality_pass: number;
      pass_rate: number;
    }>;
    tier_summary: Array<{
      tier: string;
      total_skus: number;
      avg_mase: number;
      qa_flagged: number;
      quality_pass: number;
      pass_rate: number;
    }>;
  }> {
    const url = bustCache ? '/forecast/distribution?bypass_cache=true' : '/forecast/distribution';
    const response = await this.request<{ success: boolean; data: any }>(url);
    if (!response.success) {
      throw new Error('Failed to fetch forecast distribution');
    }
    return response.data;
  }

  // Get list of all forecasting methods
  async getForecastMethods(): Promise<string[]> {
    const response = await this.request<{ success: boolean; data: string[] }>('/forecast/methods');
    if (!response.success) {
      throw new Error('Failed to fetch forecast methods');
    }
    return response.data;
  }

  // Threshold impact preview for forecasting page
  async getThresholdImpactPreview(): Promise<any> {
    const response = await this.request<{ success: boolean; data: any }>('/thresholds/impact-preview');
    if (!response.success) {
      throw new Error('Failed to fetch threshold impact preview');
    }
    return response.data;
  }

  // System status
  async getSystemStatus(): Promise<SystemStatus[]> {
    const response = await this.request<{ success: boolean; data: SystemStatus[] }>('/dashboard/status');
    if (!response.success) {
      throw new Error('Failed to fetch system status');
    }
    return response.data;
  }

  // Run forecast
  async runForecast(params: { limit?: number; test_parse?: boolean } = {}): Promise<{ success: boolean; output_file: string; message: string; execution_id?: string }> {
    const response = await this.request<{ success: boolean; output_file: string; message: string; execution_id?: string }>('/forecast', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    
    if (!response.success) {
      throw new Error('Failed to run forecast');
    }
    return response;
  }

  async getLastForecastRun(): Promise<{ success: boolean; last_run_date: string | null }> {
    return await this.request<{ success: boolean; last_run_date: string | null }>('/forecast/last-run');
  }

  // Get SKU details
  async getSkuDetails(sku: string): Promise<any> {
    const response = await this.request<{ success: boolean; data: any }>(`/sku/${sku}`);
    if (!response.success) {
      throw new Error('Failed to fetch SKU details');
    }
    return response.data;
  }

  // Save review
  async saveReview(reviewData: SaveReviewInput): Promise<{ success: boolean; message: string }> {
    const response = await this.request<{ success: boolean; message: string }>('/save_review', {
      method: 'POST',
      body: JSON.stringify(reviewData),
    });
    
    if (!response.success) {
      throw new Error(response.message || 'Failed to save review');
    }
    return response;
  }

  // Analysis endpoints
  async getAvailableSKUs(params: { search?: string; limit?: number } = {}): Promise<AvailableSKU[]> {
    const searchParams = new URLSearchParams();
    if (params.search) searchParams.append('search', params.search);
    if (params.limit) searchParams.append('limit', params.limit.toString());

    const endpoint = `/analysis/skus${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    const response = await this.request<{ success: boolean; data: AvailableSKU[] }>(endpoint);
    
    if (!response.success) {
      throw new Error('Failed to fetch available SKUs');
    }
    return response.data;
  }

  async getSKUAnalysis(sku: string): Promise<SKUAnalysis> {
    const response = await this.request<{ success: boolean; data: SKUAnalysis }>(`/analysis/sku/${sku}`);
    if (!response.success) {
      throw new Error('Failed to fetch SKU analysis');
    }
    return response.data;
  }

  async getCustomerAnalysis(sku: string): Promise<CustomerAnalysis> {
    const response = await this.request<{ success: boolean; data: CustomerAnalysis }>(`/analysis/sku/${sku}/customers`);
    if (!response.success) {
      throw new Error('Failed to fetch customer analysis');
    }
    return response.data;
  }

  // Authentication methods
  async login(email: string, password: string): Promise<{ 
    success: boolean; 
    access_token?: string; 
    user?: any; 
    error?: string; 
  }> {
    try {
      // Auth endpoints don't follow the standard { success, data } pattern
      const url = `${this.baseUrl}/auth/login`;
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 90000); // Increased to 90 seconds for auth
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
        credentials: 'include',
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      const result = await response.json();
      
      if (response.ok) {
        return {
          success: true,
          access_token: result.access_token,
          user: result.user
        };
      } else {
        return {
          success: false,
          error: result.error || 'Login failed'
        };
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        return {
          success: false,
          error: 'Login request timed out after 90 seconds. The authentication service may be experiencing issues. Please try again or contact support.'
        };
      }
      return {
        success: false,
        error: error.message || 'Connection error'
      };
    }
  }

  async verifyAuth(token: string): Promise<{ success: boolean; user?: any; error?: string }> {
    try {
      // Auth endpoints don't follow the standard { success, data } pattern
      const url = `${this.baseUrl}/auth/verify`;
      
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 seconds for auth verification
      
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const result = await response.json();
        return {
          success: true,
          user: result.user
        };
      } else {
        return {
          success: false,
          error: 'Token verification failed'
        };
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        return {
          success: false,
          error: 'Authentication check timed out'
        };
      }
      return {
        success: false,
        error: error.message || 'Verification failed'
      };
    }
  }

  // User Management methods
  async getUsers(): Promise<{ success: boolean; data?: any[]; error?: string }> {
    try {
      const token = localStorage.getItem('token');
      const url = `${this.baseUrl}/users`;
      
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const result = await response.json();
        return {
          success: true,
          data: result.users || result.data || []
        };
      } else {
        const error = await response.json();
        return {
          success: false,
          error: error.error || 'Failed to fetch users'
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to fetch users'
      };
    }
  }

  async createUser(userData: {
    username: string;
    email: string;
    password: string;
    role: string;
  }): Promise<{ success: boolean; data?: any; error?: string }> {
    try {
      const token = localStorage.getItem('token');
      const url = `${this.baseUrl}/users`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userData)
      });

      if (response.ok) {
        const result = await response.json();
        return {
          success: true,
          data: result.user || result.data
        };
      } else {
        const error = await response.json();
        return {
          success: false,
          error: error.error || 'Failed to create user'
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to create user'
      };
    }
  }

  async updateUserStatus(userId: number, isActive: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      const token = localStorage.getItem('token');
      const url = `${this.baseUrl}/users/${userId}/status`;
      
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ isActive })
      });

      if (response.ok) {
        return { success: true };
      } else {
        const error = await response.json();
        return {
          success: false,
          error: error.error || 'Failed to update user status'
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to update user status'
      };
    }
  }

  async updateUser(userId: number, userData: {
    username?: string;
    email?: string;
    role?: string;
  }): Promise<{ success: boolean; error?: string }> {
    try {
      const token = localStorage.getItem('token');
      const url = `${this.baseUrl}/users/${userId}`;
      
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userData)
      });

      if (response.ok) {
        return { success: true };
      } else {
        const error = await response.json();
        return {
          success: false,
          error: error.error || 'Failed to update user'
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to update user'
      };
    }
  }

  async deleteUser(userId: number): Promise<{ success: boolean; error?: string }> {
    try {
      const token = localStorage.getItem('token');
      const url = `${this.baseUrl}/users/${userId}`;
      
      const response = await fetch(url, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        return { success: true };
      } else {
        const error = await response.json();
        return {
          success: false,
          error: error.error || 'Failed to delete user'
        };
      }
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'Failed to delete user'
      };
    }
  }

  async getEnhancedQualityMetrics(): Promise<any> {
    try {
      const response = await this.request<{ success: boolean; data: any }>('/dashboard/enhanced-quality-metrics');
      if (!response.success) {
        throw new Error('Failed to fetch enhanced quality metrics');
      }
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to fetch enhanced quality metrics: ${error.message}`);
    }
  }

  async getMaseCompliance(): Promise<{
    overall: {
      total_skus: number;
      compliant_skus: number;
      non_compliant_skus: number;
      compliance_percentage: number;
      average_mase: number;
    };
    flagship: {
      total_skus: number;
      compliant_skus: number;
      non_compliant_skus: number;
      compliance_percentage: number;
      threshold: number;
      average_mase: number;
    };
    core: {
      total_skus: number;
      compliant_skus: number;
      non_compliant_skus: number;
      compliance_percentage: number;
      threshold: number;
      average_mase: number;
    };
    longtail: {
      total_skus: number;
      compliant_skus: number;
      non_compliant_skus: number;
      compliance_percentage: number;
      threshold: number;
      average_mase: number;
    };
    phase_info: {
      phase: string;
      deployment_date: string;
      target_compliance: number;
      execution_id: string;
    };
  }> {
    try {
      const response = await this.request<{ success: boolean; data: any }>('/dashboard/mase-compliance');
      if (!response.success) {
        throw new Error('Failed to fetch MASE compliance metrics');
      }
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to fetch MASE compliance metrics: ${error.message}`);
    }
  }

  async getForecastAccuracyMetrics(): Promise<{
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
    history?: Array<{
      month: string;
      Forecast: number;
      Actual: number;
    }>;
  }> {
    try {
      const response = await this.request<{ success: boolean; data: any }>('/forecast/accuracy');
      if (!response.success) {
        throw new Error('Failed to fetch forecast accuracy metrics');
      }
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to fetch forecast accuracy metrics: ${error.message}`);
    }
  }

  /**
   * Get historical sales performance data (last 12 months)
   * OPTIMIZED: Direct table query, no views
   * Returns: Monthly sales data with growth metrics
   */
  async getHistoricalSales(): Promise<Array<{
    year: number;
    month: number;
    monthName: string;
    monthStartDate: string;
    totalQuantity: number;
    totalRevenue: number;
    uniqueSKUs: number;
    uniqueCustomers: number;
    growthPercent: number | null;
  }>> {
    try {
      const response = await this.request<{ success: boolean; data: any }>('/dashboard/historical-sales');
      if (!response.success) {
        throw new Error('Failed to fetch historical sales data');
      }
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to fetch historical sales data: ${error.message}`);
    }
  }

  // Threshold Management Methods
  async getCurrentThresholds(): Promise<any> {
    try {
      const response = await this.request<{ success: boolean; data: any }>('/thresholds/current');
      if (!response.success) {
        throw new Error('Failed to fetch current thresholds');
      }
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to fetch current thresholds: ${error.message}`);
    }
  }

  async updateThresholds(thresholds: any): Promise<any> {
    try {
      const response = await this.request<{ success: boolean; data: any }>('/thresholds/update', {
        method: 'POST',
        body: JSON.stringify({ thresholds })
      });
      if (!response.success) {
        throw new Error('Failed to update thresholds');
      }
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to update thresholds: ${error.message}`);
    }
  }

  async previewThresholdImpact(thresholds: any): Promise<any> {
    try {
      const response = await this.request<{ success: boolean; data: any }>('/thresholds/preview', {
        method: 'POST',
        body: JSON.stringify({ thresholds })
      });
      if (!response.success) {
        throw new Error('Failed to preview threshold impact');
      }
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to preview threshold impact: ${error.message}`);
    }
  }

  async getThresholdPresets(): Promise<any> {
    try {
      const response = await this.request<{ success: boolean; data: any }>('/thresholds/presets');
      if (!response.success) {
        throw new Error('Failed to fetch threshold presets');
      }
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to fetch threshold presets: ${error.message}`);
    }
  }

  async applyPreset(presetName: string): Promise<any> {
    try {
      const response = await this.request<{ success: boolean; data: any }>(`/thresholds/preset/${presetName}`, {
        method: 'PUT'
      });
      if (!response.success) {
        throw new Error('Failed to apply preset');
      }
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to apply preset: ${error.message}`);
    }
  }
}

export const apiService = new ApiService();

// Model Analysis interfaces
export interface ModelSummary {
  modelCode: string;
  baseMaterialName: string;
  totalSKUs: number;
  totalHistoricalQty: number;
  totalRevenue: number;
  totalHistoricalAmount: number; // Mapped from totalRevenue
  totalTransactions: number;
  totalForecastQty: number;
  avgConfidence: number;
  growthRate: number;
  lifecycle: string;
}

export interface ModelData {
  model: string; // Backend uses 'model', frontend expects this
  modelCode: string;
  baseMaterialName: string;
  totalSKUs: number;
  activeSKUs: number;
  totalHistoricalQty: number;
  totalHistoricalAmount: number;
  totalTransactions: number;
  totalForecastQty: number;
  totalDemand: number; // For compatibility with frontend
  averageMonthly: number; // For compatibility with frontend
  avgConfidence: number;
  topRegions: string[];
  yearlySales: Array<{
    year: number;
    totalQty: number;
    totalAmount: number;
  }>;
  monthlySales: Array<{
    year: number;
    month: number;
    monthName: string;
    totalQty: number;
    totalAmount: number;
  }>;
  monthlyForecasts: Array<{
    month: string;
    forecastQty: number;
  }>;
  historicalData: Array<{
    date: string;
    monthName: string;
    totalQuantity: number;
    totalRevenue: number;
  }>;
  yearlyDetails: Array<{
    year: number;
    totalOrders: number;
    totalQuantity: number;
    totalAmount: number;
    avgQuantity: number;
    firstOrder: string;
    lastOrder: string;
  }>;
  insights: {
    totalYearsOfData: number;
    growthRate?: number;
    yearOverYearGrowth?: {
      quantityGrowth: number;
      amountGrowth: number;
      currentYear: number;
      previousYear: number;
    };
    peakYear?: {
      year: number;
      totalQuantity: number;
      totalAmount: number;
    };
    seasonalPatterns?: Array<{
      month: string;
      avgQuantity: number;
      yearCount: number;
    }>;
    yearlyDetails?: Record<string, {
      totalQuantity: number;
      totalAmount: number;
      growthRate?: number;
    }>;
  };
  skuBreakdown: Array<{
    sku: string;
    materialName: string;
    regionSuffix: string;
    historicalQty: number;
    forecastQty: number;
    confidence: number;
    status?: string;
    historicalAmount?: number;
  }>;
  customerBreakdown?: Array<{
    customer: string;
    quantity: number;
    percentage: number;
  }>;
}

// ===============================================
// FORECAST ANALYSIS PAGE - NEW INTERFACES
// ===============================================

/**
 * Dual Forecast Time Series (Query 1) - Monthly data
 */
export interface ForecastTimeSeriesMonth {
  forecastMonth: number;
  monthDate: string;
  totalDemandForecast: number;
  totalFulfillmentForecast: number;
  totalBacklogProjection: number;
  avgCapacityUtilization: number;
  skuCount: number;
}

/**
 * Historical Sales Time Series (Query 2) - Monthly data
 */
export interface HistoricalSalesMonth {
  salesYear: number;
  salesMonth: number;
  monthDate: string;
  totalActualSales: number;
  uniqueSKUsSold: number;
  orderLineCount: number;
}

/**
 * Historical Backorders Time Series - Monthly data
 */
export interface BackorderMonth {
  salesYear: number;
  salesMonth: number;
  monthDate: string;
  totalBackorderQty: number;
  uniqueSKUsBackorder: number;
  backorderLineCount: number;
}

/**
 * Combined response for time series charts
 */
export interface ForecastTimeSeriesResponse {
  forecastSeries: ForecastTimeSeriesMonth[];
  historicalSeries: HistoricalSalesMonth[];
  backorderSeries: BackorderMonth[];
}

/**
 * System-Flagged SKU (Query 3) - For review table
 */
export interface FlaggedForecastSKU {
  sku: string;
  productName: string;
  tier: string;
  alertLevel: string;  // Operational alert level (STABLE/LOW/MEDIUM/CRITICAL/NO_DATA)
  isUnstable: boolean; // Capacity planning flag (true = Demand > Fulfillment)
  flagReason: string;
  priorityScore: number;
  demandForecast12M: number;
  fulfillmentForecast12M: number;
  fulfillmentGap12M: number;
  avgFulfillmentRate: number;
  avgCapacityUtilization: number;
  onHandQty: number;
  reservedQty: number;
  availableQty: number;
  coverageMonths: number;
  reservedPct: number;
  backorderQty: number;
  confidenceLevel: number;
  dataQuality: string;
}

// Extended ApiService class for Model Analysis
class ExtendedApiService extends ApiService {
  // Model Analysis endpoints
  async getModelsSummary(): Promise<ModelSummary[]> {
    const response = await this.request<{ success: boolean; data: any[] }>('/analysis/models');
    if (!response.success) {
      throw new Error('Failed to fetch models summary');
    }
    
    // Map backend response to frontend interface
    return response.data.map(item => ({
      modelCode: item.modelCode,
      baseMaterialName: item.baseMaterialName,
      totalSKUs: Number(item.totalSKUs) || 0,
      totalHistoricalQty: Number(item.totalHistoricalQty) || 0,
      totalRevenue: Number(item.totalRevenue) || 0,
      totalHistoricalAmount: Number(item.totalRevenue) || 0, // Map totalRevenue to totalHistoricalAmount
      totalTransactions: Number(item.totalTransactions) || 0,
      totalForecastQty: Number(item.totalForecastQty) || 0,
      avgConfidence: Number(item.avgConfidence) || 0,
      growthRate: Number(item.growthRate) || 0,
      lifecycle: item.lifecycle || 'Active'
    }));
  }

  async getModelDetails(modelCode: string): Promise<ModelData> {
    // Add cache busting parameter
    const cacheBuster = Date.now();
    const response = await this.request<{ success: boolean; data: any }>(`/analysis/model/${encodeURIComponent(modelCode)}?_cb=${cacheBuster}`);
    if (!response.success) {
      throw new Error('Failed to fetch model details');
    }
    
    // Map backend response to frontend interface
    const item = response.data;
    
    // Calculate total historical amount from yearlySales if not provided
    const totalHistoricalAmount = item.totalHistoricalAmount || 
      (item.yearlySales?.reduce((sum: number, year: any) => sum + (Number(year.totalAmount) || 0), 0) || 0);
    
    // Calculate total transactions from yearlySales if not provided
    const totalTransactions = item.totalTransactions || 
      (item.yearlySales?.reduce((sum: number, year: any) => sum + (Number(year.transactionCount) || 0), 0) || 0);
    
    return {
      model: item.modelCode, // Map modelCode to model for compatibility
      modelCode: item.modelCode,
      baseMaterialName: item.baseMaterialName,
      totalSKUs: Number(item.totalSKUs) || 0,
      activeSKUs: Number(item.activeSKUs) || 0,
      totalHistoricalQty: Number(item.totalHistoricalQty) || 0,
      totalHistoricalAmount: Number(totalHistoricalAmount) || 0,
      totalTransactions: Number(totalTransactions) || 0,
      totalForecastQty: Number(item.totalForecastQty) || 0,
      totalDemand: Number(item.totalHistoricalQty) || 0, // Map for compatibility
      averageMonthly: Number(item.totalHistoricalQty) / 12 || 0, // Calculate average
      avgConfidence: Number(item.avgConfidence) || 0,
      topRegions: item.topRegions || [],
      yearlySales: item.yearlySales || [],
      monthlySales: item.monthlySales || [],
      historicalData: item.historicalData || [], // Map backend historicalData
      yearlyDetails: item.yearlyDetails || [],
      insights: item.insights || {
        totalYearsOfData: 0,
        seasonalPatterns: {}
      },
      monthlyForecasts: item.monthlyForecasts || [],
      skuBreakdown: item.skuBreakdown || [],
      customerBreakdown: item.customerBreakdown || [] // Add missing property
    };
  }

  async getModelCustomerAnalysis(modelCode: string): Promise<any> {
    // Add cache busting parameter
    const cacheBuster = Date.now();
    const response = await this.request<{ success: boolean; data: any }>(`/analysis/model/${encodeURIComponent(modelCode)}/customers?_cb=${cacheBuster}`);
    if (!response.success) {
      throw new Error('Failed to fetch model customer analysis');
    }
    return response.data;
  }

  // ==========================================
  // FORECAST ANALYSIS / OVERRIDE METHODS
  // ==========================================

  /**
   * Get paginated queue of forecast overrides with smart prioritization
   */
  async getOverridesQueue(params: {
    page?: number;
    limit?: number;
    search?: string;
    tier?: string;
    status?: string;
    priority?: string;
  }): Promise<{
    overrides: any[];
    pagination: any;
    metrics: any;
  }> {
    const queryParams = new URLSearchParams();
    if (params.page) queryParams.append('page', params.page.toString());
    if (params.limit) queryParams.append('limit', params.limit.toString());
    if (params.search) queryParams.append('search', params.search);
    if (params.tier) queryParams.append('tier', params.tier);
    if (params.status) queryParams.append('status', params.status);
    if (params.priority) queryParams.append('priority', params.priority);

    const response = await this.request<{ success: boolean; data: any }>(
      `/forecast-analysis/queue?${queryParams.toString()}`
    );

    if (!response.success) {
      throw new Error('Failed to fetch overrides queue');
    }

    return response.data;
  }

  /**
   * Get comprehensive forecast data for a specific SKU
   */
  async getSKUForecastData(sku: string): Promise<any> {
    const response = await this.request<{ success: boolean; data: any }>(
      `/forecast-analysis/sku/${encodeURIComponent(sku)}`
    );

    if (!response.success) {
      throw new Error(`Failed to fetch forecast data for SKU: ${sku}`);
    }

    return response.data;
  }

  /**
   * Save a new forecast override with user tracking
   * User info is automatically extracted from auth context
   */
  async saveOverride(overrideData: {
    sku: string;
    model_code?: string;
    material_name?: string;
    tier?: string;
    division?: string;
    brand?: string;
    system_demand: number[];
    system_fulfillment: number[];
    override_demand: number[];
    override_fulfillment: number[];
    override_reason: string;
    impact_category?: string;
    expected_outcome?: string;
    analyst_confidence?: string;
    on_hand_qty?: number;
    backorder_qty?: number;
    days_of_supply?: number;
    supply_status?: string;
  }): Promise<{
    override_id: number;
    priority_score: number;
    priority_level: string;
  }> {
    const response = await this.request<{ success: boolean; data: any; message?: string }>(
      '/forecast-analysis/override',
      {
        method: 'POST',
        body: JSON.stringify(overrideData),
      }
    );

    if (!response.success) {
      throw new Error(response.message || 'Failed to save override');
    }

    return response.data;
  }

  /**
   * Review a forecast override (Approve/Reject/Request Revision)
   * Reviewer info is automatically extracted from auth context
   */
  async reviewOverride(
    overrideId: number,
    reviewData: {
      review_status: 'Approved' | 'Rejected' | 'Revision Requested';
      review_comments?: string;
    }
  ): Promise<{ message: string }> {
    const response = await this.request<{ success: boolean; data: any; message?: string }>(
      `/forecast-analysis/override/${overrideId}/review`,
      {
        method: 'POST',
        body: JSON.stringify(reviewData),
      }
    );

    if (!response.success) {
      throw new Error(response.message || 'Failed to review override');
    }

    return response.data;
  }

  /**
   * Get detailed information about a specific override
   */
  async getOverrideDetails(overrideId: number): Promise<any> {
    const response = await this.request<{ success: boolean; data: any }>(
      `/forecast-analysis/override/${overrideId}`
    );

    if (!response.success) {
      throw new Error('Failed to fetch override details');
    }

    return response.data;
  }

  /**
   * NEW FORECAST ANALYSIS METHODS
   * Get dual forecast time series data (Query 1)
   */
  async getForecastTimeSeries(filters?: {
    brand?: string;
    model?: string;
    category?: string;
  }): Promise<ForecastTimeSeriesResponse> {
    const params = new URLSearchParams();
    if (filters?.brand) params.append('brand', filters.brand);
    if (filters?.model) params.append('model', filters.model);
    if (filters?.category) params.append('category', filters.category);

    const queryString = params.toString();
    const url = `/forecast-analysis/time-series${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: ForecastTimeSeriesResponse }>(url);

    if (!response.success) {
      throw new Error('Failed to fetch forecast time series');
    }

    return response.data;
  }

  /**
   * Get system-flagged SKUs for review (Query 3)
   */
  async getFlaggedForecastSKUs(filters?: {
    brand?: string;
    model?: string;
    tier?: string;
    limit?: number;
  }): Promise<FlaggedForecastSKU[]> {
    const params = new URLSearchParams();
    if (filters?.brand) params.append('brand', filters.brand);
    if (filters?.model) params.append('model', filters.model);
    if (filters?.tier) params.append('tier', filters.tier);
    if (filters?.limit) params.append('limit', filters.limit.toString());

    const queryString = params.toString();
    const url = `/forecast-analysis/flagged-skus${queryString ? `?${queryString}` : ''}`;

    const response = await this.request<{ success: boolean; data: FlaggedForecastSKU[] }>(url);

    if (!response.success) {
      throw new Error('Failed to fetch flagged SKUs');
    }

    return response.data;
  }

  /**
   * Download full forecast data (Query 4) as CSV
   */
  async downloadForecastData(filters?: {
    brand?: string;
    model?: string;
    forecast_type?: 'both' | 'demand' | 'fulfillment';
  }): Promise<void> {
    const params = new URLSearchParams();
    if (filters?.brand) params.append('brand', filters.brand);
    if (filters?.model) params.append('model', filters.model);
    if (filters?.forecast_type) params.append('forecast_type', filters.forecast_type);

    const queryString = params.toString();
    const url = `/forecast-analysis/download${queryString ? `?${queryString}` : ''}`;

    // Use fetch with authentication to download file
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE}${url}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Failed to download forecast data');
    }

    // Get the blob and trigger download
    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = downloadUrl;
    
    // Set filename based on forecast type
    const typePrefix = filters?.forecast_type === 'demand' ? 'demand' : 
                       filters?.forecast_type === 'fulfillment' ? 'fulfillment' : 'both';
    link.download = `forecast_${typePrefix}_${new Date().toISOString().split('T')[0]}.csv`;
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(downloadUrl);
  }

  /**
   * Get SKU-specific chart data (historical + forecast)
   */
  async getSKUChartData(sku: string): Promise<{
    historical: Array<{
      year: number;
      month: number;
      monthDate: string;
      sales: number;
    }>;
    forecast: Array<{
      month: number;
      monthDate: string;
      demand: number;
      fulfillment: number;
    }>;
  }> {
    const response = await this.request<{ success: boolean; data: any }>(
      `/forecast-analysis/sku-chart/${encodeURIComponent(sku)}`
    );

    if (!response.success) {
      throw new Error('Failed to fetch SKU chart data');
    }

    return response.data;
  }

  /**
   * Get list of available brands
   */
  async getBrands(): Promise<string[]> {
    const response = await this.request<{ success: boolean; data: string[] }>(
      `/forecast-analysis/brands`
    );

    if (!response.success) {
      throw new Error('Failed to fetch brands list');
    }

    return response.data;
  }

  async getCategories(brand?: string): Promise<string[]> {
    const params = new URLSearchParams();
    if (brand && brand !== 'all') {
      params.append('brand', brand);
    }
    
    const response = await this.request<{ success: boolean; data: string[] }>(
      `/forecast-analysis/categories${params.toString() ? '?' + params.toString() : ''}`
    );

    if (!response.success) {
      throw new Error('Failed to fetch categories list');
    }

    return response.data;
  }

  /**
   * Get actual vs forecast timeline data
   */
  async getActualVsForecastTimeline(params?: {
    brand?: string;
    category?: string;
    metric?: 'units' | 'revenue';
  }): Promise<{
    timeline: Array<{
      month_label: string;
      month_date: string;
      data_type: 'ACTUAL' | 'FORECAST';
      series_name: string;
      execution_id: string | null;
      units: number;
      revenue: number | null;
      sku_count: number;
      forecast_run_date: string | null;
      line_style: 'solid' | 'dashed';
      line_color: string;
    }>;
    summary: {
      historical_months: number;
      forecast_months: number;
      historical_total_units: number;
      forecast_demand_total_units: number;
      forecast_fulfillment_total_units: number;
      historical_avg_monthly_units: number;
      forecast_demand_avg_monthly_units: number;
      forecast_fulfillment_avg_monthly_units: number;
      capacity_gap_avg_monthly_units: number;
      forecast_runs: Array<{
        execution_id: string;
        run_date: string;
      }>;
    };
  }> {
    const queryParams = new URLSearchParams();
    if (params?.brand && params.brand !== 'all') {
      queryParams.append('brand', params.brand);
    }
    if (params?.category && params.category !== 'all') {
      queryParams.append('category', params.category);
    }
    if (params?.metric) {
      queryParams.append('metric', params.metric);
    }

    const response = await this.request<{ success: boolean; data: any }>(
      `/forecast-analysis/actual-vs-forecast-timeline${queryParams.toString() ? '?' + queryParams.toString() : ''}`
    );

    if (!response.success) {
      throw new Error('Failed to fetch actual vs forecast timeline data');
    }

    return response.data;
  }

  /**
   * Search inventory with filters
   */
  async searchInventory(params?: {
    search?: string;
    brand?: string;
    lifecycle?: string;
    warehouse?: string;
    product_type?: string;
    min_value?: number;
    max_value?: number;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
    page?: number;
    page_size?: number;
  }): Promise<{
    data: Array<{
      sku: string;
      description: string;
      product_type: string;
      brand: string;
      warehouse: string;
      on_hand_qty: number;
      reserved_qty: number;
      available_qty: number;
      unit_cost: number;
      total_value: number;
      lifecycle: string;
    }>;
    pagination: {
      page: number;
      page_size: number;
      total_count: number;
      total_pages: number;
      has_next: boolean;
      has_prev: boolean;
    };
    timestamp: string;
  }> {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.brand && params.brand !== 'All') queryParams.append('brand', params.brand);
    if (params?.lifecycle && params.lifecycle !== 'All') queryParams.append('lifecycle', params.lifecycle);
    if (params?.warehouse && params.warehouse !== 'All') queryParams.append('warehouse', params.warehouse);
    if (params?.product_type && params.product_type !== 'All') queryParams.append('product_type', params.product_type);
    if (params?.min_value !== undefined) queryParams.append('min_value', params.min_value.toString());
    if (params?.max_value !== undefined) queryParams.append('max_value', params.max_value.toString());
    if (params?.sort_by) queryParams.append('sort_by', params.sort_by);
    if (params?.sort_order) queryParams.append('sort_order', params.sort_order);
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.page_size) queryParams.append('page_size', params.page_size.toString());

    return await this.request<any>(
      `/inventory-search/search${queryParams.toString() ? '?' + queryParams.toString() : ''}`
    );
  }

  /**
   * Get inventory summary statistics
   */
  async getInventorySummary(): Promise<{
    summary: {
      total_skus: number;
      total_on_hand: number;
      total_reserved: number;
      total_available: number;
      total_value: number;
      warehouse_count: number;
    };
    by_lifecycle: Array<{
      lifecycle: string;
      sku_count: number;
      on_hand_qty: number;
      total_value: number;
    }>;
    by_warehouse: Array<{
      warehouse: string;
      sku_count: number;
      on_hand_qty: number;
      total_value: number;
    }>;
    timestamp: string;
  }> {
    return await this.request<any>('/inventory-search/summary');
  }

  /**
   * Get inventory filter options
   */
  async getInventoryFilters(): Promise<{
    brands: string[];
    lifecycles: string[];
    warehouses: string[];
    product_types: Array<{
      value: string;
      label: string;
    }>;
    timestamp: string;
  }> {
    return await this.request<any>('/inventory-search/filters');
  }
}

export const extendedApiService = new ExtendedApiService(); 