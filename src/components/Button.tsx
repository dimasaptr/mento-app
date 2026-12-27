import {
  Pressable,
  StyleSheet,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { getButtonPalette, type ButtonVariant } from '@/lib/theme';

import { AppIcon, type AppIconName } from './AppIcon';
import { AppText } from './AppText';

export type ButtonSize = 'md' | 'lg';

export interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  icon?: AppIconName;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  style,
  textStyle,
  accessibilityLabel,
  testID,
}: ButtonProps) {
  const { tokens, resolved } = useTheme();
  const palette = getButtonPalette(variant, tokens, resolved);
  const isLarge = size === 'lg';
  const iconSize = isLarge ? 20 : 18;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: isLarge ? 56 : 48,
          backgroundColor: palette.background,
          borderColor: palette.border,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
          transform: [{ scale: pressed && !disabled ? 0.985 : 1 }],
        },
        fullWidth ? styles.fullWidth : null,
        style,
      ]}
    >
      {icon && iconPosition === 'left' ? (
        <AppIcon name={icon} size={iconSize} color={palette.foreground} />
      ) : null}
      <AppText
        variant="bodyStrong"
        numberOfLines={2}
        adjustsFontSizeToFit
        minimumFontScale={0.75}
        style={[
          styles.label,
          { color: palette.foreground, fontSize: isLarge ? 16 : 15 },
          textStyle,
        ]}
      >
        {label}
      </AppText>
      {icon && iconPosition === 'right' ? (
        <AppIcon name={icon} size={iconSize} color={palette.foreground} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  label: {
    flexShrink: 1,
    textAlign: 'center',
  },
});
