// ============================================================
// Anaxago Mobile — TanStack Query Hooks (REST / API Platform)
// ============================================================

import { useQuery, useMutation, useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { api, API_ROUTES } from './client';
import { useAuth } from '@/src/providers/auth.provider';

// ============================================================
// Auth-aware query helper
// ============================================================

/** Reactive check — queries won't fire until auth is ready */
function useIsReady(): boolean {
  const { isAuthenticated } = useAuth();
  return isAuthenticated;
}

/** Don't retry on 404 (endpoint doesn't exist yet) */
function shouldRetry(failureCount: number, error: unknown): boolean {
  if (error && typeof error === 'object' && 'status' in error && (error as { status: number }).status === 404) {
    return false;
  }
  return failureCount < 2;
}
import type {
  // Domain models
  ChatMessage,
  SendChatMessageRequest,
  PulseData,
  Portfolio,
  PerformancePoint,
  Wallet,
  WalletMovement,
  WalletMovementType,
  AnaxagoCard,
  CardFullDetails,
  Campaign,
  CampaignDetail,
  Investment,
  Revenue,
  Article,
  AppNotification,
  UserGamification,
  Badge,
  Challenge,
  BankingAlias,
  User,
  BankAccount,
  LinkedAccount,
  PersonalInfos,
  KycSummary,
  TaxInfo,
  ReferralInfo,
  SessionInfo,
  GamificationAction,
  // Hydra
  HydraCollection,
  // Request DTOs
  UpdatePersonalInfosRequest,
  UpdateTaxInfoRequest,
  CreateBankAccountRequest,
  PayOutRequest,
  UpdateCardLimitsRequest,
  CreateInvestmentRequest,
  InvestmentSimulationRequest,
  InvestmentSimulationResponse,
  UpdateNotificationPreferencesRequest,
  ChangePasswordRequest,
  ChangePinRequest,
  SetPinRequest,
  GdprRightRequest,
  GdprRightResponse,
  RegisterDeviceTokenRequest,
  AgVoteRequest,
  FaqItem,
  // Response DTOs
  TrackGamificationResponse,
  CardWalletProvisioningResponse,
  CardTransaction,
  KycDocumentType,
} from '@/src/types';
import { config } from '@/src/config/env';

// ============================================================
// Hydra pagination helper
// ============================================================

function getHydraNextPage(collection: HydraCollection<unknown>): number | undefined {
  const nextUrl = collection['hydra:view']?.['hydra:next'];
  if (!nextUrl) return undefined;
  const match = nextUrl.match(/page=(\d+)/);
  return match ? Number(match[1]) : undefined;
}

// =========================
// QUERY KEYS (centralized)
// =========================

export const queryKeys = {
  // User
  me: ['me'] as const,
  mePersonal: ['me', 'personal'] as const,
  linkedAccounts: ['linked-accounts'] as const,

  // Pulse
  pulse: ['pulse'] as const,

  // Portfolio
  portfolio: ['portfolio'] as const,
  portfolioPerformance: ['portfolio', 'performance'] as const,

  // Wallet
  wallet: (linkedAccountId: string) => ['wallet', linkedAccountId] as const,
  walletMovements: (linkedAccountId: string, type?: WalletMovementType) =>
    ['wallet', linkedAccountId, 'movements', type] as const,
  bankingAlias: (linkedAccountId: string) => ['wallet', linkedAccountId, 'banking-alias'] as const,

  // Card
  card: ['card'] as const,
  cardDetails: ['card', 'details'] as const,
  cardTransactions: ['card', 'transactions'] as const,

  // Investments
  investments: ['investments'] as const,
  investment: (id: string) => ['investments', id] as const,

  // Campaigns
  campaigns: (params?: Record<string, string>) => ['campaigns', params] as const,
  campaignsRecommended: ['campaigns', 'recommended'] as const,
  campaign: (id: string) => ['campaigns', id] as const,

  // Revenues
  revenues: ['revenues'] as const,

  // Articles
  articles: (params?: Record<string, string>) => ['articles', params] as const,
  article: (id: string) => ['articles', id] as const,

  // Notifications
  notifications: (category?: string) => ['notifications', category] as const,

  // Gamification
  gamification: ['gamification'] as const,
  badges: ['gamification', 'badges'] as const,
  challenges: ['gamification', 'challenges'] as const,
  pointsHistory: ['gamification', 'points-history'] as const,

  // Bank accounts
  bankAccounts: ['bank-accounts'] as const,

  // KYC
  kyc: ['kyc'] as const,

  // Tax
  tax: ['tax'] as const,

  // Referral
  referral: ['referral'] as const,

  // Security
  sessions: ['security', 'sessions'] as const,

  // GDPR
  gdprRequests: ['gdpr', 'requests'] as const,

  // Chat
  chatMessages: ['chat', 'messages'] as const,

  // FAQ
  faq: ['faq'] as const,

  // Legal
  legal: ['legal'] as const,
} as const;

// =========================
// USER / PROFILE
// =========================

export function useMe() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => api.get<User>(API_ROUTES.ME),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function usePersonalInfos() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.mePersonal,
    queryFn: () => api.get<PersonalInfos>(API_ROUTES.ME_PERSONAL),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useUpdatePersonalInfos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdatePersonalInfosRequest) =>
      api.patch<PersonalInfos>(API_ROUTES.ME_PERSONAL, data as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.mePersonal });
      queryClient.invalidateQueries({ queryKey: queryKeys.me });
    },
  });
}

