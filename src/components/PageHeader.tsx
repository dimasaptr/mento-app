import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { maxFontSizeMultiplier, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppIcon } from './AppIcon';
import { AppText } from './AppText';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  backTestID?: string;
  titleTestID?: string;
  style?: StyleProp<ViewStyle>;
}

export function PageHeader({
  title,
  subtitle,
  onBack,
  backLabel = 'Kembali',
  backTestID = 'page-header-back',
  titleTestID,
  style,
}: PageHeaderProps) {
  const { tokens } = useTheme();

  return (
    <View style={[styles.container, style]}>
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          testID={backTestID}
          style={({ pressed }) => [
            styles.backButton,
            {
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <AppIcon
            name="chevron-back"
            size={19}
            color={tokens.textSecondary}
          />
          <AppText
            variant="bodyStrong"
            style={[styles.backLabel, { color: tokens.textSecondary }]}
          >
            {backLabel}
          </AppText>
        </Pressable>
      ) : null}
      <AppText
        accessibilityRole="header"
        variant="display"
        maxFontSizeMultiplier={maxFontSizeMultiplier.content}
        style={[
          styles.title,
          title.length > 24 && styles.longTitle,
          { color: tokens.textPrimary },
        ]}
        testID={titleTestID}
      >
        {title}
      </AppText>
      {subtitle ? (
        <AppText
          variant="body"
          style={[styles.subtitle, { color: tokens.textSecondary }]}
        >
          {subtitle}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.xs,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xxs,
    minHeight: 48,
    paddingRight: spacing.md,
  },
  backLabel: {
    fontSize: 14,
    lineHeight: 20,
  },
  title: {
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: 0.2,
  },
  longTitle: {
    fontSize: 29,
    lineHeight: 36,
  },
  subtitle: {
    marginTop: spacing.xxs,
  },
});
