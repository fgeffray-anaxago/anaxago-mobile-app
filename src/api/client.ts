// ============================================================
// Anaxago Mobile — REST API Client (fetch + auth)
// No import from auth.store — uses tokenStore to break cycle.
// ============================================================

import { config } from '@/src/config/env';
import { tokenStore } from '@/src/auth/token.store';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
  method?: HttpMethod;
  body?: Record<string, unknown> | FormData;
  headers?: Record<string, string>;
  /** Skip auth header (for login, public routes) */
  public?: boolean;
  /** Abort signal */
  signal?: AbortSignal;
}

export interface ApiError {
  status: number;
  message: string;
  errors?: Record<string, string[]>;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  // --- Core request ---
  async request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { method = 'GET', body, headers = {}, public: isPublic, signal } = options;

    const url = `${this.baseUrl}${endpoint}`;

    const requestHeaders: Record<string, string> = {
      Accept: 'application/ld+json',
      // Skip ngrok browser warning page in dev (returns HTML otherwise)
      ...(config.IS_DEV ? { 'ngrok-skip-browser-warning': 'true' } : {}),
      ...headers,
    };

    // Auth header
    if (!isPublic) {
      const token = tokenStore.getAccessToken();
      if (token) {
        requestHeaders['Authorization'] = `Bearer ${token}`;
      }
    }

    // Content-Type (skip for FormData — browser sets it with boundary)
    if (body && !(body instanceof FormData)) {
      requestHeaders['Content-Type'] = 'application/json';
    }

    const response = await fetch(url, {
      method,
      headers: requestHeaders,
      body: body
        ? body instanceof FormData
          ? body
          : JSON.stringify(body)
        : undefined,
      signal,
    });

    // Handle 401 — JWT expired, clear tokens (forces re-login)
    if (response.status === 401 && !isPublic) {
      await tokenStore.clearTokens();
      throw await this.parseError(response);
    }

    if (!response.ok) {
      throw await this.parseError(response);
    }

    return this.parseResponse<T>(response);
  }

  // --- Convenience methods ---
  get<T>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  post<T>(endpoint: string, body?: Record<string, unknown>, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(endpoint, { ...options, method: 'POST', body });
  }

  put<T>(endpoint: string, body?: Record<string, unknown>, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(endpoint, { ...options, method: 'PUT', body });
  }

  patch<T>(endpoint: string, body?: Record<string, unknown>, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(endpoint, { ...options, method: 'PATCH', body });
  }

  delete<T>(endpoint: string, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  upload<T>(endpoint: string, formData: FormData, options?: Omit<RequestOptions, 'method' | 'body'>) {
    return this.request<T>(endpoint, { ...options, method: 'POST', body: formData });
  }

  // --- Parse response ---
  private async parseResponse<T>(response: Response): Promise<T> {
    const contentType = response.headers.get('content-type');
    if (contentType?.includes('json')) {
      return response.json();
    }
    return {} as T;
  }

  // --- Parse error ---
  private async parseError(response: Response): Promise<ApiError> {
    let message = `HTTP ${response.status}`;
    let errors: Record<string, string[]> | undefined;

    try {
      const body = await response.json();
      message = body.message || body.detail || body.error || message;
      errors = body.errors || body.violations;
    } catch {
      // Non-JSON error body
    }

    return { status: response.status, message, errors };
  }
}

// --- Singleton ---
if (__DEV__) {
  console.log('[API] Base URL:', config.API_URL);
}
export const api = new ApiClient(config.API_URL);

// --- API Routes ---
// API Platform prefix on Symfony side
const M = '/api/v2/mobile';