export function useLinkedAccounts() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.linkedAccounts,
    queryFn: () => api.get<LinkedAccount[]>(API_ROUTES.LINKED_ACCOUNTS),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

// =========================
// PULSE (HOME)
// =========================

export function usePulse() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.pulse,
    queryFn: () => api.get<PulseData>(API_ROUTES.PULSE),
    staleTime: 60_000,
    enabled: ready,
    retry: shouldRetry,
  });
}

// =========================
// PORTFOLIO
// =========================

export function usePortfolio() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.portfolio,
    queryFn: () => api.get<Portfolio>(API_ROUTES.PORTFOLIO),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function usePortfolioPerformance() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.portfolioPerformance,
    queryFn: () => api.get<PerformancePoint[]>(API_ROUTES.PORTFOLIO_PERFORMANCE),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

// =========================
// WALLET
// =========================

export function useWalletData(linkedAccountId: string) {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.wallet(linkedAccountId),
    queryFn: () => api.get<Wallet>(API_ROUTES.WALLET(linkedAccountId)),
    staleTime: 30_000,
    enabled: ready && !!linkedAccountId,
    retry: shouldRetry,
  });
}

export function useWalletMovements(linkedAccountId: string, type?: WalletMovementType) {
  const ready = useIsReady();
  return useInfiniteQuery({
    queryKey: queryKeys.walletMovements(linkedAccountId, type),
    queryFn: ({ pageParam = 1 }) => {
      const params = new URLSearchParams({ page: String(pageParam) });
      if (type) params.set('type', type);
      return api.get<HydraCollection<WalletMovement>>(
        `${API_ROUTES.WALLET_MOVEMENTS(linkedAccountId)}?${params}`,
      );
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => getHydraNextPage(lastPage),
    enabled: ready && !!linkedAccountId,
    retry: shouldRetry,
  });
}

export function useBankingAlias(linkedAccountId: string) {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.bankingAlias(linkedAccountId),
    queryFn: () => api.get<BankingAlias>(API_ROUTES.WALLET_BANKING_ALIAS(linkedAccountId)),
    enabled: ready && !!linkedAccountId,
    retry: shouldRetry,
  });
}

export function usePayOut(linkedAccountId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PayOutRequest) =>
      api.post(API_ROUTES.WALLET_PAYOUT(linkedAccountId), data as unknown as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.wallet(linkedAccountId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.walletMovements(linkedAccountId) });
    },
  });
}

// =========================
// CARD
// =========================

export function useCard() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.card,
    queryFn: () => api.get<AnaxagoCard>(API_ROUTES.CARD),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useCardDetails() {
  return useQuery({
    queryKey: queryKeys.cardDetails,
    queryFn: () => api.get<CardFullDetails>(API_ROUTES.CARD_DETAILS),
    enabled: false,
    gcTime: 30_000,
    staleTime: 0,
  });
}

export function useCreateCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<AnaxagoCard>(API_ROUTES.CARD_CREATE, {}),
    onSuccess: (card) => {
      queryClient.setQueryData(queryKeys.card, card);
    },
  });
}

export function useActivateCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<AnaxagoCard>(API_ROUTES.CARD_ACTIVATE),
    onSuccess: (card) => {
      queryClient.setQueryData(queryKeys.card, card);
    },
  });
}

