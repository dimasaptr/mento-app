import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';
import type { StyleProp, TextStyle } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

export type AppIconName = ComponentProps<typeof Ionicons>['name'];

export function toAppIconName(
  name: string | undefined,
  fallback: AppIconName = 'fitness-outline',
): AppIconName {
  return (name ?? fallback) as AppIconName;
}

export interface AppIconProps {
  name: AppIconName;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
  testID?: string;
}

export function AppIcon({
  name,
  size = 22,
  color,
  style,
  testID,
}: AppIconProps) {
  const { tokens } = useTheme();

  return (
    <Ionicons
      name={name}
      size={size}
      color={color ?? tokens.textPrimary}
      style={style}
      testID={testID}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
