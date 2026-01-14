/**
 * Authentication Service
 * Handles Strava OAuth flow and deep link callbacks
 */

import { api } from './api';

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  user_id?: string;
  username?: string;
  first_name?: string;
  last_name?: string;
}

export interface User {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
  email?: string;
}

class AuthService {
  /**
   * Initialize Strava OAuth flow
   * Opens system browser or redirects to Strava authorization
   */
  initiateStravaLogin() {
    const authUrl = 'https://api.eroderunnersclub.com/strava/connect/';
    
    // For web: redirect directly
    if (typeof window !== 'undefined') {
      window.location.href = authUrl;
    }
  }

  /**
   * Handle OAuth callback with tokens
   * Called when deep link returns from OAuth flow
   */
  async handleAuthCallback(params: URLSearchParams): Promise<boolean> {
    const error = params.get('error');
    if (error) {
      console.error('Auth error:', error);
      return false;
    }

    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');

    if (!accessToken || !refreshToken) {
      console.error('Missing tokens in callback');
      return false;
    }

    // Store tokens
    api.setTokens(accessToken, refreshToken);

    // Store user info if provided
    const user = {
      id: params.get('user_id') || '',
      username: params.get('username') || '',
      first_name: params.get('first_name') || '',
      last_name: params.get('last_name') || '',
    };

    this.storeUser(user);

    return true;
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return api.isAuthenticated();
  }

  /**
   * Get stored user data
   */
  getUser(): User | null {
    if (typeof window === 'undefined') return null;
    
    const userJson = localStorage.getItem('user');
    if (!userJson) return null;

    try {
      return JSON.parse(userJson);
    } catch {
      return null;
    }
  }

  /**
   * Store user data
   */
  private storeUser(user: User) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(user));
    }
  }

  /**
   * Logout user
   */
  async logout() {
    await api.logout();
  }

  /**
   * Fetch current user profile from API
   */
  async fetchCurrentUser(): Promise<User | null> {
    try {
      const response = await api.getCurrentUser();
      if (response.success && response.data) {
        const userData = response.data;
        const user: User = {
          id: userData.id,
          username: userData.username,
          first_name: userData.first_name,
          last_name: userData.last_name,
          email: userData.email,
        };
        this.storeUser(user);
        return user;
      }
      return null;
    } catch (error) {
      console.error('Failed to fetch user:', error);
      return null;
    }
  }

  /**
   * Check and handle OAuth callback URL
   * Returns true if this is an OAuth callback
   */
  checkForAuthCallback(): boolean {
    if (typeof window === 'undefined') return false;

    const url = new URL(window.location.href);
    
    // Check for deep link scheme
    if (url.protocol === 'eroderunnersclub:' && url.hostname === 'auth-callback') {
      const params = new URLSearchParams(url.search);
      this.handleAuthCallback(params);
      return true;
    }

    // Check for web callback
    if (url.searchParams.has('access_token')) {
      this.handleAuthCallback(url.searchParams);
      // Clean up URL
      window.history.replaceState({}, document.title, url.pathname);
      return true;
    }

    return false;
  }
}

export const authService = new AuthService();
export default authService;