export function useFreezeCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(API_ROUTES.CARD_FREEZE),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.card });
    },
  });
}

export function useUnfreezeCard() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(API_ROUTES.CARD_UNFREEZE),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.card });
    },
  });
}

export function useUpdateCardLimits() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateCardLimitsRequest) =>
      api.put(API_ROUTES.CARD_LIMITS, data as unknown as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.card });
    },
  });
}

export function useAddCardToWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (platform: 'ios' | 'android') =>
      api.post<CardWalletProvisioningResponse>(API_ROUTES.CARD_WALLET_PROVISION, { platform }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.card });
    },
  });
}

export function useCardTransactions() {
  const ready = useIsReady();
  return useInfiniteQuery({
    queryKey: queryKeys.cardTransactions,
    queryFn: ({ pageParam = 1 }) => {
      const params = new URLSearchParams({ page: String(pageParam) });
      return api.get<HydraCollection<CardTransaction>>(
        `${API_ROUTES.CARD_TRANSACTIONS}?${params}`,
      );
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => getHydraNextPage(lastPage),
    enabled: ready,
    retry: shouldRetry,
  });
}

// =========================
// INVESTMENTS
// =========================

export function useInvestments() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.investments,
    queryFn: () => api.get<HydraCollection<Investment>>(API_ROUTES.INVESTMENTS),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useInvestment(id: string) {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.investment(id),
    queryFn: () => api.get<Investment>(API_ROUTES.INVESTMENT(id)),
    enabled: ready && !!id,
    retry: shouldRetry,
  });
}

export function useCreateInvestment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateInvestmentRequest) =>
      api.post<Investment>(API_ROUTES.INVESTMENT_CREATE, data as unknown as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.investments });
      queryClient.invalidateQueries({ queryKey: queryKeys.portfolio });
      queryClient.invalidateQueries({ queryKey: queryKeys.pulse });
    },
  });
}

// =========================
// CAMPAIGNS
// =========================

export function useCampaigns(params?: Record<string, string>) {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.campaigns(params),
    queryFn: () => {
      const search = params ? `?${new URLSearchParams(params)}` : '';
      return api.get<HydraCollection<Campaign>>(`${API_ROUTES.CAMPAIGNS}${search}`);
    },
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useRecommendedCampaigns() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.campaignsRecommended,
    queryFn: () => api.get<Campaign[]>(API_ROUTES.CAMPAIGNS_RECOMMENDED),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useCampaign(id: string) {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.campaign(id),
    queryFn: () => api.get<CampaignDetail>(API_ROUTES.CAMPAIGN(id)),
    enabled: ready && !!id,
    retry: shouldRetry,
  });
}

export function useInvestmentSimulation() {
  return useMutation({
    mutationFn: (data: InvestmentSimulationRequest) =>
      api.post<InvestmentSimulationResponse>(
        API_ROUTES.INVESTMENT_SIMULATION(data.campaignId),
        data as unknown as Record<string, unknown>,
      ),
  });
}

// =========================
// REVENUES
// =========================

export function useRevenues() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.revenues,
    queryFn: () => api.get<HydraCollection<Revenue>>(API_ROUTES.REVENUES),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

// =========================
// ARTICLES / CONTENT
// =========================

