import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { getButtonPalette } from '@/lib/theme';

import { AppIcon, type AppIconName } from './AppIcon';
import { AppText } from './AppText';

export interface FilterChipProps {
  label: string;
  selected?: boolean;
  icon?: AppIconName;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function FilterChip({
  label,
  selected = false,
  icon,
  onPress,
  style,
  testID,
}: FilterChipProps) {
  const { tokens, resolved } = useTheme();
  const primary = getButtonPalette('primary', tokens, resolved);
  const background = selected ? primary.background : tokens.bgSurface;
  const foreground = selected ? primary.foreground : tokens.textSecondary;
  const border = selected ? primary.border : tokens.borderSubtle;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      aria-pressed={selected}
      onPress={onPress}
      testID={testID}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: background,
          borderColor: border,
          opacity: pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {icon ? <AppIcon name={icon} size={18} color={foreground} /> : null}
      <AppText
        variant="bodyStrong"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.78}
        style={[styles.label, { color: foreground }]}
      >
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    flexShrink: 1,
  },
});
