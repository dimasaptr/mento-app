import type { ReactNode, RefObject } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

export interface ScreenProps {
  children?: ReactNode;
  scroll?: boolean;
  edges?: readonly Edge[];
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  scrollRef?: RefObject<ScrollViewInstance | null>;
  testID?: string;
}

const DEFAULT_EDGES: readonly Edge[] = ['top', 'left', 'right'];

export function Screen({
  children,
  scroll = true,
  edges = DEFAULT_EDGES,
  contentContainerStyle,
  style,
  scrollRef,
  testID,
}: ScreenProps) {
  const { tokens } = useTheme();
  const { width } = useWindowDimensions();
  const horizontalPadding = width <= 320 ? spacing.md : spacing.lg;
  const safeEdges = [...edges];

  const contentStyle = [
    styles.content,
    { paddingHorizontal: horizontalPadding },
    contentContainerStyle,
  ];

  return (
    <SafeAreaView
      edges={safeEdges}
      style={[
        styles.root,
        { backgroundColor: tokens.bgPrimary },
        style,
      ]}
      testID={testID}
    >
      {scroll ? (
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={contentStyle}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode="on-drag"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
});
