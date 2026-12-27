import type { ComponentProps } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import {
  maxFontSizeMultiplier,
  radius,
  spacing,
  type ThemeTokens,
} from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppIcon, type AppIconName } from './AppIcon';
import { AppText } from './AppText';
import { Card } from './Card';

export type StatTone = 'default' | 'accent' | 'secondary' | 'danger';

export interface StatCardProps {
  label: string;
  value: string | number;
  unit?: string;
  hint?: string;
  icon?: AppIconName;
  tone?: StatTone;
  style?: ComponentProps<typeof Card>['style'];
  testID?: string;
}

const toneToken: Record<StatTone, keyof ThemeTokens> = {
  default: 'textPrimary',
  accent: 'accentPrimary',
  secondary: 'accentSecondary',
  danger: 'accentDanger',
};

export function StatCard({
  label,
  value,
  unit,
  hint,
  icon,
  tone = 'default',
  style,
  testID,
}: StatCardProps) {
  const { tokens } = useTheme();
  const { width } = useWindowDimensions();
  const valueColor = tokens[toneToken[tone]];
  const valueSize = width <= 340 ? 26 : 30;

  return (
    <Card
      padded={false}
      style={[styles.card, style]}
      testID={testID}
      accessible
      accessibilityLabel={[label, value, unit, hint].filter((part) => part != null).join(' ')}
    >
      <View style={styles.topRow}>
        <AppText
          variant="label"
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[styles.label, { color: tokens.textSecondary }]}
        >
          {label}
        </AppText>
        {icon ? <AppIcon name={icon} size={16} color={valueColor} /> : null}
      </View>
      <View style={styles.valueRow}>
        <AppText
          variant="metric"
          numeric
          maxFontSizeMultiplier={maxFontSizeMultiplier.metric}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={{
            color: valueColor,
            fontSize: valueSize,
            lineHeight: valueSize + 4,
            maxWidth: '100%',
          }}
        >
          {value}
        </AppText>
        {unit ? (
          <AppText
            variant="bodyStrong"
            style={[styles.unit, { color: tokens.textSecondary }]}
          >
            {unit}
          </AppText>
        ) : null}
      </View>
      {hint ? (
        <AppText
          variant="body"
          style={[styles.hint, { color: tokens.textSecondary }]}
        >
          {hint}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    gap: spacing.xs,
    borderRadius: radius.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  label: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 16,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: spacing.xxs,
  },
  unit: {
    fontSize: 12,
    paddingBottom: 4,
  },
  hint: {
    fontSize: 12,
    lineHeight: 16,
  },
});
