import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Circle, Svg } from 'react-native-svg';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { getButtonPalette, type ButtonVariant } from '@/lib/theme';

import { AppIcon, type AppIconName } from './AppIcon';
import { AppText } from './AppText';

const DEFAULT_HOLD_DURATION_MS = 1500;
const RING_SIZE = 34;
const RING_STROKE_WIDTH = 3;
const RING_RADIUS = (RING_SIZE - RING_STROKE_WIDTH) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface HoldButtonProps {
  label: string;
  onComplete: () => void;
  holdDurationMs?: number;
  holdingLabel?: string;
  variant?: ButtonVariant;
  orientation?: 'horizontal' | 'vertical';
  icon?: AppIconName;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

function formatHoldSeconds(durationMs: number): string {
  const seconds = durationMs / 1000;
  if (Number.isInteger(seconds)) {
    return String(seconds);
  }
  return seconds.toFixed(1).replace('.', ',');
}

export function HoldButton({
  label,
  onComplete,
  holdDurationMs = DEFAULT_HOLD_DURATION_MS,
  holdingLabel,
  variant = 'primary',
  orientation = 'horizontal',
  icon,
  disabled = false,
  style,
  testID,
}: HoldButtonProps) {
  const { tokens, resolved } = useTheme();
  const palette = getButtonPalette(variant, tokens, resolved);
  const isVertical = orientation === 'vertical';
  const durationMs = Math.max(1, holdDurationMs);
  const [isHolding, setIsHolding] = useState(false);
  const progress = useSharedValue(0);
  const holdingRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCompleteRef = useRef(onComplete);
  const durationRef = useRef(durationMs);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    durationRef.current = durationMs;
  }, [durationMs]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_CIRCUMFERENCE * (1 - progress.value),
  }));

  const cancelHold = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (holdingRef.current) {
      holdingRef.current = false;
      setIsHolding(false);
      cancelAnimation(progress);
      progress.set(
        withTiming(0, {
          duration: 140,
          easing: Easing.out(Easing.quad),
        }),
      );
    }
  }, [progress]);

  useEffect(() => {
    if (disabled) {
      cancelHold();
    }
  }, [disabled, cancelHold]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState !== 'active') {
        cancelHold();
      }
    });
    return () => subscription.remove();
  }, [cancelHold]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      cancelAnimation(progress);
    };
  }, [progress]);

  const handlePressIn = () => {
    if (disabled || holdingRef.current) {
      return;
    }
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    holdingRef.current = true;
    setIsHolding(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
      () => undefined,
    );
    cancelAnimation(progress);
    progress.set(0);
    progress.set(
      withTiming(1, {
        duration: durationRef.current,
        easing: Easing.linear,
      }),
    );
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      if (!holdingRef.current) {
        return;
      }
      holdingRef.current = false;
      setIsHolding(false);
      Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => undefined);
      progress.set(
        withTiming(0, {
          duration: 180,
          easing: Easing.out(Easing.quad),
        }),
      );
      onCompleteRef.current();
    }, durationRef.current);
  };

  const handlePressOut = () => {
    cancelHold();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={`Tekan dan tahan selama ${formatHoldSeconds(durationMs)} detik`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      testID={testID}
      style={({ pressed }) => [
        styles.container,
        isVertical ? styles.containerVertical : null,
        {
          backgroundColor: palette.background,
          borderColor: palette.border,
          opacity: disabled ? 0.45 : pressed && !isHolding ? 0.88 : 1,
        },
        style,
      ]}
    >
      <View style={styles.ringWrap}>
        <Svg
          width={RING_SIZE}
          height={RING_SIZE}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        >
          <Circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            stroke={palette.foreground}
            strokeOpacity={0.25}
            strokeWidth={RING_STROKE_WIDTH}
            fill="none"
          />
          <AnimatedCircle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RING_RADIUS}
            stroke={palette.foreground}
            strokeWidth={RING_STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={[RING_CIRCUMFERENCE, RING_CIRCUMFERENCE]}
            strokeDashoffset={RING_CIRCUMFERENCE}
            animatedProps={animatedProps}
            fill="none"
            transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
          />
        </Svg>
        {icon ? (
          <View
            style={[StyleSheet.absoluteFill, styles.ringIcon]}
            pointerEvents="none"
          >
            <AppIcon name={icon} size={15} color={palette.foreground} />
          </View>
        ) : null}
      </View>
      <View
        style={[
          styles.labelWrap,
          isVertical ? styles.labelWrapVertical : null,
        ]}
      >
        <AppText
          variant="bodyStrong"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
          style={[
            styles.label,
            isVertical ? styles.labelVertical : null,
            { color: palette.foreground },
          ]}
        >
          {isHolding ? (holdingLabel ?? label) : label}
        </AppText>
        <AppText
          variant="label"
          numberOfLines={1}
          style={[
            styles.hint,
            { color: palette.foreground, opacity: 0.9 },
          ]}
        >
          Tahan {formatHoldSeconds(durationMs)} dtk
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  containerVertical: {
    minHeight: 72,
    flexDirection: 'column',
    gap: 2,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
  },
  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelWrap: {
    flexShrink: 1,
    gap: 1,
  },
  labelWrapVertical: {
    alignItems: 'center',
    gap: 0,
  },
  label: {
    fontSize: 15,
  },
  labelVertical: {
    fontSize: 14,
    lineHeight: 19,
  },
  hint: {
    fontSize: 11,
    letterSpacing: 0.1,
  },
});
