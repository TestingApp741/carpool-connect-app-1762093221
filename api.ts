import { Platform } from 'react-native';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

interface ApiConfig {
  baseUrl: string;
  timeout: number;
  headers: Record<string, string>;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // Unix timestamp in ms
}

interface UserCredentials {
  email: string;
  password: string;
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: 'driver' | 'passenger';
  avatarUrl?: string;
  phoneNumber?: string;
}

interface RideOffer {
  id: string;
  driverId: string;
  origin: string;
  destination: string;
  date: string; // ISO 8601 date string
  time: string; // ISO 8601 time string
  availableSeats: number;
  price?: number;
  description?: string;
}

interface RideRequest {
  id: string;
  rideOfferId: string;
  passengerId: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'rejected';
  requestedAt: string; // ISO 8601 datetime string
}

interface Notification {
  id: string;
  type: 'ride_request' | 'ride_update' | 'chat_message' | 'system';
  message: string;
  createdAt: string; // ISO 8601 datetime string
  read: boolean;
  relatedRideId?: string;
  relatedUserId?: string;
}

interface ChatMessage {
  id: string;
  chatId: string;
  senderId: string;
  content: string;
  sentAt: string; // ISO 8601 datetime string
}

interface RatingReview {
  id: string;
  rideId: string;
  reviewerId: string;
  revieweeId: string;
  rating: number; // 1 to 5
  comment?: string;
  createdAt: string; // ISO 8601 datetime string
}

interface PaymentMethod {
  id: string;
  type: 'credit_card' | 'paypal' | 'apple_pay' | 'google_pay';
  last4?: string;
  expiryMonth?: number;
  expiryYear?: number;
  billingAddress?: string;
}

interface PaymentTransaction {
  id: string;
  rideId: string;
  amount: number;
  currency: string;
  methodId: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  createdAt: string; // ISO 8601 datetime string
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'moderator';
  active: boolean;
}

interface ApiError {
  status: number;
  message: string;
  details?: any;
}

type RequestOptions = {
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: any;
  signal?: AbortSignal;
};

class ApiClient {
  private static instance: ApiClient;
  private config: ApiConfig;
  private tokens: AuthTokens | null = null;
  private refreshInProgress: Promise<void> | null = null;
  private observers: Map<string, Set<(data: any) => void>> = new Map();

  private constructor(config: ApiConfig) {
    this.config = config;
  }

  public static getInstance(): ApiClient {
    if (!ApiClient.instance) {
      const baseUrl = Platform.select({
        ios: 'https://api.carpoolapp.com',
        android: 'https://api.carpoolapp.com',
        default: 'https://api.carpoolapp.com',
      })!;
      ApiClient.instance = new ApiClient({
        baseUrl,
        timeout: 15000,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      });
    }
    return ApiClient.instance;
  }

  public setTokens(tokens: AuthTokens) {
    this.tokens = tokens;
  }

  public clearTokens() {
    this.tokens = null;
  }

