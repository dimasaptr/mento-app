import * as SystemUI from 'expo-system-ui';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { useColorScheme } from 'react-native';

import {
  themes,
  type ResolvedTheme,
  type ThemeMode,
  type ThemeTokens,
} from '@/constants/theme';
import { resolveThemeMode } from '@/lib/theme';
import { useProfileStore } from '@/store/profileStore';

export interface ThemeContextValue {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  tokens: ThemeTokens;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const mode = useProfileStore((state) => state.themeMode);
  const setMode = useProfileStore((state) => state.setThemeMode);

  const resolved = resolveThemeMode(mode, systemScheme);
  const tokens = themes[resolved];

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(tokens.bgPrimary).catch(() => undefined);
  }, [tokens.bgPrimary]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      resolved,
      tokens,
      isDark: resolved === 'dark',
      setMode,
    }),
    [mode, resolved, tokens, setMode],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme harus digunakan di dalam ThemeProvider');
  }
  return context;
}
