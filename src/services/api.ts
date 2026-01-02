import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.apiUrl || 'https://lgchauffeurs.com';

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: any;
  headers?: Record<string, string>;
}

class ApiService {
  private sessionCookie: string | null = null;

  async init() {
    this.sessionCookie = await AsyncStorage.getItem('sessionCookie');
  }

  async setSession(cookie: string) {
    this.sessionCookie = cookie;
    await AsyncStorage.setItem('sessionCookie', cookie);
  }

  async clearSession() {
    this.sessionCookie = null;
    await AsyncStorage.removeItem('sessionCookie');
  }

  async request<T>(endpoint: string, options: ApiOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {} } = options;

    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    if (this.sessionCookie) {
      requestHeaders['Cookie'] = this.sessionCookie;
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'include',
    });

    // Capture session cookie from response
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) {
      await this.setSession(setCookie);
    }

    if (!response.ok) {
      if (response.status === 401) {
        await this.clearSession();
        throw new Error('UNAUTHORIZED');
      }
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  }

  // Auth endpoints
  async login(email: string, password: string) {
    return this.request('/api/driver/login', {
      method: 'POST',
      body: { email, password },
    });
  }

  async logout() {
    const result = await this.request('/api/driver/logout', { method: 'POST' });
    await this.clearSession();
    return result;
  }

  async getMe() {
    return this.request<{ id: string; name: string; email: string }>('/api/driver/me');
  }

  async getStats() {
    return this.request<{ todayCount: number; todayCompleted: number; totalCount: number }>('/api/driver/stats');
  }

  // Bookings
  async getBookings(filter: 'today' | 'tomorrow' | 'all' = 'today') {
    return this.request<any[]>(`/api/driver/bookings?filter=${filter}`);
  }

  async getBooking(id: string) {
    return this.request<any>(`/api/bookings/${id}`);
  }

  async updateDriverStatus(
    bookingId: string,
    driverStatus: string,
    options?: {
      driverNotes?: string;
      actualPaymentMethod?: string;
      actualPricePaid?: string;
      latitude?: number;
      longitude?: number;
    }
  ) {
    return this.request(`/api/bookings/${bookingId}/driver-status`, {
      method: 'PATCH',
      body: { driverStatus, ...options },
    });
  }

  // Push notifications
  async registerPushToken(expoPushToken: string) {
    return this.request('/api/driver/expo-push-token', {
      method: 'POST',
      body: { token: expoPushToken },
    });
  }
}

export const api = new ApiService();
