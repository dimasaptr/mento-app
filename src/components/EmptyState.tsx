import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { maxFontSizeMultiplier, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppIcon, type AppIconName } from './AppIcon';
import { AppText } from './AppText';
import { Button } from './Button';

export interface EmptyStateProps {
  icon: AppIconName;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  actionTestID?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionTestID,
  style,
  testID,
}: EmptyStateProps) {
  const { tokens } = useTheme();
  const hasAction = Boolean(actionLabel && onAction);

  return (
    <View style={[styles.container, style]} testID={testID}>
      <View
        style={[
          styles.iconWrap,
          {
            backgroundColor: tokens.bgSurface,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <AppIcon name={icon} size={28} color={tokens.accentPrimary} />
      </View>
      <AppText
        variant="display"
        maxFontSizeMultiplier={maxFontSizeMultiplier.content}
        style={[styles.title, { color: tokens.textPrimary }]}
      >
        {title}
      </AppText>
      {description ? (
        <AppText
          variant="body"
          style={[styles.description, { color: tokens.textSecondary }]}
        >
          {description}
        </AppText>
      ) : null}
      {hasAction && actionLabel && onAction ? (
        <Button
          label={actionLabel}
          onPress={onAction}
          style={styles.action}
          testID={actionTestID}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.md,
    gap: spacing.md,
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    lineHeight: 28,
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    maxWidth: 300,
  },
  action: {
    marginTop: spacing.xs,
  },
});
