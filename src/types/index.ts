// ============================================================
// Anaxago Mobile — Core Types
// ============================================================

// --- Auth (Lexik JWT — no refresh token) ---
export interface AuthTokens {
  accessToken: string;
  expiresAt: number;
}

export type AuthMethod = 'credentials' | 'magic_code' | 'biometric' | 'pin';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface MagicCodeRequest {
  email: string;
}

export interface MagicCodeVerify {
  email: string;
  code: string;
}

// --- User (matches GET /me response) ---
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  firstNameLastName: string;
  persona: string;
  gender?: string;
  mobile?: string;
  birthDate?: string;
  birthLocation?: string;
  birthLocationCountry?: string;
  nationality?: string;
  fiscalAddress?: Address;
  biometricEnabled: boolean;
  pinEnabled: boolean;
  notificationsEnabled: boolean;
  linkedAccounts: LinkedAccount[];
}

export type UserPersona = 'CIP' | 'CIF' | 'DISTRIBUTOR' | 'BUSINESS_PROVIDER';

export type Gender = 'M' | 'F' | 'OTHER';

export interface Address {
  street: string;
  complement?: string;
  postalCode: string;
  city: string;
  country: string;
}

// Matches GET /me/personal — address fields are flat (not nested)
export interface PersonalInfos {
  gender?: string;
  firstName: string;
  lastName: string;
  maidenName?: string;
  mobile?: string;
  birthDate?: string;
  birthLocation?: string;
  birthLocationCountry?: string;
  nationality?: string;
  profession?: string;
  socioProfessionalGroup?: string;
  activitySector?: string;
  matrimonialSituation?: string;
  matrimonialRegime?: string;
  numberOfDependents?: string;
  // Address fields (flat from API)
  street?: string;
  complement?: string;
  postalCode?: string;
  city?: string;
  country?: string;
}

export interface UserPreferences {
  notificationsEnabled: boolean;
  notificationCategories: NotificationPreferences;
  biometricEnabled: boolean;
  pinEnabled: boolean;
}

// --- Linked Account ---
export interface LinkedAccount {
  id: string;
  obfuscatedId: string;
  type: LinkedAccountType;
  mangoPayUserId: string | null;
  mangoPayWalletId: string | null;
  walletBalance: Amount;
  bankAccounts: BankAccount[];
  kycState: KycState;
  investments: Investment[];
  revenues: Revenue[];
}

export type LinkedAccountType =
  | 'PHYSICAL'
  | 'HOLDING'
  | 'PEA'
  | 'PEA_PME'
  | 'LIFE_INSURANCE';

export interface BankAccount {
  id: string;
  iban: string;
  bic: string;
  ownerFullName: string;
  isActive: boolean;
  isValidated: boolean;
}

export type KycState = 'NONE' | 'PENDING' | 'VALIDATED' | 'EXPIRED' | 'REFUSED';

// --- Wallet ---
export interface Wallet {
  balance: Amount;
  bankingAlias: BankingAlias | null;
  movements: WalletMovement[];
  monthlyStats: WalletMonthlyStats;
}

export interface BankingAlias {
  iban: string;
  bic: string;
  ownerName: string;
  reference?: string;
}

export interface WalletMovement {
  id: string;
  type: WalletMovementType;
  amount: Amount;
  label: string;
  date: string;
  status: WalletMovementStatus;
  /** For card payments: merchant name, for investments: campaign name, etc. */
  metadata?: Record<string, string>;
}

export type WalletMovementType =
  | 'CARD_PAYMENT'
  | 'PAYIN_WIRE'
  | 'PAYIN_CARD'
  | 'PAYOUT'
  | 'INVESTMENT'
  | 'DIVIDEND'
  | 'REFUND';

export type WalletMovementStatus = 'PENDING' | 'SUCCEEDED' | 'FAILED';

export interface WalletMonthlyStats {
  totalIn: Amount;
  totalOut: Amount;
  net: Amount;
  cardSpending: Amount;
}

// --- Card ---
export interface AnaxagoCard {
  id: string;
  last4: string;
  expirationDate: string;
  holderName: string;
  status: CardStatus;
  isFrozen: boolean;
  isAddedToWallet: boolean;
  limits: CardLimits;
}

export type CardStatus = 'ACTIVE' | 'FROZEN' | 'BLOCKED' | 'PENDING_ACTIVATION' | 'NOT_PROVISIONED';

export interface CardLimits {
  perTransaction: Amount;
  dailyMax: Amount;
  monthlyMax: Amount;
}

