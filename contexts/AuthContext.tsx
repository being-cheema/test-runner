/**
 * Authentication Context
 * Provides authentication state and methods throughout the app
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authService, User } from '../services/auth';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: () => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    setIsLoading(true);
    
    // Check for OAuth callback
    const isCallback = authService.checkForAuthCallback();
    
    if (authService.isAuthenticated()) {
      // Try to get user from storage first
      let storedUser = authService.getUser();
      
      if (storedUser) {
        setUser(storedUser);
      }
      
      // Fetch latest user data from API
      try {
        const fetchedUser = await authService.fetchCurrentUser();
        if (fetchedUser) {
          setUser(fetchedUser);
        } else if (!storedUser) {
          // No user data available, logout
          await logout();
        }
      } catch (error) {
        console.error('Failed to fetch user on init:', error);
        // Keep stored user if API fails
      }
    }
    
    setIsLoading(false);
  };

  const login = () => {
    authService.initiateStravaLogin();
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const refreshUser = async () => {
    const fetchedUser = await authService.fetchCurrentUser();
    if (fetchedUser) {
      setUser(fetchedUser);
    }
  };

  const value = {
    user,
    isAuthenticated: !!user && authService.isAuthenticated(),
    isLoading,
    login,
    logout,
    refreshUser,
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
