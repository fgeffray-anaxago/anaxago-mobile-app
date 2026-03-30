// ============================================================
// Anaxago Mobile — Auth Layout
// ============================================================

import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="login" />
      <Stack.Screen name="magic-code" />
      <Stack.Screen name="biometric-setup" />
      <Stack.Screen name="pin-setup" />
    </Stack>
  );
}
