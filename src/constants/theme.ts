// ============================================================
// Anaxago Mobile — Design System
// ============================================================

import { Platform } from 'react-native';

// --- Brand Colors ---
export const brand = {
  primary: '#1B3A5C',       // Bleu Anaxago (foncé)
  primaryLight: '#2A5A8C',  // Bleu clair
  primaryDark: '#0F2340',   // Bleu très foncé
  accent: '#C8A864',        // Or / doré
  accentLight: '#E8D4A0',   // Or clair

  success: '#2ECC71',
  successLight: '#D5F5E3',
  warning: '#F39C12',
  warningLight: '#FEF3CD',
  error: '#E74C3C',
  errorLight: '#FADBD8',
  info: '#3498DB',
  infoLight: '#D6EAF8',
} as const;

// --- Gamification Level Colors ---
export const levelColors = {
  BRONZE: '#CD7F32',
  SILVER: '#C0C0C0',
  GOLD: '#FFD700',
  PLATINUM: '#B9F2FF',
  BLACK: '#1C1C1C',
} as const;

// --- Theme ---
export const Colors = {
  light: {
    text: '#1A1A2E',
    textSecondary: '#6B7280',
    textTertiary: '#9CA3AF',
    background: '#F8F9FA',
    backgroundCard: '#FFFFFF',
    backgroundElevated: '#FFFFFF',
    border: '#E5E7EB',
    borderLight: '#F3F4F6',
    tint: brand.primary,
    icon: '#6B7280',
    tabIconDefault: '#9CA3AF',
    tabIconSelected: brand.primary,
    tabBar: '#FFFFFF',
    tabBarBorder: '#E5E7EB',
    skeleton: '#E5E7EB',
    overlay: 'rgba(0, 0, 0, 0.5)',
    // Semantic
    positive: brand.success,
    positiveBackground: brand.successLight,
    negative: brand.error,
    negativeBackground: brand.errorLight,
  },
  dark: {
    text: '#F9FAFB',
    textSecondary: '#9CA3AF',
    textTertiary: '#6B7280',
    background: '#0F1117',
    backgroundCard: '#1A1D26',
    backgroundElevated: '#242733',
    border: '#2D3039',
    borderLight: '#1F222B',
    tint: brand.accentLight,
    icon: '#9CA3AF',
    tabIconDefault: '#6B7280',
    tabIconSelected: brand.accentLight,
    tabBar: '#1A1D26',
    tabBarBorder: '#2D3039',
    skeleton: '#2D3039',
    overlay: 'rgba(0, 0, 0, 0.7)',
    // Semantic
    positive: '#2ECC71',
    positiveBackground: 'rgba(46, 204, 113, 0.15)',
    negative: '#E74C3C',
    negativeBackground: 'rgba(231, 76, 60, 0.15)',
  },
  // --- Accessible variants: higher contrast, bolder borders ---
  lightAccess: {
    text: '#000000',
    textSecondary: '#3D4451',
    textTertiary: '#5C6370',
    background: '#FFFFFF',
    backgroundCard: '#FFFFFF',
    backgroundElevated: '#F5F5F5',
    border: '#9CA3AF',
    borderLight: '#D1D5DB',
    tint: brand.primaryDark,
    icon: '#3D4451',
    tabIconDefault: '#5C6370',
    tabIconSelected: brand.primaryDark,
    tabBar: '#FFFFFF',
    tabBarBorder: '#9CA3AF',
    skeleton: '#D1D5DB',
    overlay: 'rgba(0, 0, 0, 0.6)',
    positive: '#1A9E4F',
    positiveBackground: '#D5F5E3',
    negative: '#C0392B',
    negativeBackground: '#FADBD8',
  },
  darkAccess: {
    text: '#FFFFFF',
    textSecondary: '#D1D5DB',
    textTertiary: '#9CA3AF',
    background: '#000000',
    backgroundCard: '#1A1A1A',
    backgroundElevated: '#2A2A2A',
    border: '#6B7280',
    borderLight: '#3D4451',
    tint: '#FFD700',
    icon: '#D1D5DB',
    tabIconDefault: '#9CA3AF',
    tabIconSelected: '#FFD700',
    tabBar: '#1A1A1A',
    tabBarBorder: '#6B7280',
    skeleton: '#3D4451',
    overlay: 'rgba(0, 0, 0, 0.8)',
    positive: '#4ADE80',
    positiveBackground: 'rgba(74, 222, 128, 0.2)',
    negative: '#F87171',
    negativeBackground: 'rgba(248, 113, 113, 0.2)',
  },
} as const;

// --- Typography ---
export const Fonts = Platform.select({
  ios: {
    sans: 'System',
    serif: 'Georgia',
    mono: 'Menlo',
  },
  default: {
    sans: 'Roboto',
    serif: 'serif',
    mono: 'monospace',
  },
})!;

// --- Font sizes (mutable — swapped by accessibility toggle) ---
const FONT_SIZE_DEFAULT = {
  xs: 11, sm: 13, md: 15, lg: 17, xl: 20,
  '2xl': 24, '3xl': 30, '4xl': 36, hero: 48,
};
const FONT_SIZE_ACCESS = {
  xs: 14, sm: 16, md: 18, lg: 21, xl: 24,
  '2xl': 28, '3xl': 34, '4xl': 42, hero: 54,
};

export const fontSize: Record<string, number> = { ...FONT_SIZE_DEFAULT };

export const fontWeight = {
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  heavy: '800' as const,
};

export const lineHeight = {
  tight: 1.2,
  normal: 1.4,
  relaxed: 1.6,
};

// --- Spacing (mutable — swapped by accessibility toggle) ---
const SPACING_DEFAULT = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20,
  '2xl': 24, '3xl': 32, '4xl': 40, '5xl': 48, '6xl': 64,
};
const SPACING_ACCESS = {
  xs: 6, sm: 10, md: 14, lg: 20, xl: 24,
  '2xl': 28, '3xl': 36, '4xl': 44, '5xl': 52, '6xl': 68,
};

export const spacing: Record<string, number> = { ...SPACING_DEFAULT };

// --- Min touch target (accessibility) ---
export let minTouchTarget = 44;

/** Called by the theme provider to swap tokens — mutates in place so every import sees the change */
export function applyAccessMode(on: boolean) {
  Object.assign(fontSize, on ? FONT_SIZE_ACCESS : FONT_SIZE_DEFAULT);
  Object.assign(spacing, on ? SPACING_ACCESS : SPACING_DEFAULT);
  minTouchTarget = on ? 52 : 44;
}

// --- Radius ---
export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  full: 9999,
} as const;

// --- Shadows ---
export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 4,
  },
} as const;

// --- Animations ---
export const animation = {
  fast: 150,
  normal: 300,
  slow: 500,
  spring: {
    damping: 15,
    stiffness: 150,
    mass: 1,
  },
} as const;

export type ThemeMode = 'light' | 'dark';
export type ThemeColors = { [K in keyof typeof Colors.light]: string };