export interface CardFullDetails {
  pan: string;
  expirationDate: string;
  cvv: string;
  holderName: string;
}

// --- Investment / Portfolio ---
export interface Investment {
  id: string;
  campaignId: string;
  campaignTitle: string;
  campaignSlug: string;
  amount: Amount | number | null;
  status: InvestmentStatus;
  assetClass: AssetClass | null;
  investmentDate: string;
  maturityDate: string | null;
  performance: number | null; // percentage
  product: string;
}

export type InvestmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'ACTIVE'
  | 'REIMBURSED'
  | 'DEFAULTED'
  | 'CANCELLED';

export type AssetClass =
  | 'REAL_ESTATE'
  | 'PRIVATE_EQUITY'
  | 'SCPI'
  | 'LIFE_INSURANCE'
  | 'BOND'
  | 'OTHER';

export interface Portfolio {
  totalValue: Amount;
  performanceYTD: number; // percentage
  performanceHistory: PerformancePoint[];
  allocation: AllocationItem[];
  investments: PortfolioInvestment[];
  upcomingEvents: PortfolioEvent[];
}

export interface PerformancePoint {
  date: string;
  value: number;
}

export interface AllocationItem {
  assetClass: AssetClass;
  amount: Amount;
  percentage: number;
  count: number;
}

export interface PortfolioInvestment extends Investment {
  lastCommunicationDate: string | null;
  nextEvent: string | null;
  revenues: Revenue[];
}

export interface PortfolioEvent {
  id: string;
  type: 'DIVIDEND' | 'MATURITY' | 'AG' | 'COMMUNICATION' | 'CALL_PAYMENT';
  date: string;
  label: string;
  amount: Amount | null;
  investmentId: string;
}

// --- Revenue ---
export interface Revenue {
  id: string;
  investmentId: string;
  amount: Amount;
  date: string;
  type: 'DIVIDEND' | 'INTEREST' | 'CAPITAL_RETURN' | 'OTHER';
  campaignTitle: string;
}

// --- Campaign / Opportunities ---
export interface Campaign {
  id: number;
  title: string | null;
  slug: string | null;
  state: string | null;            // 'sales' | 'on-going' | 'subscription_finished' | 'done'
  financingState: string | null;

  // ESG
  mark: string | null;
  markE: string | null;
  markS: string | null;
  markG: string | null;

  horizon: string | null;
  launchDate: string | null;

  // Financing
  minimumPledge: number | null;
  targetAmount: number | null;
  raisedAmount: number | null;
  duration: number | null;
  financialSecurityType: string | null;
  distribution: string | null;
  hideProgressBar: boolean | null;

  // Content
  shortDescription: string | null;
  description: string | null;

  // Classification
  themes: string[] | null;
  sectors: string[] | null;

  // Target rate (e.g. "10% / an" or "2.5x")
  targetRate: string | null;

  // Image
  imageUrl: string | null;
}

export interface CampaignDetail extends Campaign {
  description: string;
  documents: CampaignDocument[];
  keyFigures: KeyFigure[];
  dealroomMessages: DealroomMessage[];
}

export interface CampaignDocument {
  id: string;
  title: string;
  url: string;
  type: string;
}

export interface KeyFigure {
  label: string;
  value: string;
}

export interface DealroomMessage {
  id: string;
  body: string;
  date: string;
  isAdmin: boolean;
}

// --- Articles / Content ---
export interface Article {
  id: number;
  slug: string | null;
  title: string | null;
  shortDescription: string | null;
  description: string | null;
  content: string | null;          // HTML — only on detail
  publicationDate: string | null;
  imageUrl: string | null;
  categoryName: string | null;
  authorName: string | null;
  product: string | null;
}

// --- Notifications ---
/**
 * Notification DTO — matches MeNotification from the backend.
 * Fields mirror the API response from GET /api/v2/mobile/me/notifications.
 */
export interface AppNotification {
  id: number;
  message: string | null;
  type: string | null;
  data: Record<string, unknown> | null;
  route: string | null;
  routeParameters: Record<string, string> | null;
  read: boolean;
  readAt: string | null;
  createdAt: string | null;
}

export type NotificationCategory =
  | 'FINANCIAL'
  | 'INVESTMENT'
  | 'CONTENT'
  | 'GAMIFICATION'
  | 'REMINDER';

