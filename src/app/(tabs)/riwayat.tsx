import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ListRenderItemInfo,
  type ViewStyle,
} from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { ExerciseIcon } from '@/components/ExerciseIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FilterChip } from '@/components/FilterChip';
import { PageHeader } from '@/components/PageHeader';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { SessionDetailModal } from '@/components/SessionDetailModal';
import { fonts, radius, spacing } from '@/constants/theme';
import { getExerciseById } from '@/data/exercises';
import { useTheme } from '@/hooks/useTheme';
import { formatAngka, formatSisaTarget } from '@/lib/format';
import {
  buildHistory,
  buildSessionDetail,
  buildWeeklyHistoryStats,
  filterHistorySessions,
  type HistoryGroup,
  type HistoryPeriod,
  type HistorySessionEntry,
} from '@/lib/history';
import { useProfileStore } from '@/store/profileStore';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';

const REFRESH_INTERVAL_MS = 30_000;

type HistoryListRow =
  | { kind: 'date'; key: string; group: HistoryGroup }
  | { kind: 'session'; key: string; entry: HistorySessionEntry };

const PERIOD_OPTIONS: readonly [HistoryPeriod, string][] = [
  ['semua', 'Semua periode'],
  ['minggu_ini', 'Minggu ini'],
  ['bulan_ini', 'Bulan ini'],
  ['30_hari', '30 hari'],
];

