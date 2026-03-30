import { useTheme } from '@/src/providers/theme.provider';

export function useColorScheme(): 'light' | 'dark' {
  const { colorScheme } = useTheme();
  return colorScheme;
}

export function useColors() {
  const { colors } = useTheme();
  return colors;
}
