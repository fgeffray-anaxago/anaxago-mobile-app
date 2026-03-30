// ============================================================
// Anaxago Mobile — Environment Configuration
// ============================================================

const ENV = {
  development: {
    // Pour device physique : URL ngrok (tunnel vers Caddy local)
    // En local (simulateur) : 'https://www.anaxago.localhost'
    API_URL: 'https://marlen-uncredulous-unsecretly.ngrok-free.dev',
    MANGOPAY_CLIENT_ID: 'anaxago-sandbox',
    MANGOPAY_ENV: 'SANDBOX' as const,
  },
  staging: {
    API_URL: 'https://staging.anaxago.com',
    MANGOPAY_CLIENT_ID: 'anaxago-sandbox',
    MANGOPAY_ENV: 'SANDBOX' as const,
  },
  production: {
    API_URL: 'https://www.anaxago.com',
    MANGOPAY_CLIENT_ID: 'anaxago',
    MANGOPAY_ENV: 'PRODUCTION' as const,
  },
} as const;

type Environment = keyof typeof ENV;

const currentEnv: Environment = (process.env.EXPO_PUBLIC_ENV as Environment) || 'development';

export const config = {
  ...ENV[currentEnv],
  ENV: currentEnv,
  IS_DEV: currentEnv === 'development',
  IS_PROD: currentEnv === 'production',

  // Auth
  JWT_STORAGE_KEY: 'anaxago_jwt',
  JWT_TTL: 10800, // 3h — matches Lexik JWT config
  PIN_STORAGE_KEY: 'anaxago_pin',
  BIOMETRIC_ENABLED_KEY: 'anaxago_biometric',
  ONBOARDING_DONE_KEY: 'anaxago_onboarding_done',
  MAGIC_CODE_LENGTH: 6,
  MAGIC_CODE_TTL: 300, // 5 minutes

  // Notifications
  PUSH_TOKEN_KEY: 'anaxago_push_token',

  // Gamification
  STREAK_CHECK_INTERVAL: 60_000, // 1 minute
  POINTS_ANIMATION_DURATION: 800,

  // Cache
  CACHE_TTL: 5 * 60 * 1000, // 5 minutes
  STALE_TIME: 2 * 60 * 1000, // 2 minutes
};

export type Config = typeof config;