export default function RiwayatScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now());
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [period, setPeriod] = useState<HistoryPeriod>('semua');
  const [exerciseFilter, setExerciseFilter] = useState<string | undefined>(undefined);
  const [periodOpen, setPeriodOpen] = useState(false);
  const [exerciseOpen, setExerciseOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const timer = setInterval(() => setNow(Date.now()), REFRESH_INTERVAL_MS);
      return () => clearInterval(timer);
    }, []),
  );

  const sessions = useSessionStore((state) => state.sessions);
  const ledger = useProgressStore((state) => state.ledger);
  const weeklyTarget = useProfileStore((state) => state.targetMenitMingguan);

  const usedExercises = useMemo(() => {
    const seen = new Set<string>();
    const list: { id: string; nama: string }[] = [];
    for (const s of sessions) {
      if (seen.has(s.exerciseId)) continue;
      seen.add(s.exerciseId);
      const ex = getExerciseById(s.exerciseId);
      if (ex) list.push({ id: ex.id, nama: ex.nama });
    }
    return list;
  }, [sessions]);

  const filteredSessions = useMemo(
    () => filterHistorySessions(sessions, { period, exerciseId: exerciseFilter }, now),
    [sessions, period, exerciseFilter, now],
  );
  const history = useMemo(
    () => buildHistory(filteredSessions, ledger, now),
    [filteredSessions, ledger, now],
  );
  const weekly = useMemo(
    () => buildWeeklyHistoryStats(sessions, now, weeklyTarget),
    [sessions, now, weeklyTarget],
  );
  const rows = useMemo<HistoryListRow[]>(() => {
    const next: HistoryListRow[] = [];
    for (const group of history.groups) {
      next.push({
        kind: 'date',
        key: `date-${group.key}`,
        group,
      });
      for (const entry of group.entries) {
        next.push({
          kind: 'session',
          key: `session-${group.key}-${entry.session.id}`,
          entry,
        });
      }
    }
    return next;
  }, [history]);

  const selectedSession = useMemo(
    () =>
      selectedId === undefined
        ? undefined
        : sessions.find((session) => session.id === selectedId),
    [sessions, selectedId],
  );
  const selectedDetail = useMemo(
    () =>
      selectedSession === undefined
        ? undefined
        : buildSessionDetail(selectedSession, ledger, now, sessions),
    [selectedSession, ledger, now, sessions],
  );

  const weeklyReached = weekly.reachedTarget;
  const weeklyStatusText = `${weekly.progressPercent}% · ${formatSisaTarget(weekly.remainingSeconds, 'Target mingguan tercapai!')}`;

  function renderRow({ item, index }: ListRenderItemInfo<HistoryListRow>) {
    if (item.kind === 'date') {
      const { group } = item;
      return (
        <View
          style={[
            styles.groupHeader,
            index === 0 ? styles.firstGroupHeader : null,
          ]}
          testID={`riwayat-group-${group.key}`}
        >
          <AppText
            variant="display"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}
            style={[
              styles.groupLabel,
              {
                color: group.isToday
                  ? tokens.accentPrimary
                  : tokens.textPrimary,
              },
            ]}
          >
            {group.label}
          </AppText>
          <AppText
            numeric
            numberOfLines={1}
            style={[styles.groupSummary, { color: tokens.textSecondary }]}
            testID={`riwayat-group-summary-${group.key}`}
          >
            {group.sessionCount} sesi •{' '}
            {formatAngka(Math.round(group.totalMinutes))} mnt
          </AppText>
        </View>
      );
    }

    const { entry } = item;
    const sessionId = entry.session.id;
    const caloriesText = `${formatAngka(entry.calories)} kkal`;
    const pointsText = `+${formatAngka(entry.points)}`;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${entry.exerciseName}, ${entry.timeLabel}, durasi ${entry.durationLabel}, ${caloriesText}, ${pointsText} poin. Buka detail sesi.`}
        onPress={() => setSelectedId(sessionId)}
        testID={`riwayat-session-${sessionId}`}
        style={({ pressed }) => [
          styles.sessionCard,
          {
            backgroundColor: tokens.bgSurface,
            borderColor: pressed ? tokens.accentPrimary : tokens.borderSubtle,
            opacity: pressed ? 0.86 : 1,
          },
        ]}
      >
        <View style={styles.sessionTop}>
          <View
            style={[
              styles.sessionIcon,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <ExerciseIcon
              id={entry.session.exerciseId}
              fallback={entry.exerciseIkon}
              size={20}
              color={tokens.accentPrimary}
            />
          </View>
          <View style={styles.sessionCopy}>
            <AppText
              variant="bodyStrong"
              style={[styles.sessionTitle, { color: tokens.textPrimary }]}
              testID={`riwayat-session-title-${sessionId}`}
            >
              {entry.exerciseName}
            </AppText>
            <AppText
              numeric
              numberOfLines={1}
              style={[styles.sessionMeta, { color: tokens.textSecondary }]}
              testID={`riwayat-session-meta-${sessionId}`}
            >
              {entry.timeLabel} • {entry.modeLabel}
            </AppText>
          </View>
          <AppIcon
            name="chevron-forward"
            size={16}
            color={tokens.textSecondary}
          />
        </View>

        <View
          style={[
            styles.sessionMetrics,
            { borderTopColor: tokens.borderSubtle },
          ]}
        >
          <View style={styles.sessionMetric}>
            <AppText
              variant="label"
              style={[styles.sessionMetricLabel, { color: tokens.textSecondary }]}
            >
              Durasi
            </AppText>
            <AppText
              variant="bodyStrong"
              numeric
              style={[styles.sessionMetricValue, { color: tokens.textPrimary }]}
              testID={`riwayat-session-duration-${sessionId}`}
            >
              {entry.durationLabel}
            </AppText>
          </View>
          <View style={styles.sessionMetric}>
            <AppText
              variant="label"
              style={[styles.sessionMetricLabel, { color: tokens.textSecondary }]}
            >
              Kalori
            </AppText>
            <AppText
              variant="bodyStrong"
              numeric
              style={[styles.sessionMetricValue, { color: tokens.accentSecondary }]}
              testID={`riwayat-session-calories-${sessionId}`}
            >
              {caloriesText}
            </AppText>
          </View>
          <View style={styles.sessionMetric}>
            <AppText
              variant="label"
              style={[styles.sessionMetricLabel, { color: tokens.textSecondary }]}
            >
              Poin
            </AppText>
            <AppText
              variant="bodyStrong"
              numeric
              style={[styles.sessionMetricValue, { color: tokens.accentPrimary }]}
              testID={`riwayat-session-points-${sessionId}`}
            >
              {pointsText}
            </AppText>
          </View>
        </View>
      </Pressable>
    );
  }

  const listHeader = (
    <View style={styles.headerWrap}>
      <PageHeader
        title="Riwayat"
        titleTestID="riwayat-title"
      />

      <Card style={styles.weeklyCard} testID="riwayat-weekly-card">
        <View style={styles.weeklyHeader}>
          <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
            Minggu ini
          </AppText>
          <AppText
            numeric
            style={[styles.weeklyRange, { color: tokens.textSecondary }]}
            testID="riwayat-weekly-range"
          >
            {weekly.rangeLabel}
          </AppText>
        </View>

        <View style={styles.weeklyHero}>
          <View style={styles.weeklyValueRow}>
            <AppText
              variant="display"
              numeric
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.65}
              style={[styles.weeklyValue, { color: tokens.accentPrimary }]}
              testID="riwayat-weekly-value"
            >
              {formatAngka(weekly.totalMinutes)}
            </AppText>
            <AppText style={[styles.weeklyUnit, { color: tokens.textSecondary }]}>
              menit
            </AppText>
          </View>
          <AppText
            numeric
            style={[styles.weeklyTarget, { color: tokens.textSecondary }]}
            testID="riwayat-weekly-target"
          >
            dari target {formatAngka(weekly.targetMinutes)} menit
          </AppText>
        </View>

        <ProgressBar
          value={weekly.totalSeconds}
          max={weekly.targetSeconds}
          color={tokens.accentPrimary}
          height={10}
          accessibilityLabel={`Progres mingguan ${formatAngka(weekly.totalMinutes)} dari ${formatAngka(weekly.targetMinutes)} menit, ${weekly.progressPercent}%`}
          testID="riwayat-weekly-progress"
        />

        <AppText
          variant="bodyStrong"
          numeric
          style={[
            styles.weeklyStatus,
            {
              color: weeklyReached
                ? tokens.accentPrimary
                : tokens.tierGold,
            },
          ]}
          testID="riwayat-weekly-status"
        >
          {weeklyStatusText}
        </AppText>

        <View style={styles.weeklyCounts}>
          <View
            style={[
              styles.weeklyCountBox,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <AppText
              variant="label"
              style={[styles.weeklyCountLabel, { color: tokens.textSecondary }]}
            >
              Jumlah sesi
            </AppText>
            <View style={styles.weeklyCountValueRow}>
              <AppText
                variant="metric"
                numeric
                style={[styles.weeklyCountValue, { color: tokens.textPrimary }]}
                testID="riwayat-weekly-sessions"
              >
                {weekly.sessionCount}
              </AppText>
              <AppText style={[styles.weeklyCountUnit, { color: tokens.textSecondary }]}>
                sesi
              </AppText>
            </View>
          </View>
          <View
            style={[
              styles.weeklyCountBox,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <AppText
              variant="label"
              style={[styles.weeklyCountLabel, { color: tokens.textSecondary }]}
            >
              Hari hadir
            </AppText>
            <View style={styles.weeklyCountValueRow}>
              <AppText
                variant="metric"
                numeric
                style={[styles.weeklyCountValue, { color: tokens.accentSecondary }]}
                testID="riwayat-weekly-days"
              >
                {weekly.attendanceDays}
              </AppText>
              <AppText style={[styles.weeklyCountUnit, { color: tokens.textSecondary }]}>
                hari
              </AppText>
            </View>
          </View>
        </View>

        <Button
          label="Lihat rekap bulanan"
          icon="bar-chart-outline"
          variant="secondary"
          fullWidth
          onPress={() => router.push('/rekap')}
          testID="riwayat-open-rekap"
        />
      </Card>

      {sessions.length > 0 ? (
        <View style={styles.filterControls} testID="riwayat-filters">
          <FilterChip
            label={
              period === 'semua'
                ? 'Periode'
                : PERIOD_OPTIONS.find(([key]) => key === period)?.[1] ?? 'Periode'
            }
            icon={periodOpen ? 'chevron-up-outline' : 'chevron-down-outline'}
            selected={period !== 'semua' || periodOpen}
            style={styles.filterControlChip}
            onPress={() => {
              setPeriodOpen((prev) => !prev);
              setExerciseOpen(false);
            }}
            testID="riwayat-period-dropdown"
          />
          {usedExercises.length > 1 ? (
            <FilterChip
              label={
                exerciseFilter === undefined
                  ? 'Olahraga'
                  : usedExercises.find((ex) => ex.id === exerciseFilter)?.nama ?? 'Olahraga'
              }
              icon={exerciseOpen ? 'chevron-up-outline' : 'chevron-down-outline'}
              selected={exerciseFilter !== undefined || exerciseOpen}
              style={styles.filterControlChip}
              onPress={() => {
                setExerciseOpen((prev) => !prev);
                setPeriodOpen(false);
              }}
              testID="riwayat-exercise-dropdown"
            />
          ) : null}
        </View>
      ) : null}

      {history.totalSessions > 0 ? (
        <View style={styles.listIntro}>
          <AppText
            variant="label"
            style={[styles.listIntroLabel, { color: tokens.accentSecondary }]}
          >
            Daftar Sesi
          </AppText>
          <AppText
            variant="bodyStrong"
            numeric
            style={[styles.listIntroCount, { color: tokens.textSecondary }]}
            testID="riwayat-count"
          >
            {formatAngka(history.totalSessions)} sesi
          </AppText>
        </View>
      ) : null}
    </View>
  );

  return (
    <Screen scroll={false} testID="screen-riwayat">
      <FlatList
        testID="riwayat-list"
        style={styles.list}
        contentContainerStyle={styles.listContent}
        data={rows}
        keyExtractor={(item) => item.key}
        renderItem={renderRow}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={
          sessions.length > 0 ? (
            <EmptyState
              icon="search-outline"
              title="Tidak ada sesi untuk filter ini"
              description="Ubah periode atau pilihan olahraga untuk melihat riwayat lainnya."
              actionLabel="Reset filter"
              onAction={() => {
                setPeriod('semua');
                setExerciseFilter(undefined);
              }}
              actionTestID="riwayat-filter-reset"
              testID="riwayat-filtered-empty"
              style={styles.empty}
            />
          ) : (
            <EmptyState
              icon="time-outline"
              title="Belum ada riwayat"
              description="Selesaikan latihan pertamamu untuk melihat durasi, kalori, poin, dan jadwal pemulihan di sini."
              actionLabel="Mulai dari Home"
              onAction={() => router.navigate('/')}
              actionTestID="riwayat-empty-action"
              testID="riwayat-empty"
              style={styles.empty}
            />
          )
        }
        showsVerticalScrollIndicator={false}
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        updateCellsBatchingPeriod={50}
        windowSize={7}
      />

      <SessionDetailModal
        detail={selectedDetail}
        onClose={() => setSelectedId(undefined)}
      />

      <Modal
        visible={periodOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPeriodOpen(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            Platform.OS === 'web'
              ? ({ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' } as unknown as ViewStyle)
              : undefined,
          ]}
        >
          <Pressable
            accessibilityLabel="Tutup pilihan periode"
            onPress={() => setPeriodOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <Card style={styles.modalCard} testID="riwayat-period-menu">
            <View style={styles.modalHeader}>
              <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
                Pilih periode
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup"
                onPress={() => setPeriodOpen(false)}
                style={styles.modalClose}
              >
                <AppIcon name="close" size={20} color={tokens.textSecondary} />
              </Pressable>
            </View>
            {PERIOD_OPTIONS.map(([key, label]) => {
              const selected = period === key;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setPeriod(key);
                    setPeriodOpen(false);
                  }}
                  testID={`riwayat-period-${key}`}
                  style={({ pressed }) => [
                    styles.modalItem,
                    { borderColor: tokens.borderSubtle, opacity: pressed ? 0.75 : 1 },
                  ]}
                >
                  <AppText
                    variant="bodyStrong"
                    style={[styles.modalItemLabel, { color: selected ? tokens.accentPrimary : tokens.textPrimary }]}
                  >
                    {label}
                  </AppText>
                  {selected ? <AppIcon name="checkmark" size={16} color={tokens.accentPrimary} /> : null}
                </Pressable>
              );
            })}
          </Card>
        </View>
      </Modal>

      <Modal
        visible={exerciseOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExerciseOpen(false)}
      >
        <View
          style={[
            styles.modalOverlay,
            Platform.OS === 'web'
              ? ({ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' } as unknown as ViewStyle)
              : undefined,
          ]}
        >
          <Pressable
            accessibilityLabel="Tutup pilihan olahraga"
            onPress={() => setExerciseOpen(false)}
            style={StyleSheet.absoluteFill}
          />
          <Card style={styles.modalCard} testID="riwayat-exercise-menu">
            <View style={styles.modalHeader}>
              <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
                Pilih olahraga
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Tutup"
                onPress={() => setExerciseOpen(false)}
                style={styles.modalClose}
              >
                <AppIcon name="close" size={20} color={tokens.textSecondary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: exerciseFilter === undefined }}
                onPress={() => {
                  setExerciseFilter(undefined);
                  setExerciseOpen(false);
                }}
                testID="riwayat-exercise-all"
                style={({ pressed }) => [
                  styles.modalItem,
                  { borderColor: tokens.borderSubtle, opacity: pressed ? 0.75 : 1 },
                ]}
              >
                <AppText
                  variant="bodyStrong"
                  style={[styles.modalItemLabel, { color: exerciseFilter === undefined ? tokens.accentPrimary : tokens.textPrimary }]}
                >
                  Semua olahraga
                </AppText>
                {exerciseFilter === undefined ? <AppIcon name="checkmark" size={16} color={tokens.accentPrimary} /> : null}
              </Pressable>
              {usedExercises.map((ex) => {
                const selected = exerciseFilter === ex.id;
                return (
                  <Pressable
                    key={ex.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setExerciseFilter(ex.id);
                      setExerciseOpen(false);
                    }}
                    testID={`riwayat-exercise-${ex.id}`}
                    style={({ pressed }) => [
                      styles.modalItem,
                      { borderColor: tokens.borderSubtle, opacity: pressed ? 0.75 : 1 },
                    ]}
                  >
                    <AppText
                      variant="bodyStrong"
                      style={[styles.modalItemLabel, { color: selected ? tokens.accentPrimary : tokens.textPrimary }]}
                    >
                      {ex.nama}
                    </AppText>
                    {selected ? <AppIcon name="checkmark" size={16} color={tokens.accentPrimary} /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    width: '100%',
  },
  listContent: {
    paddingBottom: spacing.xxl,
  },
  headerWrap: {
    gap: spacing.lg,
  },
  filterControls: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  filterControlChip: {
    flex: 1,
    minWidth: 0,
  },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '75%',
    gap: spacing.xs,
    padding: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
    paddingBottom: spacing.xs,
  },
  modalClose: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalItemLabel: {
    flex: 1,
    fontSize: 14,
  },
  weeklyCard: {
    gap: spacing.md,
  },
  weeklyHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  weeklyRange: {
    fontSize: 12,
    lineHeight: 17,
  },
  weeklyHero: {
    gap: spacing.xxs,
  },
  weeklyValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  weeklyValue: {
    flexShrink: 1,
    fontSize: 58,
    lineHeight: 70,
    letterSpacing: 0.4,
  },
  weeklyUnit: {
    fontSize: 14,
    lineHeight: 22,
    paddingBottom: spacing.sm,
  },
  weeklyTarget: {
    fontSize: 12,
    lineHeight: 17,
  },
  weeklyStatus: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  weeklyCounts: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  weeklyCountBox: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  weeklyCountLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  weeklyCountValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  weeklyCountValue: {
    fontSize: 24,
    lineHeight: 28,
  },
  weeklyCountUnit: {
    fontSize: 11,
    lineHeight: 17,
    paddingBottom: 3,
  },
  listIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  listIntroLabel: {
    fontSize: 11,
  },
  listIntroCount: {
    fontSize: 12,
    lineHeight: 17,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  firstGroupHeader: {
    marginTop: spacing.xs,
  },
  groupLabel: {
    flexShrink: 1,
    fontSize: 22,
    lineHeight: 26,
  },
  groupSummary: {
    flexShrink: 0,
    fontSize: 11,
    lineHeight: 16,
    paddingBottom: 2,
  },
  sessionCard: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
    padding: spacing.md,
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  sessionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sessionIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  sessionCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  sessionTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    lineHeight: 20,
  },
  sessionMeta: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  sessionMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  sessionMetric: {
    flexGrow: 1,
    flexBasis: 'auto',
    minWidth: 0,
    gap: 1,
  },
  sessionMetricLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  sessionMetricValue: {
    fontSize: 13,
    lineHeight: 18,
  },
  empty: {
    paddingTop: spacing.xl,
  },
});
