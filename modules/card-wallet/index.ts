// ============================================================
// Card Wallet Native Module — TypeScript wrapper
// Bridges PassKit (iOS) and TapAndPay (Android) for in-app
// payment card provisioning to Apple/Google Wallet.
// ============================================================

import { NativeModules, Platform } from 'react-native';

interface CardWalletNativeModule {
  canAddPaymentPass(): Promise<boolean>;
  isCardInWallet(last4: string): Promise<boolean>;
  startProvisioning(provisioningData: Record<string, unknown>): Promise<{ success: boolean; last4?: string }>;
}

const NativeCardWallet: CardWalletNativeModule | undefined = NativeModules.CardWalletModule;

/**
 * Check if the device supports adding payment cards to the wallet.
 * Returns false on unsupported devices or simulators.
 */
export async function canAddToWallet(): Promise<boolean> {
  if (!NativeCardWallet) {
    console.warn('[CardWallet] Native module not available');
    return false;
  }
  try {
    return await NativeCardWallet.canAddPaymentPass();
  } catch {
    return false;
  }
}

/**
 * Check if a card (by last4 digits) is already in the device wallet.
 */
export async function isCardInWallet(last4: string): Promise<boolean> {
  if (!NativeCardWallet) return false;
  try {
    return await NativeCardWallet.isCardInWallet(last4);
  } catch {
    return false;
  }
}

export interface AppleProvisioningData {
  cardholderName: string;
  primaryAccountSuffix: string;
  localizedDescription?: string;
}

export interface GoogleProvisioningData {
  opaquePaymentCard: string;
  displayName: string;
  last4: string;
  cardholderName: string;
  address?: {
    street?: string;
    city?: string;
    postalCode?: string;
    countryCode?: string;
  };
}

/**
 * Start the native in-app provisioning flow.
 * On iOS: presents PKAddPaymentPassViewController
 * On Android: launches Google TapAndPay push tokenize flow
 *
 * @param data - Platform-specific provisioning data from the backend
 * @returns Promise resolving with { success: true } on success
 * @throws Error with code CANCELLED, UNSUPPORTED, PROVISIONING_ERROR, etc.
 */
export async function startProvisioning(
  data: AppleProvisioningData | GoogleProvisioningData,
): Promise<{ success: boolean; last4?: string }> {
  if (!NativeCardWallet) {
    throw new Error('CardWallet native module not available');
  }
  return NativeCardWallet.startProvisioning(data as Record<string, unknown>);
}

/**
 * Get the current platform wallet name for display purposes.
 */
export function getWalletName(): string {
  return Platform.OS === 'ios' ? 'Apple Wallet' : 'Google Wallet';
}

export const CardWallet = {
  canAddToWallet,
  isCardInWallet,
  startProvisioning,
  getWalletName,
};
