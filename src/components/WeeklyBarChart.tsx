import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { formatAngka } from '@/lib/format';
import type { WeeklyBar } from '@/lib/report';

import { AppText } from './AppText';

const CHART_HEIGHT = 172;
const PLOT_TOP = 12;
const PLOT_BOTTOM = 154;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;
const HORIZONTAL_PAD = 4;
const MAX_BAR_WIDTH = 38;

export interface WeeklyBarChartProps {
  bars: readonly WeeklyBar[];
}

export function WeeklyBarChart({ bars }: WeeklyBarChartProps) {
  const { tokens } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const [selectedWeek, setSelectedWeek] = useState<number | undefined>(undefined);
  const selectedBar = bars.find((bar) => bar.weekNumber === selectedWeek);
  const fallbackWidth = Math.max(220, Math.min(400, windowWidth - 88));
  const chartWidth = measuredWidth > 0 ? measuredWidth : fallbackWidth;
  const maxMinutes = bars.reduce(
    (highest, bar) => Math.max(highest, bar.totalMinutes),
    0,
  );
  const scaleMax = maxMinutes > 0 ? maxMinutes : 1;
  const slotWidth = (chartWidth - HORIZONTAL_PAD * 2) / Math.max(bars.length, 1);
  const barWidth = Math.max(
    10,
    Math.min(MAX_BAR_WIDTH, slotWidth * 0.54),
  );

  function handleLayout(event: LayoutChangeEvent): void {
    const nextWidth = Math.round(event.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== measuredWidth) {
      setMeasuredWidth(nextWidth);
    }
  }

  const gridFractions = [0, 0.5, 1];

  return (
    <View
      onLayout={handleLayout}
      style={styles.wrap}
      testID="rekap-chart"
    >
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Grafik batang menit latihan per pekan: ${bars
          .map((bar) => `${bar.label} ${formatAngka(Math.round(bar.totalMinutes))} menit`)
          .join(', ')}`}
      >
        <Svg
          width="100%"
          height={CHART_HEIGHT}
          viewBox={`0 0 ${chartWidth} ${CHART_HEIGHT}`}
          testID="rekap-chart-svg"
        >
          {gridFractions.map((fraction) => {
            const y = PLOT_BOTTOM - fraction * PLOT_HEIGHT;
            return (
              <Line
                key={`grid-${fraction}`}
                x1={HORIZONTAL_PAD}
                y1={y}
                x2={chartWidth - HORIZONTAL_PAD}
                y2={y}
                stroke={tokens.borderSubtle}
                strokeWidth={1}
                strokeDasharray={fraction === 0 ? undefined : '3 5'}
              />
            );
          })}

          {bars.map((bar, index) => {
            const centerX =
              HORIZONTAL_PAD + slotWidth * index + slotWidth / 2;
            const x = centerX - barWidth / 2;
            const rawHeight = (bar.totalMinutes / scaleMax) * PLOT_HEIGHT;
            const valueHeight =
              bar.totalMinutes > 0 ? Math.max(4, rawHeight) : 0;
            const y = PLOT_BOTTOM - valueHeight;
            const isSelected = selectedWeek === bar.weekNumber;
            const opacity =
              selectedWeek !== undefined
                ? isSelected
                  ? 1
                  : 0.35
                : bar.totalMinutes === maxMinutes
                  ? 1
                  : 0.55;
            return (
              <Rect
                key={`bar-${bar.weekNumber}`}
                testID={`rekap-chart-bar-${index}`}
                x={x}
                y={y}
                width={barWidth}
                height={valueHeight}
                rx={Math.min(8, barWidth / 2)}
                fill={isSelected ? tokens.accentSecondary : tokens.accentPrimary}
                opacity={opacity}
              />
            );
          })}
        </Svg>
      </View>

      <View style={styles.labelsRow}>
        {bars.map((bar, index) => {
          const isSelected = selectedWeek === bar.weekNumber;
          return (
            <Pressable
              key={`label-${bar.weekNumber}`}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`${bar.label}, ${bar.rangeLabel}, ${formatAngka(Math.round(bar.totalMinutes))} menit, ${bar.sessions} sesi`}
              onPress={() =>
                setSelectedWeek((prev) =>
                  prev === bar.weekNumber ? undefined : bar.weekNumber,
                )
              }
              style={({ pressed }) => [
                styles.labelColumn,
                isSelected && {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tokens.accentSecondary,
                  borderWidth: 1,
                  borderRadius: radius.sm,
                },
                { opacity: pressed ? 0.75 : 1 },
              ]}
              testID={`rekap-chart-label-${index}`}
            >
              <AppText
                variant="label"
                numeric
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.72}
                style={[
                  styles.weekLabel,
                  { color: isSelected ? tokens.accentSecondary : tokens.textSecondary },
                ]}
              >
                {bar.rangeLabel}
              </AppText>
              <AppText
                variant="metric"
                numeric
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[styles.value, { color: tokens.textPrimary }]}
                testID={`rekap-chart-value-${index}`}
              >
                {formatAngka(Math.round(bar.totalMinutes))}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {selectedBar ? (
        <View
          testID="rekap-chart-detail"
          style={[
            styles.detailBox,
            { backgroundColor: tokens.bgPrimary, borderColor: tokens.borderSubtle },
          ]}
        >
          <AppText variant="bodyStrong" style={{ color: tokens.accentSecondary }}>
            {selectedBar.label} · {selectedBar.rangeLabel}
          </AppText>
          <AppText numeric style={{ color: tokens.textPrimary }}>
            {formatAngka(Math.round(selectedBar.totalMinutes))} menit · {selectedBar.sessions} sesi · {formatAngka(Math.round(selectedBar.calories))} kkal
          </AppText>
        </View>
      ) : (
        <AppText style={[styles.hint, { color: tokens.textSecondary }]}>
          Ketuk pekan di bawah grafik untuk melihat rincian tanggal dan sesi.
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
    gap: spacing.xs,
  },
  labelsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  labelColumn: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    paddingHorizontal: 2,
    paddingVertical: 4,
  },
  detailBox: {
    padding: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    gap: 2,
  },
  hint: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  weekLabel: {
    fontSize: 10,
    lineHeight: 15,
    letterSpacing: 0.2,
    textTransform: 'none',
    textAlign: 'center',
  },
  value: {
    fontSize: 15,
    lineHeight: 19,
  },
});
