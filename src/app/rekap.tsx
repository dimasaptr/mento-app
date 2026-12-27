import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';

import { AchievementMedal } from '@/components/AchievementMedal';
import { AppIcon, type AppIconName } from '@/components/AppIcon';
import { ExerciseIcon } from '@/components/ExerciseIcon';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { StatCard } from '@/components/StatCard';
import { WeeklyBarChart } from '@/components/WeeklyBarChart';
import { fonts, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import {
  formatMonthTitle,
  isFutureMonth,
  isSameMonth,
  shiftMonth,
} from '@/lib/attendance';
import { TIER_LABELS } from '@/lib/collection';
import { formatAngka, formatTanggalSingkat } from '@/lib/format';
import {
  buildMonthlyReport,
  type ComparisonDirection,
  type MetricComparison,
} from '@/lib/report';
import { useAchievementStore } from '@/store/achievementStore';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';

const REFRESH_INTERVAL_MS = 30_000;

type CompareKey = 'minutes' | 'calories' | 'sessions' | 'days';

interface CompareRow {
  key: CompareKey;
  label: string;
  unit: string;
  comparison: MetricComparison;
}

function directionColor(
  direction: ComparisonDirection,
  tokens: ReturnType<typeof useTheme>['tokens'],
): string {
  if (direction === 'naik') {
    return tokens.accentPrimary;
  }
  if (direction === 'turun') {
    return tokens.accentDanger;
  }
  return tokens.textSecondary;
}

function directionIcon(direction: ComparisonDirection): AppIconName {
  if (direction === 'naik') {
    return 'trending-up-outline';
  }
  if (direction === 'turun') {
    return 'trending-down-outline';
  }
  return 'remove-outline';
}

function describeComparison(comparison: MetricComparison): string {
  if (comparison.direction === 'sama') {
    return 'Sama';
  }
  const prefix = comparison.direction === 'naik' ? 'Naik' : 'Turun';
  if (
    comparison.percentChange === null ||
    !Number.isFinite(comparison.percentChange)
  ) {
    return prefix;
  }
  return `${prefix} ${formatAngka(Math.round(Math.abs(comparison.percentChange)))}%`;
}

interface SectionHeadingProps {
  title: string;
  helper?: string;
}

function SectionHeading({
  title,
  helper,
}: SectionHeadingProps) {
  const { tokens } = useTheme();
  return (
    <View style={styles.sectionHeading}>
      <AppText
        variant="bodyStrong"
        style={[styles.sectionTitle, { color: tokens.textPrimary }]}
      >
        {title}
      </AppText>
      {helper !== undefined ? (
        <AppText
          style={[styles.sectionHelper, { color: tokens.textSecondary }]}
        >
          {helper}
        </AppText>
      ) : null}
    </View>
  );
}

export default function RekapScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [now, setNow] = useState(() => Date.now());
  const [viewMonth, setViewMonth] = useState(() => {
    const initial = new Date();
    return { year: initial.getFullYear(), monthIndex: initial.getMonth() };
  });

  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const timer = setInterval(() => setNow(Date.now()), REFRESH_INTERVAL_MS);
      return () => clearInterval(timer);
    }, []),
  );

  const sessions = useSessionStore((state) => state.sessions);
  const ledger = useProgressStore((state) => state.ledger);
  const unlocked = useAchievementStore((state) => state.unlocked);

  const report = useMemo(
    () =>
      buildMonthlyReport(sessions, viewMonth.year, viewMonth.monthIndex, {
        ledger,
        unlocked,
      }),
    [sessions, viewMonth, ledger, unlocked],
  );

  const nextMonth = shiftMonth(viewMonth.year, viewMonth.monthIndex, 1);
  const canGoNext = !isFutureMonth(nextMonth.year, nextMonth.monthIndex, now);
  const isCurrentMonth = isSameMonth(viewMonth.year, viewMonth.monthIndex, now);

  const horizontalPadding = width <= 320 ? spacing.md : spacing.lg;
  const usableWidth = Math.min(width, 480) - horizontalPadding * 2;
  const metricCardWidth = Math.floor((usableWidth - spacing.sm) / 2);
  const monthTitleSize = width <= 340 ? 21 : 26;

  const compareRows: readonly CompareRow[] = [
    {
      key: 'minutes',
      label: 'Total menit',
      unit: 'mnt',
      comparison: report.comparison.minutes,
    },
    {
      key: 'calories',
      label: 'Total kalori',
      unit: 'kkal',
      comparison: report.comparison.calories,
    },
    {
      key: 'sessions',
      label: 'Jumlah sesi',
      unit: 'sesi',
      comparison: report.comparison.sessions,
    },
    {
      key: 'days',
      label: 'Hari hadir',
      unit: 'hari',
      comparison: report.comparison.attendanceDays,
    },
  ];

  function currentMonthState(): { year: number; monthIndex: number } {
    const current = new Date();
    return { year: current.getFullYear(), monthIndex: current.getMonth() };
  }

  function handleBack(): void {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/absensi');
  }

  function goToPreviousMonth(): void {
    setViewMonth((current) =>
      shiftMonth(current.year, current.monthIndex, -1),
    );
  }

  function goToNextMonth(): void {
    if (!canGoNext) {
      return;
    }
    setViewMonth((current) => shiftMonth(current.year, current.monthIndex, 1));
  }

  function goToCurrentMonth(): void {
    setViewMonth(currentMonthState());
  }

  const emptyDescription = isCurrentMonth
    ? `Belum ada sesi latihan pada ${report.title}. Mulai latihan pertamamu untuk mengisi rekap bulan ini.`
    : `Tidak ada sesi tercatat pada ${report.title}. Pilih bulan lain atau kembali ke bulan berjalan.`;

  return (
    <Screen testID="screen-rekap">
      <PageHeader
        title="Rekap bulanan"
        onBack={handleBack}
        backTestID="rekap-back"
        titleTestID="rekap-title"
      />

      <Card style={styles.monthCard} testID="rekap-month-picker">
        <View style={styles.monthRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bulan sebelumnya"
            onPress={goToPreviousMonth}
            testID="rekap-prev"
            style={({ pressed }) => [
              styles.monthNav,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <AppIcon
              name="chevron-back"
              size={20}
              color={tokens.textPrimary}
            />
          </Pressable>

          <View style={styles.monthCopy}>
            <AppText
              variant="display"
              numeric
              maxFontSizeMultiplier={1.15}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.65}
              style={[
                styles.monthTitle,
                {
                  color: tokens.textPrimary,
                  fontSize: monthTitleSize,
                  lineHeight: monthTitleSize + 4,
                },
              ]}
              testID="rekap-month-title"
            >
              {formatMonthTitle(viewMonth.year, viewMonth.monthIndex)}
            </AppText>
            <AppText
              style={[styles.monthHint, { color: tokens.textSecondary }]}
              testID="rekap-month-current"
            >
              {isCurrentMonth ? 'Bulan berjalan' : 'Riwayat bulan terpilih'}
            </AppText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bulan berikutnya"
            accessibilityState={{ disabled: !canGoNext }}
            disabled={!canGoNext}
            onPress={goToNextMonth}
            testID="rekap-next"
            style={({ pressed }) => [
              styles.monthNav,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
                opacity: !canGoNext ? 0.35 : pressed ? 0.75 : 1,
              },
            ]}
          >
            <AppIcon
              name="chevron-forward"
              size={20}
              color={tokens.textPrimary}
            />
          </Pressable>
        </View>

        {!isCurrentMonth ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kembali ke bulan berjalan"
            onPress={goToCurrentMonth}
            testID="rekap-go-current"
            style={({ pressed }) => [
              styles.currentButton,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <AppIcon
              name="today-outline"
              size={15}
              color={tokens.accentSecondary}
            />
            <AppText
              variant="bodyStrong"
              style={[styles.currentButtonText, { color: tokens.accentSecondary }]}
            >
              Ke Bulan Berjalan
            </AppText>
          </Pressable>
        ) : null}
      </Card>

      {report.isEmpty ? (
        <EmptyState
          icon="bar-chart-outline"
          title="Belum ada aktivitas"
          description={emptyDescription}
          actionLabel={
            isCurrentMonth ? 'Mulai dari Home' : 'Ke Bulan Berjalan'
          }
          onAction={
            isCurrentMonth
              ? () => router.navigate('/')
              : goToCurrentMonth
          }
          actionTestID={
            isCurrentMonth ? 'rekap-empty-action' : 'rekap-empty-current'
          }
          testID="rekap-empty"
        />
      ) : (
        <>
          <Card style={styles.sectionCard} testID="rekap-chart-card">
            <SectionHeading
              title="Menit per pekan"
              helper={`Total ${formatAngka(Math.round(report.metrics.totalMinutes))} menit dalam ${report.weeklyBars.length} pekan.`}
            />
            <WeeklyBarChart bars={report.weeklyBars} />
          </Card>

          <View style={styles.metricsGrid} testID="rekap-metrics">
            <StatCard
              label="Durasi"
              value={formatAngka(Math.round(report.metrics.totalMinutes))}
              unit="mnt"
              style={{ width: metricCardWidth }}
              testID="rekap-metric-minutes"
            />
            <StatCard
              label="Kalori"
              value={formatAngka(Math.round(report.metrics.totalCalories))}
              unit="kkal"
              style={{ width: metricCardWidth }}
              testID="rekap-metric-calories"
            />
            <StatCard
              label="Sesi latihan"
              value={report.metrics.sessionCount}
              unit="sesi"
              style={{ width: metricCardWidth }}
              testID="rekap-metric-sessions"
            />
            <StatCard
              label="Hari aktif"
              value={report.metrics.attendanceDays}
              unit="hari"
              style={{ width: metricCardWidth }}
              testID="rekap-metric-days"
            />
            <StatCard
              label="Streak terlama"
              value={report.metrics.longestStreak}
              unit="hari"
              style={{ width: metricCardWidth }}
              testID="rekap-metric-streak"
            />
            <StatCard
              label="Rata-rata per hari aktif"
              value={formatAngka(
                Math.round(report.metrics.averageMinutesPerActiveDay),
              )}
              unit="mnt"
              style={{ width: metricCardWidth }}
              testID="rekap-metric-avg"
            />
          </View>

          {report.topSports.length > 0 ? (
            <Card style={styles.sectionCard} testID="rekap-top-card">
              <SectionHeading
                title="Tiga olahraga teratas"
                helper={`Berdasarkan sesi latihan di ${report.title}.`}
              />
              <View style={styles.topList}>
                {report.topSports.map((sport, index) => {
                  const rankColor =
                    index === 0
                      ? tokens.accentPrimary
                      : index === 1
                        ? tokens.accentSecondary
                        : tokens.tierGold;
                  return (
                    <View
                      key={sport.exerciseId}
                      style={[
                        styles.topRow,
                        {
                          backgroundColor: tokens.bgPrimary,
                          borderColor: tokens.borderSubtle,
                        },
                      ]}
                      testID={`rekap-top-sport-${index}`}
                    >
                      <View style={styles.topHeader}>
                        <View
                          style={[
                            styles.rankBadge,
                            {
                              backgroundColor: tokens.bgSurface,
                              borderColor: rankColor,
                            },
                          ]}
                        >
                          <AppText
                            variant="label"
                            numeric
                            style={[styles.rankText, { color: rankColor }]}
                          >
                            #{index + 1}
                          </AppText>
                        </View>
                        <View
                          style={[
                            styles.topIcon,
                            {
                              backgroundColor: tokens.bgSurface,
                              borderColor: tokens.borderSubtle,
                            },
                          ]}
                        >
                          <ExerciseIcon
                            id={sport.exerciseId}
                            fallback={sport.exerciseIkon}
                            size={16}
                            color={rankColor}
                          />
                        </View>
                        <View style={styles.topCopy}>
                          <AppText
                            variant="bodyStrong"
                            style={{ color: tokens.textPrimary }}
                            testID={`rekap-top-sport-name-${index}`}
                          >
                            {sport.exerciseName}
                          </AppText>
                          <AppText
                            style={[
                              styles.topMeta,
                              { color: tokens.textSecondary },
                            ]}
                          >
                            {sport.categoryLabel ?? 'Olahraga'} •{' '}
                            {sport.sessionCount} sesi
                          </AppText>
                        </View>
                      </View>
                      <View style={styles.topMetrics}>
                        <AppText
                          variant="bodyStrong"
                          numeric
                          numberOfLines={1}
                          style={[styles.topMinutes, { color: rankColor }]}
                          testID={`rekap-top-sport-minutes-${index}`}
                        >
                          {formatAngka(Math.round(sport.minutes))} mnt
                        </AppText>
                        <AppText
                          numeric
                          style={[styles.topShare, { color: tokens.textSecondary }]}
                          testID={`rekap-top-sport-share-${index}`}
                        >
                          {Math.round(sport.share * 100)}% dari total menit
                        </AppText>
                      </View>
                      <ProgressBar
                        value={sport.minutes}
                        max={report.metrics.totalMinutes}
                        color={rankColor}
                        height={6}
                        accessibilityLabel={`${sport.exerciseName}: ${formatAngka(Math.round(sport.minutes))} menit`}
                        testID={`rekap-top-sport-bar-${index}`}
                      />
                    </View>
                  );
                })}
              </View>
            </Card>
          ) : null}

          <Card style={styles.sectionCard} testID="rekap-comparison-card">
            <SectionHeading
              title={`Dibanding ${report.comparison.previousTitle}`}
              helper={
                isCurrentMonth
                  ? `Bulan berjalan (1–${new Date(now).getDate()} ${report.title}) dibanding bulan penuh sebelumnya.`
                  : 'Perubahan dibanding bulan sebelumnya.'
              }
            />
            <View style={styles.compareList}>
              {compareRows.map((row) => {
                const color = directionColor(row.comparison.direction, tokens);
                const currentText = `${formatAngka(Math.round(row.comparison.current))} ${row.unit}`;
                const previousText = `${formatAngka(Math.round(row.comparison.previous))} ${row.unit}`;
                return (
                  <View
                    key={row.key}
                    style={[
                      styles.compareRow,
                      {
                        backgroundColor: tokens.bgPrimary,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                    testID={`rekap-compare-${row.key}`}
                  >
                    <View style={styles.compareTop}>
                      <AppText
                        variant="bodyStrong"
                        style={{ color: tokens.textPrimary }}
                      >
                        {row.label}
                      </AppText>
                      <View
                        style={[
                          styles.compareBadge,
                          {
                            backgroundColor: tokens.bgSurface,
                            borderColor: color,
                          },
                        ]}
                        testID={`rekap-compare-badge-${row.key}`}
                      >
                        <AppIcon
                          name={directionIcon(row.comparison.direction)}
                          size={13}
                          color={color}
                        />
                        <AppText
                          variant="label"
                          numeric
                          style={[styles.compareBadgeText, { color }]}
                        >
                          {describeComparison(row.comparison)}
                        </AppText>
                      </View>
                    </View>
                    <AppText
                      numeric
                      style={[styles.compareDetail, { color: tokens.textSecondary }]}
                      testID={`rekap-compare-detail-${row.key}`}
                    >
                      {currentText} dari {previousText} bulan lalu
                    </AppText>
                  </View>
                );
              })}
            </View>
          </Card>

          <Card style={styles.sectionCard} testID="rekap-rewards-card">
            <SectionHeading
              title="Poin dan medali baru"
              helper={`Sepanjang ${report.title}.`}
            />

            <View style={styles.rewardRow}>
              <View
                style={[
                  styles.rewardBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  style={[styles.rewardLabel, { color: tokens.textSecondary }]}
                >
                  Poin Didapat
                </AppText>
                <View style={styles.rewardValueRow}>
                  <AppText
                    variant="metric"
                    numeric
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                    style={[
                      styles.rewardValue,
                      { color: tokens.accentPrimary },
                    ]}
                    testID="rekap-points-value"
                  >
                    +{formatAngka(report.pointsEarned)}
                  </AppText>
                  <AppText
                    style={[
                      styles.rewardUnit,
                      { color: tokens.textSecondary },
                    ]}
                  >
                    poin
                  </AppText>
                </View>
                <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
                  Total mutasi positif
                </AppText>
              </View>

              <View
                style={[
                  styles.rewardBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  style={[styles.rewardLabel, { color: tokens.textSecondary }]}
                >
                  Medali Baru
                </AppText>
                <View style={styles.rewardValueRow}>
                  <AppText
                    variant="metric"
                    numeric
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.6}
                    style={[
                      styles.rewardValue,
                      { color: tokens.accentSecondary },
                    ]}
                    testID="rekap-medals-count"
                  >
                    {report.newMedals.length}
                  </AppText>
                  <AppText
                    style={[
                      styles.rewardUnit,
                      { color: tokens.textSecondary },
                    ]}
                  >
                    medali
                  </AppText>
                </View>
                <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
                  Dibuka bulan ini
                </AppText>
              </View>
            </View>

            {report.newMedals.length === 0 ? (
              <View
                style={[
                  styles.medalsEmpty,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
                testID="rekap-medals-empty"
              >
                <AppIcon
                  name="medal-outline"
                  size={18}
                  color={tokens.textSecondary}
                />
                <AppText
                  style={[styles.helper, { color: tokens.textSecondary }]}
                >
                  Belum ada medali baru di bulan ini. Terus latihan untuk
                  membuka medali berikutnya.
                </AppText>
              </View>
            ) : (
              <View style={styles.medalList} testID="rekap-medal-list">
                {report.newMedals.map((medal) => (
                  <View
                    key={medal.id}
                    style={[
                      styles.medalRow,
                      {
                        backgroundColor: tokens.bgPrimary,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                    testID={`rekap-medal-item-${medal.id}`}
                  >
                    <AchievementMedal
                      tier={medal.tier}
                      unlocked
                      size={36}
                    />
                    <View style={styles.medalCopy}>
                      <AppText
                        variant="bodyStrong"
                        numberOfLines={2}
                        style={{ color: tokens.textPrimary }}
                        testID={`rekap-medal-title-${medal.id}`}
                      >
                        {medal.judul}
                      </AppText>
                      <AppText
                        numeric
                        style={[
                          styles.medalMeta,
                          { color: tokens.textSecondary },
                        ]}
                        testID={`rekap-medal-meta-${medal.id}`}
                      >
                        {TIER_LABELS[medal.tier]}
                        {medal.gelar !== undefined
                          ? ` • Gelar ${medal.gelar}`
                          : ''}
                      </AppText>
                      <AppText
                        numeric
                        style={[
                          styles.medalDate,
                          { color: tokens.textSecondary },
                        ]}
                        testID={`rekap-medal-date-${medal.id}`}
                      >
                        {formatTanggalSingkat(medal.unlockedAt)}
                      </AppText>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthCard: {
    gap: spacing.sm,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  monthNav: {
    width: 44,
    height: 44,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  monthCopy: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 1,
  },
  monthTitle: {
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  monthHint: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  currentButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  currentButtonText: {
    fontSize: 12,
    lineHeight: 16,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  sectionCard: {
    gap: spacing.md,
  },
  sectionHeading: {
    gap: spacing.xxs,
  },
  sectionTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    lineHeight: 20,
  },
  sectionHelper: {
    fontSize: 12,
    lineHeight: 17,
  },
  topList: {
    gap: spacing.sm,
  },
  topRow: {
    gap: spacing.xs,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rankBadge: {
    width: 28,
    height: 28,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  rankText: {
    fontSize: 11,
    letterSpacing: 0.2,
    textTransform: 'none',
  },
  topIcon: {
    width: 30,
    height: 30,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  topCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  topMeta: {
    fontSize: 12,
    lineHeight: 14,
  },
  topMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  topMinutes: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  topShare: {
    fontSize: 12,
    lineHeight: 14,
  },
  compareList: {
    gap: spacing.sm,
  },
  compareRow: {
    gap: spacing.xs,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  compareTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  compareBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: spacing.xxs,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  compareBadgeText: {
    fontSize: 11,
    letterSpacing: 0.2,
    textTransform: 'none',
  },
  compareDetail: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  rewardRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  rewardBox: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  rewardLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  rewardValueRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  rewardValue: {
    fontSize: 24,
    lineHeight: 29,
  },
  rewardUnit: {
    fontSize: 11,
    lineHeight: 16,
    paddingBottom: 3,
  },
  helper: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  medalsEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  medalList: {
    gap: spacing.xs,
  },
  medalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  medalCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  medalMeta: {
    fontSize: 10.5,
    lineHeight: 15,
  },
  medalDate: {
    fontSize: 10.5,
    lineHeight: 15,
  },
});
