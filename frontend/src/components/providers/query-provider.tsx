'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Cache for 15 minutes before considering data stale (matches most dashboard cards)
            staleTime: 15 * 60 * 1000, // 15 minutes
            
            // Keep unused data in cache for 30 minutes
            gcTime: 30 * 60 * 1000, // 30 minutes (formerly cacheTime)
            
            // Retry failed requests once after 1 second
            retry: 1,
            retryDelay: 1000,
            
            // Don't refetch on window focus or reconnect (reduces API calls)
            refetchOnWindowFocus: false,
            refetchOnReconnect: false,
            
            // Refetch on mount if data is stale (ensures fresh data after navigation)
            refetchOnMount: true,
          },
          mutations: {
            // Retry mutations once
            retry: 1,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