  private async refreshToken(): Promise<void> {
    if (!this.tokens) throw new Error('No tokens to refresh');
    if (this.refreshInProgress) return this.refreshInProgress;

    this.refreshInProgress = (async () => {
      try {
        const response = await fetch(`${this.config.baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ refreshToken: this.tokens!.refreshToken }),
        });
        if (!response.ok) {
          this.clearTokens();
          throw new Error('Failed to refresh token');
        }
        const data = await response.json();
        this.tokens = {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          expiresAt: Date.now() + data.expiresIn * 1000,
        };
      } finally {
        this.refreshInProgress = null;
      }
    })();

    return this.refreshInProgress;
  }

  private async request<T>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const url = `${this.config.baseUrl}${endpoint}`;
    const headers = {
      ...this.config.headers,
      ...options.headers,
    };

    if (this.tokens?.accessToken) {
      headers['Authorization'] = `Bearer ${this.tokens.accessToken}`;
    }

    const fetchOptions: RequestInit = {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    };

    let response = await fetch(url, fetchOptions);

    if (response.status === 401 && this.tokens?.refreshToken) {
      try {
        await this.refreshToken();
        headers['Authorization'] = `Bearer ${this.tokens!.accessToken}`;
        response = await fetch(url, { ...fetchOptions, headers });
      } catch {
        throw { status: 401, message: 'Unauthorized - token refresh failed' } as ApiError;
      }
    }

    if (!response.ok) {
      const errorBody = await response.text();
      let errorMessage = response.statusText;
      try {
        const errorJson = JSON.parse(errorBody);
        errorMessage = errorJson.message || errorMessage;
      } catch {
        // ignore JSON parse error
      }
      throw { status: response.status, message: errorMessage, details: errorBody } as ApiError;
    }

    if (response.status === 204) {
      // No content
      return undefined as unknown as T;
    }

    const data = await response.json();
    return data as T;
  }

  // Authentication

  public async registerUser(credentials: UserCredentials, name: string, role: 'driver' | 'passenger'): Promise<UserProfile> {
    return this.request<UserProfile>('/auth/register', {
      method: 'POST',
      body: { ...credentials, name, role },
    });
  }

  public async loginUser(credentials: UserCredentials): Promise<AuthTokens> {
    const data = await this.request<{ accessToken: string; refreshToken: string; expiresIn: number }>('/auth/login', {
      method: 'POST',
      body: credentials,
    });
    const tokens: AuthTokens = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      expiresAt: Date.now() + data.expiresIn * 1000,
    };
    this.setTokens(tokens);
    return tokens;
  }

  public async logoutUser(): Promise<void> {
    if (!this.tokens) return;
    await this.request<void>('/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.tokens.accessToken}` },
    });
    this.clearTokens();
  }

  public async getUserProfile(): Promise<UserProfile> {
    return this.request<UserProfile>('/users/me');
  }

  public async updateUserProfile(profileUpdates: Partial<UserProfile>): Promise<UserProfile> {
    return this.request<UserProfile>('/users/me', {
      method: 'PUT',
      body: profileUpdates,
    });
  }

  // Ride Offers

  public async createRideOffer(offer: Omit<RideOffer, 'id' | 'driverId'>): Promise<RideOffer> {
    return this.request<RideOffer>('/rides', {
      method: 'POST',
      body: offer,
    });
  }

  public async getRideOffer(id: string): Promise<RideOffer> {
    return this.request<RideOffer>(`/rides/${id}`);
  }

  public async searchRideOffers(
    origin?: string,
    destination?: string,
    date?: string
  ): Promise<RideOffer[]> {
    const params = new URLSearchParams();
    if (origin) params.append('origin', origin);
    if (destination) params.append('destination', destination);
    if (date) params.append('date', date);
    return this.request<RideOffer[]>(`/rides?${params.toString()}`);
  }

  public async updateRideOffer(id: string, updates: Partial<RideOffer>): Promise<RideOffer> {
    return this.request<RideOffer>(`/rides/${id}`, {
      method: 'PUT',
      body: updates,
    });
  }

  public async deleteRideOffer(id: string): Promise<void> {
    return this.request<void>(`/rides/${id}`, {
      method: 'DELETE',
    });
  }

  // Ride Requests

  public async requestToJoinRide(rideOfferId: string): Promise<RideRequest> {
    return this.request<RideRequest>('/ride-requests', {
      method: 'POST',
      body: { rideOfferId },
    });
  }

  public async getRideRequestsForRide(rideOfferId: string): Promise<RideRequest[]> {
    return this.request<RideRequest[]>(`/ride-requests?rideOfferId=${rideOfferId}`);
  }

  public async updateRideRequestStatus(requestId: string, status: RideRequest['status']): Promise<RideRequest> {
    return this.request<RideRequest>(`/ride-requests/${requestId}`, {
      method: 'PATCH',
      body: { status },
    });
  }

  // Notifications

  public async getNotifications(): Promise<Notification[]> {
    return this.request<Notification[]>('/notifications');
  }

  public async markNotificationAsRead(notificationId: string): Promise<void> {
    return this.request<void>(`/notifications/${notificationId}/read`, {
      method: 'POST',
    });
  }

  // Observer pattern for real-time notifications

  public subscribe(eventType: string, callback: (data: any) => void): void {
    if (!this.observers.has(eventType)) {
      this.observers.set(eventType, new Set());
    }
    this.observers.get(eventType)!.add(callback);
  }

  public unsubscribe(eventType: string, callback: (data: any) => void): void {
    this.observers.get(eventType)?.delete(callback);
  }

  private notify(eventType: string, data: any): void {
    this.observers.get(eventType)?.forEach((callback) => {
      try {
        callback(data);
      } catch {
        // swallow errors in observers
      }
    });
  }

  // Chat

  public async sendMessage(chatId: string, content: string): Promise<ChatMessage> {
    return this.request<ChatMessage>(`/chats/${chatId}/messages`, {
      method: 'POST',
      body: { content },
    });
  }

  public async getChatMessages(chatId: string, limit = 50): Promise<ChatMessage[]> {
    return this.request<ChatMessage[]>(`/chats/${chatId}/messages?limit=${limit}`);
  }

  // Ratings and Reviews

  public async submitRatingReview(review: Omit<RatingReview, 'id' | 'createdAt'>): Promise<RatingReview> {
    return this.request<RatingReview>('/ratings', {
      method: 'POST',
      body: review,
    });
  }

  public async getRatingsForUser(userId: string): Promise<RatingReview[]> {
    return this.request<RatingReview[]>(`/ratings?revieweeId=${userId}`);
  }

  // Payments

  public async addPaymentMethod(method: Omit<PaymentMethod, 'id'>): Promise<PaymentMethod> {
    return this.request<PaymentMethod>('/payments/methods', {
      method: 'POST',
      body: method,
    });
  }

  public async getPaymentMethods(): Promise<PaymentMethod[]> {
    return this.request<PaymentMethod[]>('/payments/methods');
  }

  public async processPayment(transaction: Omit<PaymentTransaction, 'id' | 'status' | 'createdAt'>): Promise<PaymentTransaction> {
    return this.request<PaymentTransaction>('/payments/transactions', {
      method: 'POST',
      body: transaction,
    });
  }

  // Admin

  public async getUsersForAdmin(): Promise<UserProfile[]> {
    return this.request<UserProfile[]>('/admin/users');
  }

  public async updateUserStatus(userId: string, active: boolean): Promise<UserProfile> {
    return this.request<UserProfile>(`/admin/users/${userId}`, {
      method: 'PATCH',
      body: { active },
    });
  }

  public async getAppStatistics(): Promise<Record<string, any>> {
    return this.request<Record<string, any>>('/admin/statistics');
  }
}

export {
  ApiClient,
  ApiError,
  AuthTokens,
  UserCredentials,
  UserProfile,
  RideOffer,
  RideRequest,
  Notification,
  ChatMessage,
  RatingReview,
  PaymentMethod,
  PaymentTransaction,
  AdminUser,
};