export interface NotificationPreferences {
  financial: boolean;   // Non-deactivable in UI, always true
  investment: boolean;  // Non-deactivable in UI, always true
  content: boolean;
  gamification: boolean;
  reminder: boolean;
  silentModeStart: string | null; // "22:00"
  silentModeEnd: string | null;   // "08:00"
}

// --- Gamification (matches GET /me/gamification response) ---
export interface UserGamification {
  points: number;
  level: GamificationLevelName;
  currentStreak: number;
  bestStreak: number;
  progressToNextLevel: number; // 0.0 to 1.0
  pointsToNextLevel: number;
  badges: GamificationBadge[];
}

export type GamificationLevelName = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'BLACK';

export interface GamificationBadge {
  slug: string;
  unlockedAt: string;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  earnedAt: string | null; // null = not yet earned
  category: string;
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  progressPercent: number;
  reward: number; // points
  expiresAt: string;
}

export interface Objective {
  id: string;
  title: string;
  description: string;
  progressPercent: number;
  reward: number;
  isCompleted: boolean;
}

export interface GamificationAction {
  type: string;
  points: number;
  label: string;
  date: string;
}

// --- KYC Documents ---
export type KycDocumentType =
  | 'ID_CARD_FRONT'
  | 'ID_CARD_BACK'
  | 'PROOF_OF_ADDRESS'
  | 'TAX_DECLARATION'
  | 'PROOF_OF_FUNDS';

export type KycDocumentStatus = 'EMPTY' | 'WAITING_FOR_VALIDATION' | 'ACCEPTED' | 'REFUSED';

export interface KycDocument {
  id: string;
  type: KycDocumentType;
  status: KycDocumentStatus;
  refusalReason: string | null;
  uploadedAt: string | null;
  fileName: string | null;
}

export interface KycSummary {
  globalStatus: KycState;
  documents: KycDocument[];
  validatedCount: number;
  totalCount: number;
}

// --- Tax / Fiscality ---
export interface TaxInfo {
  nif: string | null;
  fiscalIncome: number | null;
  ifiAmount: number | null;
  estimatedAnnualIncome: number | null;
  pfuOption: boolean;
  taxDevices: TaxDevice[];
}

export type TaxDevice =
  | 'IR'
  | 'PEA'
  | 'PEA_PME'
  | 'APPORT_CESSION'
  | 'LIFE_INSURANCE'
  | 'HOLDING'
  | 'NONE';

// --- Referral ---
export interface ReferralInfo {
  code: string;
  shareUrl: string;
  referralCount: number;
  pointsEarned: number;
  referrals: ReferralEntry[];
}

export interface ReferralEntry {
  id: string;
  firstName: string;
  date: string;
  pointsEarned: number;
  status: 'PENDING' | 'VALIDATED' | 'EXPIRED';
}

// --- Security ---
export interface SessionInfo {
  id: string;
  deviceName: string;
  platform: 'IOS' | 'ANDROID';
  lastActiveAt: string;
  isCurrent: boolean;
}

// --- Support Chat ---
export interface ChatMessage {
  id: string;
  body: string;
  isAdmin: boolean;
  authorName: string | null;
  createdAt: string;
}

export interface SendChatMessageRequest {
  body: string;
}

// --- GDPR ---
/** Maps to App\Domain\User\Enum\GdprRight backend enum values */
export type GdprRightType = 'personnalDataAccess' | 'stopRightOfUse' | 'extractPersonnalData' | 'deletePersonnalData';

// ============================================================
// API Platform — Hydra Pagination
// ============================================================

export interface HydraCollection<T> {
  '@context': string;
  '@id': string;
  '@type': 'hydra:Collection';
  'hydra:member': T[];
  'hydra:totalItems': number;
  'hydra:view'?: HydraView;
}

export interface HydraView {
  '@id': string;
  '@type': 'hydra:PartialCollectionView';
  'hydra:first'?: string;
  'hydra:last'?: string;
  'hydra:previous'?: string;
  'hydra:next'?: string;
}

// ============================================================
// Request DTOs (payloads envoyés à l'API)
// ============================================================

// --- Auth ---
export interface LoginRequest {
  username: string; // Lexik JWT uses "username" field
  password: string;
}


// --- Profile ---
export interface UpdatePersonalInfosRequest {
  gender?: Gender;
  firstName?: string;
  lastName?: string;
  maidenName?: string;
  mobile?: string;
  birthDate?: string;
  birthLocation?: string;
  birthLocationCountry?: string;
  nationality?: string;
  street?: string;
  complement?: string;
  postalCode?: string;
  city?: string;
  country?: string;
  profession?: string;
  socioProfessionalGroup?: string;
  activitySector?: string;
  matrimonialSituation?: string;
  matrimonialRegime?: string;
  numberOfDependents?: string;
}