export const API_ROUTES = {
  // Auth (Lexik JWT — outside API Platform)
  LOGIN: '/auth/jwt/login',
  MAGIC_CODE_REQUEST: `${M}/auth/magic-code/request`,
  MAGIC_CODE_VERIFY: `${M}/auth/magic-code/verify`,
  LOGOUT: `${M}/auth/logout`,

  // User / Profile
  ME: `${M}/me`,
  ME_PERSONAL: `${M}/me/personal`,
  ME_PREFERENCES: `${M}/me/preferences`,
  ME_NOTIFICATIONS_SETTINGS: `${M}/me/notifications/settings`,

  // Linked Accounts
  LINKED_ACCOUNTS: `${M}/me/linked-accounts`,
  LINKED_ACCOUNT: (id: string) => `${M}/me/linked-accounts/${id}`,

  // Portfolio
  PORTFOLIO: `${M}/me/portfolio`,
  PORTFOLIO_PERFORMANCE: `${M}/me/portfolio/performance`,

  // Wallet
  WALLET: (linkedAccountId: string) => `${M}/me/linked-accounts/${linkedAccountId}/wallet`,
  WALLET_MOVEMENTS: (linkedAccountId: string) => `${M}/me/linked-accounts/${linkedAccountId}/wallet/movements`,
  WALLET_BANKING_ALIAS: (linkedAccountId: string) => `${M}/me/linked-accounts/${linkedAccountId}/wallet/banking-alias`,
  WALLET_PAYIN_WIRE: (linkedAccountId: string) => `${M}/me/linked-accounts/${linkedAccountId}/wallet/payin/wire`,
  WALLET_PAYOUT: (linkedAccountId: string) => `${M}/me/linked-accounts/${linkedAccountId}/wallet/payout`,

  // Card
  CARD: `${M}/me/card`,
  CARD_CREATE: `${M}/me/card/create`,
  CARD_ACTIVATE: `${M}/me/card/activate`,
  CARD_DETAILS: `${M}/me/card/details`,
  CARD_FREEZE: `${M}/me/card/freeze`,
  CARD_UNFREEZE: `${M}/me/card/unfreeze`,
  CARD_LIMITS: `${M}/me/card/limits`,
  CARD_TRANSACTIONS: `${M}/me/card/transactions`,
  CARD_WALLET_PROVISION: `${M}/me/card/wallet-provision`,

  // Investments
  INVESTMENTS: `${M}/me/investments`,
  INVESTMENT: (id: string) => `${M}/me/investments/${id}`,
  INVESTMENT_CREATE: `${M}/me/investments`,

  // Campaigns
  CAMPAIGNS: `${M}/campaigns`,
  CAMPAIGN: (id: string) => `${M}/campaigns/${id}`,
  CAMPAIGNS_RECOMMENDED: `${M}/campaigns/recommended`,
  INVESTMENT_SIMULATION: (id: string) => `${M}/campaigns/${id}/simulate`,

  // Revenues
  REVENUES: `${M}/me/revenues`,

  // Articles / Content
  ARTICLES: `${M}/articles`,
  ARTICLE: (id: string) => `${M}/articles/${id}`,
  ARTICLE_MARK_READ: (id: string) => `${M}/articles/${id}/read`,

  // Notifications
  NOTIFICATIONS: `${M}/me/notifications`,
  NOTIFICATION: (id: string) => `${M}/me/notifications/${id}`,
  NOTIFICATIONS_READ: (id: string) => `${M}/me/notifications/${id}/read`,
  NOTIFICATIONS_READ_ALL: `${M}/me/notifications/read-all`,
  NOTIFICATIONS_DELETE: (id: string) => `${M}/me/notifications/${id}`,
  DEVICE_TOKEN: `${M}/me/device-token`,

  // Gamification
  GAMIFICATION: `${M}/me/gamification`,
  GAMIFICATION_TRACK: `${M}/me/gamification/track`,
  GAMIFICATION_STREAK: `${M}/me/gamification/streak`,
  GAMIFICATION_BADGES: `${M}/me/gamification/badges`,
  GAMIFICATION_CHALLENGES: `${M}/me/gamification/challenges`,
  GAMIFICATION_POINTS_HISTORY: `${M}/me/gamification/points-history`,

  // Bank accounts
  BANK_ACCOUNTS: `${M}/me/bank-accounts`,
  BANK_ACCOUNT: (id: string) => `${M}/me/bank-accounts/${id}`,
  BANK_ACCOUNT_RIB_UPLOAD: (id: string) => `${M}/me/bank-accounts/${id}/rib`,

  // KYC
  KYC: `${M}/me/kyc`,
  KYC_DOCUMENTS: `${M}/me/kyc/documents`,
  KYC_UPLOAD: (docType: string) => `${M}/me/kyc/documents/${docType}/upload`,

  // Tax / Fiscality
  TAX: `${M}/me/tax`,

  // Referral
  REFERRAL: `${M}/me/referral`,

  // Security
  CHANGE_PASSWORD: `${M}/me/security/password`,
  CHANGE_PIN: `${M}/me/security/pin`,
  SET_PIN: `${M}/me/security/pin`,
  TOGGLE_BIOMETRIC: `${M}/me/security/biometric`,
  SESSIONS: `${M}/me/security/sessions`,
  REVOKE_SESSION: (id: string) => `${M}/me/security/sessions/${id}`,

  // GDPR
  GDPR_EXERCISE_RIGHT: `${M}/me/gdpr/exercise`,
  GDPR_REQUESTS: `${M}/me/gdpr/requests`,

  // Pulse (home dashboard)
  PULSE: `${M}/me/pulse`,

  // FAQ
  FAQ: `${M}/faq`,

  // Support Chat
  CHAT_MESSAGES: `${M}/me/chat/messages`,
  CHAT_SEND: `${M}/me/chat/messages`,

  // General Meeting votes
  AG_VOTE: (issueId: string) => `${M}/me/ag/${issueId}/vote`,

  // Legal (public — outside /mobile prefix, no auth required)
  LEGAL: '/api/v2/legal',
} as const;
