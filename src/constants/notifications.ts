// ============================================================
// Anaxago Mobile — Notification Constants
// ============================================================

import type { NotificationCategory } from '@/src/types';

// --- Non-deactivable categories ---
export const MANDATORY_CATEGORIES: NotificationCategory[] = [
  'FINANCIAL',
  'INVESTMENT',
];

// --- Channel IDs (Android) ---
export const NOTIFICATION_CHANNELS = {
  FINANCIAL: {
    id: 'anaxago_financial',
    name: 'Transactions & Paiements',
    description: 'Paiements carte, virements, dividendes',
    importance: 5, // MAX
    sound: 'payment.wav',
  },
  INVESTMENT: {
    id: 'anaxago_investment',
    name: 'Investissements',
    description: 'Signatures, confirmations, nouvelles opportunités',
    importance: 4, // HIGH
    sound: 'default',
  },
  CONTENT: {
    id: 'anaxago_content',
    name: 'Contenu & Articles',
    description: 'Nouveaux articles, cours Academy',
    importance: 3, // DEFAULT
    sound: 'default',
  },
  GAMIFICATION: {
    id: 'anaxago_gamification',
    name: 'Récompenses & Défis',
    description: 'Niveaux, badges, défis',
    importance: 3, // DEFAULT
    sound: 'level_up.wav',
  },
  REMINDER: {
    id: 'anaxago_reminder',
    name: 'Rappels',
    description: 'KYC, profil, portefeuille',
    importance: 2, // LOW
    sound: 'default',
  },
} as const;
