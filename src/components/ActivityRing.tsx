import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Line } from 'react-native-svg';

import { maxFontSizeMultiplier } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { formatAngka } from '@/lib/format';

import { AppText } from './AppText';

const TICK_COUNT = 60;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const RING_DURATION_MS = 650;
const COUNT_UP_DURATION_MS = 320;

export interface ActivityRingProps {
  size: number;
  value: number;
  target: number;
  centerValue: string;
  unit?: string;
  accessibilityLabel?: string;
  animateCountUp?: boolean;
  testID?: string;
}

function clampRatio(value: number, target: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(target) || target <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, value / target));
}

interface Tick {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  major: boolean;
  index: number;
}

function buildTicks(size: number): Tick[] {
  const center = size / 2;
  const outer = center - 2;
  const ticks: Tick[] = [];

  for (let index = 0; index < TICK_COUNT; index += 1) {
    const angle = ((index * 360) / TICK_COUNT - 90) * (Math.PI / 180);
    const major = index % 5 === 0;
    const inner = outer - (major ? 8 : 4);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ticks.push({
      x1: center + cos * inner,
      y1: center + sin * inner,
      x2: center + cos * outer,
      y2: center + sin * outer,
      major,
      index,
    });
  }

  return ticks;
}

export function ActivityRing({
  size,
  value,
  target,
  centerValue,
  unit,
  accessibilityLabel,
  animateCountUp = true,
  testID,
}: ActivityRingProps) {
  const { tokens } = useTheme();
  const safeSize =
    Number.isFinite(size) && size >= 48 ? size : 48;
  const ratio = clampRatio(value, target);
  const center = safeSize / 2;
  const strokeWidth = Math.max(7, Math.round(safeSize * 0.065));
  const radius = Math.max(
    16,
    center - Math.max(17, Math.round(safeSize * 0.13)),
  );
  const circumference = 2 * Math.PI * radius;
  const ticks = useMemo(() => buildTicks(safeSize), [safeSize]);
  const reduceMotion = useReducedMotion();
  const shouldCount = animateCountUp && !reduceMotion;
  // Titik pemisah ribuan membutuhkan sekitar setengah lebar satu digit.
  const units = centerValue.replace(/\./g, '').length + (centerValue.match(/\./g)?.length ?? 0) / 2;
  const valueFontSize = Math.floor(safeSize * Math.min(0.27, 1.02 / Math.max(1, units)));
  const label = accessibilityLabel ?? 'Progres kalori';
  const safeTarget = Math.max(0, Math.round(target));
  const safeNow = Number.isFinite(value)
    ? Math.min(Math.max(0, Math.round(value)), safeTarget)
    : 0;
  const targetCount = Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : 0;
  const progress = useSharedValue(0);
  const [displayCount, setDisplayCount] = useState(0);
  const displayRef = useRef(0);
  const settledRef = useRef(0);

  useEffect(() => {
    progress.value = withTiming(ratio, {
      duration: reduceMotion ? 0 : RING_DURATION_MS,
      easing: Easing.out(Easing.cubic),
    });
    return () => cancelAnimation(progress);
  }, [progress, ratio, reduceMotion]);

  useEffect(() => {
    if (!shouldCount) {
      return;
    }
    const from = settledRef.current;
    const to = targetCount;
    if (from === to) {
      displayRef.current = to;
      settledRef.current = to;
      return;
    }
    if (typeof requestAnimationFrame !== 'function') {
      const timer = setTimeout(() => {
        displayRef.current = to;
        settledRef.current = to;
        setDisplayCount(to);
      }, 0);
      return () => clearTimeout(timer);
    }
    let frame: number | undefined;
    const startedAt = Date.now();
    const tick = () => {
      const elapsed = Math.min(
        1,
        Math.max(0, (Date.now() - startedAt) / COUNT_UP_DURATION_MS),
      );
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const next = Math.round(from + (to - from) * eased);
      displayRef.current = next;
      setDisplayCount(next);
      if (elapsed < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        settledRef.current = to;
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      if (frame !== undefined) {
        cancelAnimationFrame(frame);
      }
      settledRef.current = displayRef.current;
    };
  }, [shouldCount, targetCount]);

  const animatedCircleProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));
  const renderedCenter = shouldCount
    ? formatAngka(displayCount)
    : centerValue;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{
        min: 0,
        max: safeTarget,
        now: safeNow,
        text: `${centerValue} dari ${formatAngka(safeTarget)} ${unit ?? ''}`,
      }}
      aria-valuemin={0}
      aria-valuemax={safeTarget}
      aria-valuenow={safeNow}
      testID={testID}
      style={[styles.container, { width: safeSize, height: safeSize }]}
    >
      <Svg width={safeSize} height={safeSize} viewBox={`0 0 ${safeSize} ${safeSize}`}>
        <G>
          {ticks.map((tick) => (
            <Line
              key={tick.index}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={
                ratio > 0 && tick.index / TICK_COUNT <= ratio
                  ? tokens.accentPrimary
                  : tokens.borderSubtle
              }
              strokeWidth={tick.major ? 2 : 1.2}
              strokeLinecap="round"
            />
          ))}
        </G>
        <G rotation={-90} originX={center} originY={center}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={tokens.borderSubtle}
            strokeWidth={strokeWidth}
          />
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={tokens.accentPrimary}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={circumference * (1 - ratio)}
            animatedProps={animatedCircleProps}
          />
        </G>
      </Svg>

      <View
        pointerEvents="none"
        style={[styles.center, { width: safeSize, height: safeSize }]}
      >
        <AppText
          variant="metric"
          numeric
          maxFontSizeMultiplier={maxFontSizeMultiplier.metric}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={[
            styles.value,
            {
              color: tokens.textPrimary,
              fontSize: valueFontSize,
              lineHeight: Math.ceil(valueFontSize * 1.2),
            },
          ]}
        >
          {renderedCenter}
        </AppText>
        {unit ? (
          <AppText
            variant="label"
            style={[styles.unit, { color: tokens.textSecondary }]}
          >
            {unit}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    textAlign: 'center',
  },
  unit: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
});