export function useArticles(params?: Record<string, string>) {
  const ready = useIsReady();
  return useInfiniteQuery({
    queryKey: queryKeys.articles(params),
    queryFn: ({ pageParam = 1 }) => {
      const search = new URLSearchParams({ page: String(pageParam), ...params });
      return api.get<HydraCollection<Article>>(
        `${API_ROUTES.ARTICLES}?${search}`,
      );
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => getHydraNextPage(lastPage),
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useArticle(id: string) {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.article(id),
    queryFn: () => api.get<Article>(API_ROUTES.ARTICLE(id)),
    enabled: ready && !!id,
    retry: shouldRetry,
  });
}

export function useMarkArticleRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(API_ROUTES.ARTICLE_MARK_READ(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
  });
}

// =========================
// NOTIFICATIONS
// =========================

export function useNotifications(category?: string) {
  const ready = useIsReady();
  return useInfiniteQuery({
    queryKey: queryKeys.notifications(category),
    queryFn: ({ pageParam = 1 }) => {
      const params = new URLSearchParams({ page: String(pageParam) });
      if (category && category !== 'ALL') params.set('category', category);
      return api.get<HydraCollection<AppNotification>>(
        `${API_ROUTES.NOTIFICATIONS}?${params}`,
      );
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => getHydraNextPage(lastPage),
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.put(API_ROUTES.NOTIFICATIONS_READ(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(API_ROUTES.NOTIFICATIONS_READ_ALL),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(API_ROUTES.NOTIFICATIONS_DELETE(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });
}

export function useRegisterDeviceToken() {
  return useMutation({
    mutationFn: (data: RegisterDeviceTokenRequest) =>
      api.post(API_ROUTES.DEVICE_TOKEN, data as unknown as Record<string, unknown>),
  });
}

export function useNotificationPreferences() {
  const ready = useIsReady();
  return useQuery({
    queryKey: ['notificationPreferences'],
    queryFn: () => api.get<{ push: Record<string, boolean>; email: Record<string, boolean> }>(API_ROUTES.ME_NOTIFICATIONS_SETTINGS),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateNotificationPreferencesRequest) =>
      api.put(API_ROUTES.ME_NOTIFICATIONS_SETTINGS, data as unknown as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notificationPreferences'] });
    },
  });
}

// =========================
// GAMIFICATION
// =========================

export function useGamificationData() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.gamification,
    queryFn: () => api.get<UserGamification>(API_ROUTES.GAMIFICATION),
    staleTime: 60_000,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useTrackGamificationAction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { action: string; metadata?: Record<string, number> }) =>
      api.post<TrackGamificationResponse>(API_ROUTES.GAMIFICATION_TRACK, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gamification });
    },
  });
}

export function useRecordStreak() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.post(API_ROUTES.GAMIFICATION_STREAK),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.gamification });
    },
  });
}

export function useBadges() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.badges,
    queryFn: () => api.get<HydraCollection<Badge>>(API_ROUTES.GAMIFICATION_BADGES),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useChallenges() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.challenges,
    queryFn: () => api.get<HydraCollection<Challenge>>(API_ROUTES.GAMIFICATION_CHALLENGES),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function usePointsHistory() {
  const ready = useIsReady();
  return useInfiniteQuery({
    queryKey: queryKeys.pointsHistory,
    queryFn: ({ pageParam = 1 }) => {
      const params = new URLSearchParams({ page: String(pageParam) });
      return api.get<HydraCollection<GamificationAction>>(
        `${API_ROUTES.GAMIFICATION_POINTS_HISTORY}?${params}`,
      );
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => getHydraNextPage(lastPage),
    enabled: ready,
    retry: shouldRetry,
  });
}

// =========================
// BANK ACCOUNTS
// =========================

export function useBankAccounts() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.bankAccounts,
    queryFn: () => api.get<HydraCollection<BankAccount>>(API_ROUTES.BANK_ACCOUNTS),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useCreateBankAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBankAccountRequest) =>
      api.post<BankAccount>(API_ROUTES.BANK_ACCOUNTS, data as unknown as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bankAccounts });
    },
  });
}

export function useDeleteBankAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(API_ROUTES.BANK_ACCOUNT(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bankAccounts });
    },
  });
}

export function useUploadRib() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bankAccountId, formData }: { bankAccountId: string; formData: FormData }) =>
      api.upload(API_ROUTES.BANK_ACCOUNT_RIB_UPLOAD(bankAccountId), formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.bankAccounts });
    },
  });
}

// =========================
// KYC
// =========================

export function useKycSummary() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.kyc,
    queryFn: () => api.get<KycSummary>(API_ROUTES.KYC),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useUploadKycDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ documentType, formData }: { documentType: KycDocumentType; formData: FormData }) =>
      api.upload(API_ROUTES.KYC_UPLOAD(documentType), formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.kyc });
    },
  });
}

// =========================
// TAX / FISCALITY
// =========================

export function useTaxInfo() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.tax,
    queryFn: () => api.get<TaxInfo>(API_ROUTES.TAX),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useUpdateTaxInfo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateTaxInfoRequest) =>
      api.patch<TaxInfo>(API_ROUTES.TAX, data as unknown as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.tax });
    },
  });
}

// =========================
// REFERRAL
// =========================

export function useReferralInfo() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.referral,
    queryFn: () => api.get<ReferralInfo>(API_ROUTES.REFERRAL),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

// =========================
// SECURITY
// =========================

