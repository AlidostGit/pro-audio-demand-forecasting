/**
 * API Base Configuration
 * Single source of truth for API endpoints
 */

// Use environment variable or fall back to localhost for development
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

/**
 * Wrapper around fetch with consistent API base URL
 * @param endpoint - API endpoint (e.g., '/health', '/forecast')
 * @param options - Standard fetch options
 * @returns Promise<Response>
 */
export async function apiFetch(endpoint: string, options?: RequestInit): Promise<Response> {
  const url = `${API_BASE}${endpoint}`;
  
  const defaultOptions: RequestInit = {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  };

  const mergedOptions = {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...options?.headers,
    },
  };

  return fetch(url, mergedOptions);
}

/**
 * Wrapper for JSON responses
 * @param endpoint - API endpoint
 * @param options - Standard fetch options
 * @returns Promise<any>
 */
export async function apiFetchJson(endpoint: string, options?: RequestInit): Promise<any> {
  const response = await apiFetch(endpoint, options);
  
  if (!response.ok) {
    throw new Error(`API request failed: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}