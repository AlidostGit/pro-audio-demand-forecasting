'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { apiService } from '@/lib/api';

interface User {
  id: number;
  email: string;
  role: string;
  name?: string;  // Optional: Display name (extracted from email or profile)
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ROLE_PERMISSIONS = {
  SuperAdmin: ['users.manage', 'forecast.run', 'publish.run', 'qa.review', 'results.read', 'dashboard.read', 'analysis.read', 'settings.read'],
  Admin: ['users.manage', 'forecast.run', 'publish.run', 'qa.review', 'results.read', 'dashboard.read', 'analysis.read', 'settings.read'],
  Analyst: ['qa.review', 'results.read', 'dashboard.read', 'analysis.read', 'settings.read'], // No forecast.run permission
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setIsLoading(false);
        return;
      }

      const result = await apiService.verifyAuth(token);

      if (result.success && result.user) {
        // Add name if not present (extract from email)
        const userWithName = {
          ...result.user,
          name: result.user.name || result.user.email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
        };
        setUser(userWithName);
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    } catch (error) {
      console.error('Auth check failed:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const result = await apiService.login(email, password);

      if (result.success && result.access_token && result.user) {
        // Add name if not present (extract from email)
        const userWithName = {
          ...result.user,
          name: result.user.name || result.user.email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())
        };
        
        // Store token and user data
        localStorage.setItem('token', result.access_token);
        localStorage.setItem('user', JSON.stringify(userWithName));
        setUser(userWithName);
        
        // Trigger redirect based on role
        setTimeout(() => {
          if (result.user.role === 'SuperAdmin') {
            router.push('/dashboard'); // SuperAdmin goes to main dashboard, can access user management from there
          } else {
            router.push('/dashboard');
          }
        }, 1000); // Small delay to show success message
        
        return { success: true };
      } else {
        return { success: false, message: result.error || 'Login failed' };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: 'Connection error' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    router.push('/login');
  };

  const hasPermission = (permission: string) => {
    if (!user) return false;
    const userPermissions = ROLE_PERMISSIONS[user.role as keyof typeof ROLE_PERMISSIONS] || [];
    return userPermissions.includes(permission);
  };

  // Redirect logic
  useEffect(() => {
    if (!isLoading) {
      const isAuthPage = pathname === '/login';
      const isPublicPage = ['/login'].includes(pathname);

      if (!user && !isPublicPage) {
        router.push('/login');
      } else if (user && isAuthPage) {
        // Redirect authenticated users away from login page to main dashboard
        router.push('/dashboard');
      }
    }
  }, [user, isLoading, pathname, router]);

  const value = {
    user,
    isLoading,
    login,
    logout,
    hasPermission,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