export function useSessions() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.sessions,
    queryFn: () => api.get<SessionInfo[]>(API_ROUTES.SESSIONS),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(API_ROUTES.REVOKE_SESSION(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.sessions });
    },
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (data: ChangePasswordRequest) =>
      api.post(API_ROUTES.CHANGE_PASSWORD, data as unknown as Record<string, unknown>),
  });
}

export function useChangePin() {
  return useMutation({
    mutationFn: (data: ChangePinRequest) =>
      api.post(API_ROUTES.CHANGE_PIN, data as unknown as Record<string, unknown>),
  });
}

export function useSetPin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SetPinRequest) =>
      api.post(API_ROUTES.SET_PIN, data as unknown as Record<string, unknown>),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.me });
    },
  });
}

export function useToggleBiometric() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enabled: boolean) =>
      api.post(API_ROUTES.TOGGLE_BIOMETRIC, { enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.me });
    },
  });
}

// =========================
// GDPR
// =========================

export function useExerciseGdprRight() {
  return useMutation({
    mutationFn: (data: GdprRightRequest) =>
      api.post<GdprRightResponse>(API_ROUTES.GDPR_EXERCISE_RIGHT, data as unknown as Record<string, unknown>),
  });
}

export function useGdprRequests() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.gdprRequests,
    queryFn: () => api.get<GdprRightResponse[]>(API_ROUTES.GDPR_REQUESTS),
    staleTime: config.STALE_TIME,
    enabled: ready,
    retry: shouldRetry,
  });
}

// =========================
// AG VOTE
// =========================

// =========================
// SUPPORT CHAT
// =========================

export function useChatMessages() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.chatMessages,
    queryFn: async () => {
      const res = await api.get<HydraCollection<ChatMessage> | ChatMessage[]>(API_ROUTES.CHAT_MESSAGES);
      return Array.isArray(res) ? res : (res as HydraCollection<ChatMessage>)['hydra:member'] ?? [];
    },
    staleTime: 5_000,
    refetchInterval: 5_000,
    placeholderData: (prev: ChatMessage[] | undefined) => prev,
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useSendChatMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: SendChatMessageRequest) =>
      api.post<ChatMessage>(API_ROUTES.CHAT_SEND, data as unknown as Record<string, unknown>),
    onMutate: async (data) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.chatMessages });
      const previous = queryClient.getQueryData<ChatMessage[]>(queryKeys.chatMessages);
      const optimistic: ChatMessage = {
        id: `temp-${Date.now()}`,
        body: data.body,
        isAdmin: false,
        authorName: null,
        createdAt: new Date().toISOString(),
      };
      queryClient.setQueryData<ChatMessage[]>(queryKeys.chatMessages, (old) => [...(old ?? []), optimistic]);
      return { previous };
    },
    onError: (_err, _data, context) => {
      if (context?.previous) {
        queryClient.setQueryData(queryKeys.chatMessages, context.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.chatMessages });
    },
  });
}

// =========================
// FAQ
// =========================

export function useFaq() {
  const ready = useIsReady();
  return useQuery({
    queryKey: queryKeys.faq,
    queryFn: async () => {
      const res = await api.get<HydraCollection<FaqItem> | FaqItem[]>(API_ROUTES.FAQ);
      return Array.isArray(res) ? res : (res as HydraCollection<FaqItem>)['hydra:member'] ?? [];
    },
    staleTime: 5 * 60_000, // 5 min — FAQ doesn't change often
    enabled: ready,
    retry: shouldRetry,
  });
}

export function useAgVote(issueId: string) {
  return useMutation({
    mutationFn: (data: AgVoteRequest) =>
      api.post(API_ROUTES.AG_VOTE(issueId), data as unknown as Record<string, unknown>),
  });
}

// =========================
// LEGAL (PUBLIC)
// =========================

export function useLegalInfo() {
  return useQuery({
    queryKey: queryKeys.legal,
    queryFn: () => api.get<LegalInfo>(API_ROUTES.LEGAL, { public: true }),
    staleTime: 24 * 60 * 60 * 1000, // 24h — rarely changes
  });
}

export interface LegalInfo {
  companyName: string;
  companyLegalForm: string;
  address: string;
  postalCode: string;
  city: string;
  country: string;
  fullAddress: string;
  phone: string;
  rcs: string;
  oriasNumber: string;
  amfAuthorization: string;
  links: Record<string, string>;
  disclaimer: string;
}
