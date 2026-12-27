import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export type CardTone = 'default' | 'accent' | 'secondary' | 'danger';

export interface CardProps extends ViewProps {
  children?: ReactNode;
  tone?: CardTone;
  padded?: boolean;
}

export function Card({
  children,
  tone = 'default',
  padded = true,
  style,
  ...rest
}: CardProps) {
  const { tokens } = useTheme();

  const borderColor =
    tone === 'accent'
      ? tokens.accentPrimary
      : tone === 'secondary'
        ? tokens.accentSecondary
        : tone === 'danger'
          ? tokens.accentDanger
          : tokens.borderSubtle;

  return (
    <View
      {...rest}
      style={[
        styles.base,
        { backgroundColor: tokens.bgSurface, borderColor },
        padded ? styles.padded : null,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: radius.lg,
  },
  padded: {
    padding: spacing.lg,
  },
});
