// API Configuration and Services for Frontend-Backend Integration

import { API_BASE } from './apiBase';

// Base API client with error handling
class ApiClient {
  private baseURL: string;

  constructor(baseURL: string = API_BASE) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }

  // GET request
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  // POST request
  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // PUT request
  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  // DELETE request
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

// Create API client instance
const apiClient = new ApiClient();

// Forecast Service
export const forecastService = {
  // Get all forecasts
  getForecasts: () => apiClient.get('/forecasts'),
  
  // Get forecast by ID
  getForecast: (id: string) => apiClient.get(`/forecasts/${id}`),
  
  // Create new forecast
  createForecast: (data: any) => apiClient.post('/forecasts', data),
  
  // Get forecast results
  getResults: (forecastId: string) => apiClient.get(`/results/${forecastId}`),
  
  // Get forecast analysis
  getAnalysis: (forecastId: string) => apiClient.get(`/analysis/${forecastId}`),
};

// Category Service
export const categoryService = {
  // Get all categories
  getCategories: () => apiClient.get('/categories'),
  
  // Get category forecast
  getCategoryForecast: (categoryId: string) => apiClient.get(`/categories/${categoryId}/forecast`),
  
  // Update category forecast
  updateCategoryForecast: (categoryId: string, data: any) => 
    apiClient.put(`/categories/${categoryId}/forecast`, data),
};

// QA Service
export const qaService = {
  // Get QA metrics
  getMetrics: () => apiClient.get('/qa/metrics'),
  
  // Get QA report
  getReport: (forecastId: string) => apiClient.get(`/qa/report/${forecastId}`),
  
  // Submit QA feedback
  submitFeedback: (data: any) => apiClient.post('/qa/feedback', data),
};

// Analysis Service
export const analysisService = {
  // Get forecast accuracy
  getAccuracy: (forecastId: string) => apiClient.get(`/analysis/accuracy/${forecastId}`),
  
  // Get trend analysis
  getTrends: (forecastId: string) => apiClient.get(`/analysis/trends/${forecastId}`),
  
  // Get performance metrics
  getPerformance: () => apiClient.get('/analysis/performance'),
};

// Comparison Service
export const comparisonService = {
  // Compare forecasts
  compare: (forecastIds: string[]) => 
    apiClient.post('/comparison', { forecast_ids: forecastIds }),
  
  // Get comparison report
  getReport: (comparisonId: string) => apiClient.get(`/comparison/${comparisonId}/report`),
};

// Admin Service
export const adminService = {
  // System health
  getSystemHealth: () => apiClient.get('/admin/health'),
  
  // System stats
  getSystemStats: () => apiClient.get('/admin/stats'),
  
  // User management
  getUsers: () => apiClient.get('/admin/users'),
  createUser: (userData: any) => apiClient.post('/admin/users', userData),
  updateUser: (userId: string, userData: any) => apiClient.put(`/admin/users/${userId}`, userData),
  deleteUser: (userId: string) => apiClient.delete(`/admin/users/${userId}`),
  
  // Database management
  getDatabaseStats: () => apiClient.get('/admin/database/stats'),
  backupDatabase: () => apiClient.post('/admin/database/backup'),
  
  // ML Model management
  getModels: () => apiClient.get('/admin/models'),
  trainModel: (modelConfig: any) => apiClient.post('/admin/models/train', modelConfig),
  deployModel: (modelId: string) => apiClient.post(`/admin/models/${modelId}/deploy`),
};

// Utility functions
export const apiUtils = {
  // Check API health
  checkHealth: async (): Promise<boolean> => {
    try {
      await apiClient.get('/health');
      return true;
    } catch {
      return false;
    }
  },
  
  // Format API error messages
  formatError: (error: any): string => {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.message) {
      return error.message;
    }
    return 'An unexpected error occurred';
  },
};

// Types for TypeScript
export interface ForecastData {
  id: string;
  name: string;
  category: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
  updatedAt: string;
  results?: any;
}

export interface CategoryData {
  id: string;
  name: string;
  description: string;
  forecastCount: number;
  lastForecast: string;
}

export interface SystemStats {
  activeUsers: number;
  totalForecasts: number;
  databaseSize: string;
  cpuUsage: string;
  memoryUsage: string;
  uptime: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'analyst' | 'viewer';
  status: 'active' | 'inactive';
  lastLogin: string;
  createdAt: string;
}

export default apiClient;
