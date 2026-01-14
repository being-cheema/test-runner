/**
 * API Client for Erode Runners Club
 * Handles all HTTP requests to the backend API with authentication
 */
import { apiLogger } from './logger';

const API_BASE_URL = 'https://api.eroderunnersclub.com';

interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  meta?: {
    timestamp: string;
  };
  error?: string;
}

interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination?: {
    page: number;
    perPage: number;
    total: number;
    totalPages: number;
  };
}

class ApiClient {
  private baseURL: string;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
    this.loadTokensFromStorage();
  }

  // Token Management
  private loadTokensFromStorage() {
    if (typeof window !== 'undefined') {
      this.accessToken = localStorage.getItem('access_token');
      this.refreshToken = localStorage.getItem('refresh_token');
    }
  }

  setTokens(accessToken: string, refreshToken: string) {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken;
    if (typeof window !== 'undefined') {
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('refresh_token', refreshToken);
    }
  }

  clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      localStorage.removeItem('user');
    }
  }

  getAccessToken() {
    return this.accessToken;
  }

  isAuthenticated() {
    return !!this.accessToken;
  }

  // HTTP Request Helper
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (this.accessToken) {
      headers['Authorization'] = `Bearer ${this.accessToken}`;
    }

    // Log the request
    const logId = apiLogger.logRequest(
      options.method || 'GET',
      url,
      headers,
      options.body
    );
    const startTime = Date.now();

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const duration = Date.now() - startTime;

      // Handle 401 Unauthorized - try to refresh token
      if (response.status === 401 && this.refreshToken) {
        const refreshed = await this.refreshAccessToken();
        if (refreshed) {
          // Retry the original request with new token
          headers['Authorization'] = `Bearer ${this.accessToken}`;
          const retryResponse = await fetch(url, { ...options, headers });
          const retryDuration = Date.now() - startTime;
          
          if (!retryResponse.ok) {
            const errorData = await retryResponse.json().catch(() => ({}));
            apiLogger.logError(logId, errorData.error || `HTTP ${retryResponse.status}`, retryResponse.status);
            throw new Error(`HTTP error! status: ${retryResponse.status}`);
          }
          
          const retryData = await retryResponse.json();
          apiLogger.logResponse(logId, retryResponse.status, retryData, retryDuration);
          return retryData;
        } else {
          // Refresh failed, clear tokens and throw error
          this.clearTokens();
          apiLogger.logError(logId, 'Authentication failed. Please login again.', 401);
          throw new Error('Authentication failed. Please login again.');
        }
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || `HTTP error! status: ${response.status}`;
        apiLogger.logError(logId, errorMessage, response.status);
        throw new Error(errorMessage);
      }

      const data = await response.json();
      apiLogger.logResponse(logId, response.status, data, duration);
      return data;
    } catch (error) {
      const duration = Date.now() - startTime;
      apiLogger.logError(logId, error as Error);
      console.error('API Request Error:', error);
      throw error;
    }
  }

  // Authentication Endpoints
  async refreshAccessToken(): Promise<boolean> {
    if (!this.refreshToken) return false;

    try {
      const response = await fetch(`${this.baseURL}/api/auth/refresh/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: this.refreshToken }),
      });

      if (response.ok) {
        const data = await response.json();
        this.setTokens(data.access_token, data.refresh_token);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  async logout(): Promise<void> {
    if (this.refreshToken) {
      try {
        await this.request('/api/auth/logout/', {
          method: 'POST',
          body: JSON.stringify({ refresh_token: this.refreshToken }),
        });
      } catch (error) {
        console.error('Logout error:', error);
      }
    }
    this.clearTokens();
  }

  async getCurrentUser() {
    return this.request<ApiResponse>('/api/auth/me/');
  }

  // Dashboard
  async getDashboard() {
    return this.request<ApiResponse>('/api/dashboard/');
  }

  // Users
  async getUserProfile() {
    return this.request<ApiResponse>('/api/user/profile/');
  }

  async getUsers() {
    return this.request<ApiResponse>('/api/users/');
  }

  async getUser(userId: string) {
    return this.request<ApiResponse>(`/api/users/${userId}/`);
  }

  // Activities
  async getActivities(params?: {
    type?: string;
    date_from?: string;
    date_to?: string;
    page?: number;
  }) {
    const queryParams = new URLSearchParams(params as any).toString();
    const endpoint = `/api/activities/${queryParams ? `?${queryParams}` : ''}`;
    return this.request<PaginatedResponse<any>>(endpoint);
  }

  async getActivity(activityId: string) {
    return this.request<ApiResponse>(`/api/activities/${activityId}/`);
  }

  async createActivity(data: any) {
    return this.request<ApiResponse>('/api/activities/', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateActivity(activityId: string, data: any) {
    return this.request<ApiResponse>(`/api/activities/${activityId}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteActivity(activityId: string) {
    return this.request(`/api/activities/${activityId}/`, {
      method: 'DELETE',
    });
  }

  // Races
  async getRaces(params?: { status?: 'upcoming' | 'past' }) {
    const queryParams = new URLSearchParams(params as any).toString();
    const endpoint = `/api/races/${queryParams ? `?${queryParams}` : ''}`;
    return this.request<ApiResponse>(endpoint);
  }

  async getRace(raceId: string) {
    return this.request<ApiResponse>(`/api/races/${raceId}/`);
  }

  async registerForRace(raceId: string) {
    return this.request<ApiResponse>(`/api/races/${raceId}/register/`, {
      method: 'POST',
    });
  }

  // Blogs
  async getBlogs(params?: { category?: string }) {
    const queryParams = new URLSearchParams(params as any).toString();
    const endpoint = `/api/blogs/${queryParams ? `?${queryParams}` : ''}`;
    return this.request<ApiResponse>(endpoint);
  }

  async getBlog(blogId: string) {
    return this.request<ApiResponse>(`/api/blogs/${blogId}/`);
  }

  async likeBlog(blogId: string) {
    return this.request<ApiResponse>(`/api/blogs/${blogId}/like/`, {
      method: 'POST',
    });
  }

  // Leaderboard
  async getMonthlyLeaderboard(params?: { period?: string; limit?: number }) {
    const queryParams = new URLSearchParams(params as any).toString();
    const endpoint = `/api/leaderboard/monthly/${queryParams ? `?${queryParams}` : ''}`;
    return this.request<ApiResponse>(endpoint);
  }

  async getAllTimeLeaderboard(params?: { limit?: number }) {
    const queryParams = new URLSearchParams(params as any).toString();
    const endpoint = `/api/leaderboard/alltime/${queryParams ? `?${queryParams}` : ''}`;
    return this.request<ApiResponse>(endpoint);
  }

  async getChallenges() {
    return this.request<ApiResponse>('/api/leaderboard/challenges/');
  }

  // Statistics
  async getMonthlyStats(params?: { month?: string; year?: string }) {
    const queryParams = new URLSearchParams(params as any).toString();
    const endpoint = `/api/statistics/monthly/${queryParams ? `?${queryParams}` : ''}`;
    return this.request<ApiResponse>(endpoint);
  }

  async getWeeklyStats() {
    return this.request<ApiResponse>('/api/statistics/weekly/');
  }

  async getAchievements() {
    return this.request<ApiResponse>('/api/statistics/achievements/');
  }

  // Training Plans
  async getTrainingPlans() {
    return this.request<ApiResponse>('/api/training-plans/');
  }

  async getTrainingPlan(planId: string) {
    return this.request<ApiResponse>(`/api/training-plans/${planId}/`);
  }

  async startTrainingPlan(planId: string) {
    return this.request<ApiResponse>(`/api/training-plans/${planId}/start/`, {
      method: 'POST',
    });
  }

  async completeWorkout(planId: string, workoutId: string) {
    return this.request<ApiResponse>(
      `/api/training-plans/${planId}/workouts/${workoutId}/complete/`,
      {
        method: 'PUT',
        body: JSON.stringify({ completed: true }),
      }
    );
  }

  // Strava Integration
  async getStravaStatus() {
    return this.request<ApiResponse>('/strava/status/');
  }

  async triggerStravaSync() {
    return this.request<ApiResponse>('/strava/sync/', {
      method: 'POST',
    });
  }
}

// Export singleton instance
export const api = new ApiClient();
export default api;
