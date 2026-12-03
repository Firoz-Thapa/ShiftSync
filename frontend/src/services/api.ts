import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { APP_CONFIG } from '../constants';
import { ApiResponse, ApiError } from '../types/api';

const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/accept-invitation'];

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: APP_CONFIG.apiUrl,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('shiftsync_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor to handle errors
    this.api.interceptors.response.use(
      (response: AxiosResponse) => response,
      (error) => {
        // A 401 from a public auth endpoint means bad credentials, not an expired session,
        // so let the caller show the error instead of reloading the page.
        const isPublicAuthRequest = PUBLIC_AUTH_PATHS.some((path) => error.config?.url?.endsWith(path));
        if (error.response?.status === 401 && !isPublicAuthRequest) {
          localStorage.removeItem('shiftsync_token');
          if (window.location.pathname !== '/login') {
            window.location.href = '/login';
          }
        }
        
        const apiError: ApiError = {
          message: error.response?.data?.message || 'An unexpected error occurred',
          status: error.response?.status || 500,
          errors: error.response?.data?.errors,
        };
        
        return Promise.reject(apiError);
      }
    );
  }

  // Generic API methods
  async get<T>(url: string, params?: any): Promise<T> {
    const response = await this.api.get<ApiResponse<T>>(url, { params });
    return response.data.data;
  }

  async post<T>(url: string, data?: any): Promise<T> {
    const response = await this.api.post<ApiResponse<T>>(url, data);
    return response.data.data;
  }

  async put<T>(url: string, data?: any): Promise<T> {
    const response = await this.api.put<ApiResponse<T>>(url, data);
    return response.data.data;
  }

  async delete<T>(url: string): Promise<T> {
    const response = await this.api.delete<ApiResponse<T>>(url);
    return response.data.data;
  }

  async patch<T>(url: string, data?: any): Promise<T> {
    const response = await this.api.patch<ApiResponse<T>>(url, data);
    return response.data.data;
  }

  // Health check
  async healthCheck(): Promise<{ status: string; message: string }> {
    return this.get('/health');
  }
}

export const apiService = new ApiService();