import { describe, expect, it } from 'vitest';

import {
  darkTokens,
  lightTokens,
  maxFontSizeMultiplier,
  numericTextStyle,
} from '@/constants/theme';
import {
  getButtonPalette,
  getThemeTokens,
  isThemeMode,
  resolveThemeMode,
} from '@/lib/theme';

describe('resolveThemeMode', () => {
  it('memakai mode eksplisit dan mengabaikan tema sistem', () => {
    expect(resolveThemeMode('dark', 'light')).toBe('dark');
    expect(resolveThemeMode('light', 'dark')).toBe('light');
    expect(resolveThemeMode('dark', null)).toBe('dark');
    expect(resolveThemeMode('light', undefined)).toBe('light');
  });

  it('mengikuti tema sistem saat mode system', () => {
    expect(resolveThemeMode('system', 'dark')).toBe('dark');
    expect(resolveThemeMode('system', 'light')).toBe('light');
  });

  it('fallback ke dark saat tema sistem tidak diketahui', () => {
    expect(resolveThemeMode('system', null)).toBe('dark');
    expect(resolveThemeMode('system', undefined)).toBe('dark');
  });
});

describe('isThemeMode', () => {
  it('hanya menerima dark, light, system', () => {
    expect(isThemeMode('dark')).toBe(true);
    expect(isThemeMode('light')).toBe(true);
    expect(isThemeMode('system')).toBe(true);
    expect(isThemeMode('sepia')).toBe(false);
    expect(isThemeMode(null)).toBe(false);
    expect(isThemeMode(1)).toBe(false);
  });
});

describe('token tema', () => {
  it('dark mode sesuai spesifikasi OLED', () => {
    expect(darkTokens).toEqual({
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
    });
  });

  it('light mode sesuai spesifikasi High-Contrast Outdoor', () => {
    expect(lightTokens).toEqual({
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
    });
  });

  it('getThemeTokens mengembalikan token tema yang tepat', () => {
    expect(getThemeTokens('dark', 'light')).toBe(darkTokens);
    expect(getThemeTokens('light', 'dark')).toBe(lightTokens);
    expect(getThemeTokens('system', 'dark')).toBe(darkTokens);
    expect(getThemeTokens('system', 'light')).toBe(lightTokens);
  });

  it('aturan tipografi & angka tabular terpasang', () => {
    expect(numericTextStyle).toEqual({ fontVariant: ['tabular-nums'] });
    expect(maxFontSizeMultiplier).toEqual({ metric: 1.15, content: 1.3 });
  });
});

describe('getButtonPalette', () => {
  it('primary memakai accentPrimary dengan teks kontras per tema', () => {
    expect(getButtonPalette('primary', darkTokens, 'dark')).toEqual({
      background: '#CCFF00',
      foreground: '#000000',
      border: '#CCFF00',
    });
    expect(getButtonPalette('primary', lightTokens, 'light')).toEqual({
      background: '#047857',
      foreground: '#FFFFFF',
      border: '#047857',
    });
  });

  it('secondary memakai surface, border, dan teks utama', () => {
    expect(getButtonPalette('secondary', darkTokens, 'dark')).toEqual({
      background: '#141416',
      foreground: '#FFFFFF',
      border: '#2A2A2E',
    });
    expect(getButtonPalette('secondary', lightTokens, 'light')).toEqual({
      background: '#FFFFFF',
      foreground: '#000000',
      border: '#CBD5E1',
    });
  });

  it('danger memakai accentDanger dengan teks kontras per tema', () => {
    expect(getButtonPalette('danger', darkTokens, 'dark')).toEqual({
      background: '#FF3B30',
      foreground: '#000000',
      border: '#FF3B30',
    });
    expect(getButtonPalette('danger', lightTokens, 'light')).toEqual({
      background: '#B91C1C',
      foreground: '#FFFFFF',
      border: '#B91C1C',
    });
  });
});
