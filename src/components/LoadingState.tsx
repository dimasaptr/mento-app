import {
  ActivityIndicator,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppText } from './AppText';

export interface LoadingStateProps {
  label?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function LoadingState({
  label = 'Memuat…',
  style,
  testID,
}: LoadingStateProps) {
  const { tokens } = useTheme();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      testID={testID}
      style={[styles.container, style]}
    >
      <ActivityIndicator size="small" color={tokens.accentPrimary} />
      <AppText variant="body" style={{ color: tokens.textSecondary }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
    minHeight: 140,
  },
});
