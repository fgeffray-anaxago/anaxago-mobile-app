// ============================================================
// Anaxago Mobile — Gamification Constants
// ============================================================

import type { GamificationLevelName } from '@/src/types';

// --- Level definition (client-side enrichment) ---
export interface LevelDefinition {
  name: GamificationLevelName;
  label: string;
  threshold: number;
  benefits: string[];
}

// --- Point Rules ---
export const POINTS = {
  // Daily
  APP_OPEN: 5,
  PORTFOLIO_VIEW: 5,

  // Streaks
  STREAK_7_DAYS: 50,
  STREAK_30_DAYS: 250,

  // Content
  READ_ARTICLE: 10,
  COMPLETE_QUIZ: 25,

  // Card
  ACTIVATE_CARD: 200,
  ADD_CARD_TO_WALLET: 100,
  FIRST_CARD_PAYMENT: 100,
  CARD_PAYMENT_PER_10_EUR: 1,
  CARD_PAYMENT_DIVIDEND_MULTIPLIER: 2,

  // Investment
  FIRST_INVESTMENT: 500,
  INVESTMENT_BASE: 100,
  INVESTMENT_PER_100_EUR: 1,

  // Wallet
  FIRST_PAYIN: 100,
  MONTHLY_PAYIN: 20,
  WALLET_BALANCE_ABOVE_500: 30,

  // Social
  REFERRAL: 500,

  // Governance
  AG_VOTE: 50,

  // Onboarding
  COMPLETE_PROFILE: 200,
  ENABLE_NOTIFICATIONS: 50,
  ENABLE_BIOMETRIC: 30,
} as const;

// --- Levels ---
export const LEVELS: LevelDefinition[] = [
  {
    name: 'BRONZE',
    label: 'Bronze',
    threshold: 0,
    benefits: [
      'Accès standard à l\'application',
      'Carte Anaxago virtuelle',
    ],
  },
  {
    name: 'SILVER',
    label: 'Argent',
    threshold: 1_000,
    benefits: [
      'Accès anticipé aux campagnes (24h)',
      'Contenu exclusif Argent',
    ],
  },
  {
    name: 'GOLD',
    label: 'Or',
    threshold: 5_000,
    benefits: [
      'Frais d\'entrée réduits (-0,5%)',
      'Accès anticipé aux campagnes (48h)',
      'Contenu exclusif Or',
    ],
  },
  {
    name: 'PLATINUM',
    label: 'Platine',
    threshold: 15_000,
    benefits: [
      'Appel trimestriel avec un conseiller',
      'Invitation aux événements Anaxago',
      'Frais d\'entrée réduits (-1%)',
      'Accès anticipé aux campagnes (72h)',
    ],
  },
  {
    name: 'BLACK',
    label: 'Black',
    threshold: 50_000,
    benefits: [
      'Frais préférentiels personnalisés',
      'Accès aux deals exclusifs',
      'Service conciergerie dédié',
      'Accès anticipé illimité',
    ],
  },
];

// --- Badges ---
export const BADGE_DEFINITIONS = {
  FIRST_INVESTMENT: {
    id: 'first_investment',
    name: 'Premier Pas',
    description: 'Réaliser son premier investissement',
    icon: 'rocket',
    category: 'investment',
  },
  DIVERSIFIER: {
    id: 'diversifier',
    name: 'Diversificateur',
    description: 'Investir dans 3 classes d\'actifs différentes',
    icon: 'pie-chart',
    category: 'investment',
  },
  LOYAL_365: {
    id: 'loyal_365',
    name: 'Fidèle',
    description: 'Série de 365 jours consécutifs',
    icon: 'flame',
    category: 'engagement',
  },
  VOTER: {
    id: 'voter',
    name: 'Citoyen',
    description: 'Voter à une Assemblée Générale',
    icon: 'check-square',
    category: 'governance',
  },
  CARD_MASTER: {
    id: 'card_master',
    name: 'Carte Gold',
    description: 'Atteindre 1 000€ de paiements par carte',
    icon: 'credit-card',
    category: 'card',
  },
  AMBASSADOR: {
    id: 'ambassador',
    name: 'Ambassadeur',
    description: 'Parrainer 5 amis',
    icon: 'users',
    category: 'social',
  },
  SCHOLAR: {
    id: 'scholar',
    name: 'Érudit',
    description: 'Lire 20 articles ou cours Academy',
    icon: 'book-open',
    category: 'content',
  },
  BIG_SPENDER: {
    id: 'big_spender',
    name: 'Grand Investisseur',
    description: 'Investir plus de 50 000€ au total',
    icon: 'trending-up',
    category: 'investment',
  },
} as const;

// --- Challenges Templates ---
export const CHALLENGE_TEMPLATES = [
  {
    id: 'diversify_monthly',
    title: 'Diversification du mois',
    description: 'Investir dans 2 classes d\'actifs différentes ce mois-ci',
    reward: 200,
    durationDays: 30,
  },
  {
    id: 'content_week',
    title: 'Semaine de la connaissance',
    description: 'Lire 5 articles cette semaine',
    reward: 100,
    durationDays: 7,
  },
  {
    id: 'card_activation',
    title: 'Carte en action',
    description: 'Réaliser 10 paiements par carte ce mois-ci',
    reward: 150,
    durationDays: 30,
  },
  {
    id: 'payin_boost',
    title: 'Alimenter son compte',
    description: 'Alimenter son portefeuille 3 fois ce mois-ci',
    reward: 100,
    durationDays: 30,
  },
] as const;
