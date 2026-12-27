import type { TextStyle } from 'react-native';

export type ThemeMode = 'dark' | 'light' | 'system';
export type ResolvedTheme = 'dark' | 'light';

export interface ThemeTokens {
  bgPrimary: string;
  bgSurface: string;
  borderSubtle: string;
  textPrimary: string;
  textSecondary: string;
  accentPrimary: string;
  accentSecondary: string;
  accentDanger: string;
  tierBronze: string;
  tierSilver: string;
  tierGold: string;
}

export const darkTokens = {
  bgPrimary: '#000000',
  bgSurface: '#141416',
  borderSubtle: '#2A2A2E',
  textPrimary: '#FFFFFF',
  textSecondary: '#8E8E93',
  accentPrimary: '#CCFF00',
  accentSecondary: '#00E5FF',
  accentDanger: '#FF3B30',
  tierBronze: '#CD7F32',
  tierSilver: '#C0C0C0',
  tierGold: '#FFD700',
} as const satisfies ThemeTokens;

export const lightTokens = {
  bgPrimary: '#F4F5F7',
  bgSurface: '#FFFFFF',
  borderSubtle: '#CBD5E1',
  textPrimary: '#000000',
  textSecondary: '#475569',
  accentPrimary: '#047857',
  accentSecondary: '#1D4ED8',
  accentDanger: '#B91C1C',
  tierBronze: '#9A5B13',
  tierSilver: '#64748B',
  tierGold: '#B45309',
} as const satisfies ThemeTokens;

export const themes = {
  dark: darkTokens,
  light: lightTokens,
} as const satisfies Record<ResolvedTheme, ThemeTokens>;

export const fonts = {
  displaySemiBold: 'BarlowCondensed_600SemiBold',
  displayBold: 'BarlowCondensed_700Bold',
  displayExtraBold: 'BarlowCondensed_800ExtraBold',
  bodyRegular: 'PlusJakartaSans_400Regular',
  bodyMedium: 'PlusJakartaSans_500Medium',
  bodySemiBold: 'PlusJakartaSans_600SemiBold',
  bodyBold: 'PlusJakartaSans_700Bold',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const maxFontSizeMultiplier = {
  metric: 1.15,
  content: 1.3,
} as const;

export const numericTextStyle: TextStyle = {
  fontVariant: ['tabular-nums'],
};
