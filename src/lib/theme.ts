import {
  themes,
  type ResolvedTheme,
  type ThemeMode,
  type ThemeTokens,
} from '@/constants/theme';

export type SystemColorScheme = 'dark' | 'light' | null | undefined;

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'dark' || value === 'light' || value === 'system';
}

export function resolveThemeMode(
  mode: ThemeMode,
  systemScheme: SystemColorScheme,
): ResolvedTheme {
  if (mode === 'dark' || mode === 'light') {
    return mode;
  }
  return systemScheme === 'light' ? 'light' : 'dark';
}

export function getThemeTokens(
  mode: ThemeMode,
  systemScheme: SystemColorScheme,
): ThemeTokens {
  return themes[resolveThemeMode(mode, systemScheme)];
}

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

export interface ButtonPalette {
  background: string;
  foreground: string;
  border: string;
}

const accentForeground: Record<ResolvedTheme, string> = {
  dark: '#000000',
  light: '#FFFFFF',
};

export function getButtonPalette(
  variant: ButtonVariant,
  tokens: ThemeTokens,
  resolved: ResolvedTheme,
): ButtonPalette {
  switch (variant) {
    case 'primary':
      return {
        background: tokens.accentPrimary,
        foreground: accentForeground[resolved],
        border: tokens.accentPrimary,
      };
    case 'secondary':
      return {
        background: tokens.bgSurface,
        foreground: tokens.textPrimary,
        border: tokens.borderSubtle,
      };
    case 'danger':
      return {
        background: tokens.accentDanger,
        foreground: accentForeground[resolved],
        border: tokens.accentDanger,
      };
  }
}