// --- Tax ---
export interface UpdateTaxInfoRequest {
  nif?: string;
  fiscalIncome?: number;
  ifiAmount?: number;
  estimatedAnnualIncome?: number;
  pfuOption?: boolean;
  taxDevices?: TaxDevice[];
}

// --- Bank Account ---
export interface CreateBankAccountRequest {
  iban: string;
  bic: string;
  ownerFullName: string;
}

// --- KYC ---
export interface KycUploadRequest {
  documentType: KycDocumentType;
  file: FormData;
}

// --- Wallet ---
export interface PayInByWireRequest {
  amount: number;
}

export interface PayOutRequest {
  amount: number;
  bankAccountId: string;
}

// --- Card ---
export interface UpdateCardLimitsRequest {
  perTransaction?: number;
  dailyMax?: number;
  monthlyMax?: number;
}

// --- Investment ---
export interface CreateInvestmentRequest {
  campaignId: string;
  linkedAccountId: string;
  amount: number;
}

export interface InvestmentSimulationRequest {
  campaignId: string;
  amount: number;
  horizon?: number; // years
}

export interface InvestmentSimulationResponse {
  scenarios: SimulationScenario[];
  campaignReturn: number;
  horizon: number;
}

export interface SimulationScenario {
  type: 'PESSIMISTIC' | 'MODERATE' | 'OPTIMISTIC';
  annualReturn: number;
  totalReturn: number;
  finalAmount: number;
}

// --- Notification preferences ---
export interface UpdateNotificationPreferencesRequest {
  push: NotificationChannelPrefs;
  email: NotificationChannelPrefs;
}

export interface NotificationChannelPrefs {
  financial: boolean;
  investment: boolean;
  campaigns: boolean;
  gamification: boolean;
  content: boolean;
  reminders: boolean;
}

// --- Security ---
export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePinRequest {
  currentPin: string;
  newPin: string;
}

export interface SetPinRequest {
  pin: string;
}

// --- GDPR ---
export interface GdprRightRequest {
  type: GdprRightType;
  message?: string;
}

export interface GdprRightResponse {
  id: number;
  type: GdprRightType;
  label: string;
  description: string;
  status: 'PENDING' | 'PROCESSED';
  createdAt: string;
  answeredAt: string | null;
}

// --- Device Token (push notifications) ---
export interface RegisterDeviceTokenRequest {
  token: string;
  platform: 'IOS' | 'ANDROID';
}

// --- AG Vote ---
export interface AgVoteRequest {
  resolutionId: string;
  answer: 'YES' | 'NO' | 'ABSTAIN';
}

// --- FAQ ---
export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  position: number;
}

// ============================================================
// Response DTOs (réponses spécifiques de l'API)
// ============================================================

export interface AuthTokensResponse {
  token: string;
}

export interface TrackGamificationResponse {
  points: number;
  newTotal: number;
  levelUp?: string;
  badge?: Badge;
}

export interface CardWalletProvisioningResponse {
  provisioningData: unknown;
}

export interface CardTransaction {
  id: string;
  amount: number;
  currency: string;
  label: string;
  merchantName: string;
  merchantCategory: string | null;
  status: 'COMPLETED' | 'PENDING' | 'FAILED';
  date: string;
  type: string;
}

// --- Common ---
export interface Amount {
  value: number;
  currency: string; // "EUR"
}

// --- Pulse (Home) ---
export interface PulseData {
  user: Pick<User, 'firstName' | 'lastName'>;
  portfolio: Pick<Portfolio, 'totalValue' | 'performanceYTD' | 'performanceHistory'>;
  wallet: Pick<Wallet, 'balance'>;
  card: Pick<AnaxagoCard, 'last4' | 'status'> | null;
  recentEvents: PulseEvent[];
  gamification: Pick<UserGamification, 'level' | 'points' | 'currentStreak' | 'progressToNextLevel'>;
  unreadNotificationsCount: number;
}

export interface PulseEvent {
  id: string;
  type: 'DIVIDEND' | 'INVESTMENT' | 'ARTICLE' | 'CAMPAIGN' | 'CARD_PAYMENT' | 'LEVEL_UP' | 'BADGE';
  title: string;
  subtitle: string | null;
  date: string;
  amount: Amount | null;
  actionUrl: string | null;
}
