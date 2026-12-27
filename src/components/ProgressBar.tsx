import { StyleSheet, View, type DimensionValue } from 'react-native';

import { useTheme } from '@/hooks/useTheme';

export interface ProgressBarProps {
  value: number;
  max: number;
  color?: string;
  height?: number;
  accessibilityLabel?: string;
  testID?: string;
}

function clampRatio(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, value / max));
}

export function ProgressBar({
  value,
  max,
  color,
  height = 10,
  accessibilityLabel,
  testID,
}: ProgressBarProps) {
  const { tokens } = useTheme();
  const ratio = clampRatio(value, max);
  const widthPercent: DimensionValue = `${Math.round(ratio * 10000) / 100}%`;
  const safeMax = Number.isFinite(max) && max > 0 ? max : 0;
  const safeNow =
    Number.isFinite(value) && value > 0
      ? Math.min(value, safeMax)
      : 0;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? 'Progres'}
      accessibilityValue={{
        min: 0,
        max: safeMax,
        now: safeNow,
      }}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={safeNow}
      testID={testID}
      style={[
        styles.track,
        {
          height,
          borderRadius: height / 2,
          backgroundColor: tokens.borderSubtle,
        },
      ]}
    >
      <View
        testID={testID ? `${testID}-fill` : undefined}
        style={[
          styles.fill,
          {
            width: widthPercent,
            borderRadius: height / 2,
            backgroundColor: color ?? tokens.accentPrimary,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
