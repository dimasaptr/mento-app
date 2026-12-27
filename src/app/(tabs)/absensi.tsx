import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { AppIcon, type AppIconName } from '@/components/AppIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { StreakIcon } from '@/components/StreakIcon';
import { fonts, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import {
  WEEKDAY_LABELS,
  buildMonthCalendar,
  buildWeekStrip,
  describeStreakGuidance,
  formatMonthTitle,
  getMutationTitle,
  getStreakVisualState,
  isFutureMonth,
  shiftMonth,
  sortLedgerNewestFirst,
  summarizeMonth,
} from '@/lib/attendance';
import {
  formatAngka,
  formatTanggal,
  formatTanggalJam,
  formatTanggalSingkat,
} from '@/lib/format';
import {
  applyRescue,
  computeAttendance,
  computeStreak,
  dateKey,
  rescueAvailableAt,
  rescueCost,
  rescueExtensionDays,
} from '@/lib/streak';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';
import type { PointReason } from '@/types/progress';

const REFRESH_INTERVAL_MS = 30_000;

const MUTATION_ICON: Record<PointReason, AppIconName> = {
  session_minutes: 'barbell-outline',
  daily_first: 'sunny-outline',
  weekly_150: 'calendar-outline',
  achievement: 'medal-outline',
};

interface RescueFeedback {
  tone: 'success' | 'error';
  message: string;
}

function mutationIcon(reason: PointReason): AppIconName {
  return MUTATION_ICON[reason] ?? 'ellipse-outline';
}

export default function AbsensiScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ section?: string; focusAt?: string }>();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const pointsCardYRef = useRef(0);
  const [now, setNow] = useState(() => Date.now());
  const [rescueConfirmOpen, setRescueConfirmOpen] = useState(false);
  const [ledgerExpanded, setLedgerExpanded] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    const initial = new Date();
    return { year: initial.getFullYear(), monthIndex: initial.getMonth() };
  });
  const [rescueFeedback, setRescueFeedback] = useState<
    RescueFeedback | undefined
  >();

  useEffect(() => {
    if (params.section === 'poin' && pointsCardYRef.current > 0) {
      scrollRef.current?.scrollTo({ y: pointsCardYRef.current, animated: true });
    }
  }, [params.section, params.focusAt]);

  useFocusEffect(
    useCallback(() => {
      const current = Date.now();
      const currentDate = new Date(current);
      setNow(current);
      setViewMonth({
        year: currentDate.getFullYear(),
        monthIndex: currentDate.getMonth(),
      });
      setRescueFeedback(undefined);
      const timer = setInterval(() => setNow(Date.now()), REFRESH_INTERVAL_MS);
      return () => clearInterval(timer);
    }, []),
  );

  const sessions = useSessionStore((state) => state.sessions);
  const saldo = useProgressStore((state) => state.saldo);
  const ledger = useProgressStore((state) => state.ledger);
  const graceUntil = useProgressStore((state) => state.graceUntil);
  const recordRescue = useProgressStore((state) => state.recordRescue);

  const attendance = useMemo(() => computeAttendance(sessions), [sessions]);
  const streak = useMemo(
    () => computeStreak(attendance, now, graceUntil),
    [attendance, now, graceUntil],
  );
  const guidance = useMemo(
    () => describeStreakGuidance(streak, now),
    [streak, now],
  );
  const weekStrip = useMemo(
    () => buildWeekStrip(now, attendance),
    [now, attendance],
  );
  const calendarCells = useMemo(
    () =>
      buildMonthCalendar(
        viewMonth.year,
        viewMonth.monthIndex,
        attendance,
        now,
      ),
    [viewMonth, attendance, now],
  );
  const monthSummary = useMemo(
    () => summarizeMonth(sessions, viewMonth.year, viewMonth.monthIndex),
    [sessions, viewMonth],
  );
  const sortedLedger = useMemo(
    () => sortLedgerNewestFirst(ledger),
    [ledger],
  );
  const visibleLedger = ledgerExpanded ? sortedLedger : sortedLedger.slice(0, 5);

  const nextMonth = shiftMonth(viewMonth.year, viewMonth.monthIndex, 1);
  const canGoNext = !isFutureMonth(nextMonth.year, nextMonth.monthIndex, now);
  const viewingCurrentMonth = !canGoNext;

  const streakVisualState = getStreakVisualState(streak);
  const toneColor =
    streakVisualState === 'cold'
      ? tokens.accentSecondary
      : guidance.tone === 'safe'
        ? tokens.accentPrimary
        : guidance.tone === 'warning'
          ? tokens.tierGold
          : guidance.tone === 'danger'
            ? tokens.accentDanger
            : tokens.textSecondary;

  const canAffordRescue = saldo >= rescueCost;
  const lastRescueAt = useProgressStore((state) => state.lastRescueAt);
  const availableAt = rescueAvailableAt(lastRescueAt, graceUntil);
  const rescueEnabled = streak.canRescue && canAffordRescue && now >= availableAt;
  const projectedRescue = applyRescue(now, graceUntil);
  const showRescueAction = streak.canRescue || rescueFeedback !== undefined || now < availableAt;

  let rescueNote =
    'Rescue aktif saat streak kritis (50 poin, maks. 1× per 30 hari).';
  let rescueNoteColor = tokens.textSecondary;

  if (rescueFeedback !== undefined) {
    rescueNote = rescueFeedback.message;
    rescueNoteColor =
      rescueFeedback.tone === 'success'
        ? tokens.accentPrimary
        : tokens.accentDanger;
  } else if (now < availableAt) {
    rescueNote = `Rescue dibatasi 1 kali per 30 hari. Tersedia lagi mulai ${formatTanggal(availableAt)}.`;
  } else if (streak.canRescue && !canAffordRescue) {
    rescueNote = `Poin belum cukup — butuh ${rescueCost} poin, saldo kamu ${formatAngka(saldo)} poin. Selesaikan latihan untuk menambah poin.`;
    rescueNoteColor = tokens.accentDanger;
  } else if (streak.canRescue) {
    rescueNote = `Biaya ${rescueCost} poin · Sisa saldo ${formatAngka(saldo - rescueCost)} poin · Tenggang baru s.d. ${formatTanggal(projectedRescue.graceUntil)}.`;
    rescueNoteColor = tokens.tierGold;
  }

  function handleRescueConfirmed(): void {
    setRescueConfirmOpen(false);
    if (!rescueEnabled) {
      return;
    }
    const result = applyRescue(now, graceUntil);
    const success = recordRescue();
    if (success) {
      setRescueFeedback({
        tone: 'success',
        message: `Rescue berhasil! Tenggang diperpanjang +${result.extensionDays} hari sampai ${formatTanggal(result.graceUntil)}.`,
      });
      return;
    }
    setRescueFeedback({
      tone: 'error',
      message: `Rescue gagal — saldo poin belum cukup (${rescueCost} poin).`,
    });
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

  const weekStartLabel = formatTanggalSingkat(weekStrip[0]?.timestamp ?? now);
  const weekEndLabel = formatTanggalSingkat(weekStrip[6]?.timestamp ?? now);
  const monthTitle = formatMonthTitle(viewMonth.year, viewMonth.monthIndex);

  return (
    <>
    <Screen testID="screen-absensi" scrollRef={scrollRef}>
      <PageHeader
        title="Absensi"
        subtitle={formatTanggal(now)}
      />

      <Card style={styles.card} testID="absensi-streak-card">
        <View style={styles.cardHeader}>
          <AppText variant="bodyStrong" style={{ color: tokens.textPrimary, flexShrink: 1 }}>
            Streak saat ini
          </AppText>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: toneColor,
              },
            ]}
          >
            <AppText
              variant="label"
              style={[styles.statusPillText, { color: toneColor }]}
              testID="absensi-streak-status"
            >
              {guidance.statusLabel}
            </AppText>
          </View>
        </View>

        <View style={styles.heroRow}>
          <View
            style={[
              styles.flameWrap,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: toneColor,
              },
            ]}
          >
            <StreakIcon state={streakVisualState} size={36} testID="absensi-streak-icon" />
          </View>
          <View style={styles.heroCopy}>
            <View style={styles.heroValueRow}>
              <AppText
                variant="display"
                numeric
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[styles.heroValue, streak.current >= 1000 && styles.longStreak, { color: toneColor }]}
                testID="absensi-streak-value"
              >
                {formatAngka(streak.current)}
              </AppText>
              <AppText
                style={[styles.heroUnit, { color: tokens.textSecondary }]}
              >
                hari
              </AppText>
            </View>
            <AppText
              numeric
              style={[styles.helper, { color: tokens.textSecondary }]}
              testID="absensi-streak-longest"
            >
              Rekor {formatAngka(streak.longest)} hari
              {streakVisualState === 'cold' ? ' · Api dingin (latihan hari ini untuk menyalakan lagi)' : ''}
            </AppText>
          </View>
        </View>

        <View
          style={[
            styles.noteBox,
            {
              backgroundColor: tokens.bgPrimary,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <AppIcon
            name={
              streak.canRescue
                ? 'alert-circle-outline'
                : 'shield-checkmark-outline'
            }
            size={18}
            color={toneColor}
          />
          <AppText
            style={[styles.noteText, { color: tokens.textSecondary }]}
            testID="absensi-grace-note"
          >
            {guidance.statusDetail}
          </AppText>
        </View>

        {showRescueAction ? (
          <Button
            label={`Rescue Streak · ${rescueCost} Poin`}
            icon="medkit-outline"
            variant={rescueEnabled ? 'primary' : 'secondary'}
            disabled={!rescueEnabled}
            onPress={() => setRescueConfirmOpen(true)}
            testID="absensi-rescue-button"
            accessibilityLabel={`Rescue streak, biaya ${rescueCost} poin, perpanjang ${rescueExtensionDays} hari`}
          />
        ) : null}
        <AppText
          style={[styles.helper, { color: rescueNoteColor }]}
          testID="absensi-rescue-note"
        >
          {rescueNote}
        </AppText>
      </Card>

      <View
        onLayout={(event) => {
          pointsCardYRef.current = event.nativeEvent.layout.y;
          if (params.section === 'poin') {
            scrollRef.current?.scrollTo({ y: event.nativeEvent.layout.y, animated: true });
          }
        }}
      >
      <Card style={styles.card} testID="absensi-points-card">
        <View style={styles.cardHeader}>
          <View style={styles.copy}>
            <AppText
              variant="label"
              style={[styles.cardLabel, { color: tokens.accentSecondary }]}
            >
              Poin & Mutasi
            </AppText>
            <AppText
              variant="bodyStrong"
              style={{ color: tokens.textPrimary }}
            >
              Saldo poin
            </AppText>
          </View>
          <View
            style={[
              styles.saldoPill,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <AppIcon
              name="trophy-outline"
              size={16}
              color={tokens.accentSecondary}
            />
            <AppText
              variant="metric"
              numeric
              style={[styles.saldoValue, { color: tokens.accentSecondary }]}
              testID="absensi-saldo"
            >
              {formatAngka(saldo)}
            </AppText>
            <AppText
              style={[styles.saldoUnit, { color: tokens.textSecondary }]}
            >
              poin
            </AppText>
          </View>
        </View>

        {sortedLedger.length === 0 ? (
          <View
            style={[
              styles.emptyLedger,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
              },
            ]}
            testID="absensi-ledger-empty"
          >
            <AppIcon
              name="receipt-outline"
              size={20}
              color={tokens.textSecondary}
            />
            <AppText
              style={[styles.helper, { color: tokens.textSecondary }]}
            >
              Belum ada mutasi poin. Selesaikan sesi latihan untuk mendapatkan
              poin durasi, bonus harian, dan bonus mingguan.
            </AppText>
          </View>
        ) : (
          <View style={styles.ledgerList} testID="absensi-ledger">
            {visibleLedger.map((mutation, index) => {
              const positive = mutation.amount >= 0;
              const amountColor = positive
                ? tokens.accentPrimary
                : tokens.accentDanger;
              return (
                <View
                  key={mutation.id}
                  style={[
                    styles.ledgerItem,
                    {
                      backgroundColor: tokens.bgPrimary,
                      borderColor: tokens.borderSubtle,
                    },
                  ]}
                  testID={`absensi-ledger-item-${index}`}
                >
                  <View
                    style={[
                      styles.ledgerIcon,
                      {
                        backgroundColor: tokens.bgSurface,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                  >
                    <AppIcon
                      name={mutationIcon(mutation.reason)}
                      size={16}
                      color={tokens.accentSecondary}
                    />
                  </View>
                  <View style={styles.ledgerCopy}>
                    <AppText
                      variant="bodyStrong"
                      numberOfLines={2}
                      style={{ color: tokens.textPrimary }}
                      testID={`absensi-ledger-title-${index}`}
                    >
                      {getMutationTitle(mutation)}
                    </AppText>
                    <AppText
                      numeric
                      style={[
                        styles.ledgerTime,
                        { color: tokens.textSecondary },
                      ]}
                      testID={`absensi-ledger-time-${index}`}
                    >
                      {formatTanggalJam(mutation.occurredAt)}
                    </AppText>
                  </View>
                  <AppText
                    variant="bodyStrong"
                    numeric
                    style={[styles.ledgerAmount, { color: amountColor }]}
                    testID={`absensi-ledger-amount-${index}`}
                  >
                    {positive ? '+' : '-'}
                    {formatAngka(Math.abs(mutation.amount))} poin
                  </AppText>
                </View>
              );
            })}
            {sortedLedger.length > 5 ? (
              <Button
                label={ledgerExpanded ? 'Tampilkan lebih sedikit' : `Lihat semua mutasi (${formatAngka(sortedLedger.length)})`}
                variant="secondary"
                onPress={() => setLedgerExpanded((prev) => !prev)}
                testID="absensi-ledger-toggle"
              />
            ) : null}
          </View>
        )}

        <Button
          label="Buka koleksi medali"
          icon="medal-outline"
          variant="secondary"
          onPress={() => router.push('/pencapaian')}
          testID="absensi-open-pencapaian"
        />
      </Card>
      </View>

      <Card style={styles.card} testID="absensi-week-card">
        <View style={styles.cardHeader}>
          <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
            Minggu ini
          </AppText>
          <AppText
            numeric
            style={[styles.weekRange, { color: tokens.textSecondary }]}
          >
            {weekStartLabel} – {weekEndLabel}
          </AppText>
        </View>

        <View style={styles.weekRow} testID="absensi-week-strip">
          {weekStrip.map((day, index) => {
            const skippedInGrace =
              !day.attended &&
              day.key < dateKey(now) &&
              !day.isToday &&
              streak.current > 0 &&
              streak.lastAttendanceKey !== undefined &&
              day.key > streak.lastAttendanceKey;
            const stateLabel = day.attended
              ? 'Hadir'
              : skippedInGrace
                ? 'Dingin'
                : day.isToday
                  ? 'Hari ini'
                  : '—';
            return (
              <View
                key={day.key}
                style={styles.weekDay}
                accessible
                accessibilityLabel={`${day.dayLabel} ${day.dateNumber}: ${day.attended ? 'hadir' : skippedInGrace ? 'libur dalam masa tenggang' : day.isToday ? 'hari ini, belum hadir' : 'belum hadir'}`}
                testID={`absensi-week-day-${index}`}
              >
                <AppText
                  variant="label"
                  style={[
                    styles.weekDayLabel,
                    {
                      color: day.isToday
                        ? tokens.accentSecondary
                        : tokens.textSecondary,
                    },
                  ]}
                >
                  {day.dayLabel}
                </AppText>
                <View
                  style={[
                    styles.weekCircle,
                    {
                      backgroundColor: day.attended
                        ? tokens.accentPrimary
                        : tokens.bgPrimary,
                      borderColor: day.attended
                        ? tokens.accentPrimary
                        : skippedInGrace
                          ? tokens.accentSecondary
                          : day.isToday
                            ? tokens.accentSecondary
                            : tokens.borderSubtle,
                    },
                  ]}
                >
                  {skippedInGrace ? (
                    <AppIcon name="snow-outline" size={16} color={tokens.accentSecondary} />
                  ) : (
                    <AppText
                      numeric
                      style={[
                        styles.weekDate,
                        {
                          color: day.attended
                            ? tokens.bgPrimary
                            : day.isToday
                              ? tokens.accentSecondary
                              : tokens.textPrimary,
                        },
                      ]}
                    >
                      {day.dateNumber}
                    </AppText>
                  )}
                </View>
                <AppText
                  style={[
                    styles.weekState,
                    {
                      color: day.attended
                        ? tokens.accentPrimary
                        : skippedInGrace || day.isToday
                          ? tokens.accentSecondary
                          : tokens.textSecondary,
                    },
                  ]}
                  testID={`absensi-week-day-state-${index}`}
                >
                  {stateLabel}
                </AppText>
              </View>
            );
          })}
        </View>
      </Card>

      <Card style={styles.card} testID="absensi-calendar-card">
        <View style={styles.cardHeader}>
          <View style={styles.copy}>
            <AppText
              variant="label"
              style={[styles.cardLabel, { color: tokens.accentSecondary }]}
            >
              Kalender
            </AppText>
            <AppText
              variant="bodyStrong"
              style={{ color: tokens.textPrimary }}
            >
              Jejak latihan bulanan
            </AppText>
          </View>
        </View>

        <View style={styles.calendarHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bulan sebelumnya"
            onPress={goToPreviousMonth}
            testID="absensi-cal-prev"
            style={({ pressed }) => [
              styles.calendarNav,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <AppIcon
              name="chevron-back"
              size={18}
              color={tokens.textPrimary}
            />
          </Pressable>
          <View style={styles.calendarTitleWrap}>
            <AppText
              variant="bodyStrong"
              style={[styles.calendarTitle, { color: tokens.textPrimary }]}
              testID="absensi-cal-title"
            >
              {monthTitle}
            </AppText>
            <AppText style={[styles.calendarHint, { color: tokens.textSecondary }]}>
              {viewingCurrentMonth
                ? 'Bulan berjalan'
                : 'Riwayat bulan terpilih'}
            </AppText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Bulan berikutnya"
            accessibilityState={{ disabled: !canGoNext }}
            disabled={!canGoNext}
            onPress={goToNextMonth}
            testID="absensi-cal-next"
            style={({ pressed }) => [
              styles.calendarNav,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.borderSubtle,
                opacity: !canGoNext ? 0.35 : pressed ? 0.75 : 1,
              },
            ]}
          >
            <AppIcon
              name="chevron-forward"
              size={18}
              color={tokens.textPrimary}
            />
          </Pressable>
        </View>

        <View style={styles.calendarGrid}>
          {WEEKDAY_LABELS.map((label) => (
            <View key={label} style={styles.calendarCell}>
              <AppText
                variant="label"
                style={[
                  styles.calendarWeekday,
                  { color: tokens.textSecondary },
                ]}
              >
                {label}
              </AppText>
            </View>
          ))}
          {calendarCells.map((cell, index) => {
            if (cell.key === null || cell.day === null) {
              return (
                <View
                  key={`empty-${index}`}
                  style={styles.calendarCell}
                  accessible={false}
                />
              );
            }
            const statusText = cell.attended
              ? 'hadir'
              : cell.isFuture
                ? 'akan datang'
                : 'tidak ada sesi';
            return (
              <View key={cell.key} style={styles.calendarCell}>
                <View
                  accessible
                  accessibilityLabel={`${cell.day} ${monthTitle}: ${statusText}${cell.isToday ? ', hari ini' : ''}`}
                  testID={`absensi-cal-cell-${cell.key}`}
                  style={[
                    styles.calendarDay,
                    {
                      backgroundColor: cell.attended
                        ? tokens.accentPrimary
                        : 'transparent',
                      borderColor: cell.isToday
                        ? tokens.accentSecondary
                        : 'transparent',
                      opacity: cell.isFuture ? 0.35 : 1,
                    },
                  ]}
                >
                  <AppText
                    numeric
                    style={[
                      styles.calendarDayText,
                      {
                        color: cell.attended
                          ? tokens.bgPrimary
                          : cell.isToday
                            ? tokens.accentSecondary
                            : tokens.textPrimary,
                      },
                    ]}
                  >
                    {cell.day}
                  </AppText>
                </View>
              </View>
            );
          })}
        </View>

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendSwatch,
                { backgroundColor: tokens.accentPrimary },
              ]}
            />
            <AppText style={[styles.legendText, { color: tokens.textSecondary }]}>
              Hari hadir
            </AppText>
          </View>
          <View style={styles.legendItem}>
            <View
              style={[
                styles.legendSwatch,
                styles.legendSwatchOutline,
                { borderColor: tokens.accentSecondary },
              ]}
            />
            <AppText style={[styles.legendText, { color: tokens.textSecondary }]}>
              Hari ini
            </AppText>
          </View>
        </View>

        <View
          style={[
            styles.summaryBox,
            {
              backgroundColor: tokens.bgPrimary,
              borderColor: tokens.borderSubtle,
            },
          ]}
          testID="absensi-month-summary"
        >
          <View style={styles.summaryHeaderRow}>
            <AppText
              variant="label"
              style={[styles.summaryHeading, { color: tokens.accentPrimary }]}
            >
              Ringkasan bulan
            </AppText>
            <AppText
              variant="bodyStrong"
              style={[styles.summaryMonth, { color: tokens.textSecondary }]}
              testID="absensi-month-label"
            >
              {monthTitle}
            </AppText>
          </View>
          <View style={styles.summaryRow}>
            <View
              style={[
                styles.summaryItem,
                { backgroundColor: tokens.bgSurface },
              ]}
            >
              <AppText
                variant="label"
                style={[
                  styles.summaryLabel,
                  { color: tokens.textSecondary },
                ]}
              >
                Hari hadir
              </AppText>
              <AppText
                variant="metric"
                numeric
                style={[styles.summaryValue, { color: tokens.accentPrimary }]}
                testID="absensi-month-days"
              >
                {monthSummary.attendanceDays}
              </AppText>
            </View>
            <View
              style={[
                styles.summaryItem,
                { backgroundColor: tokens.bgSurface },
              ]}
            >
              <AppText
                variant="label"
                style={[
                  styles.summaryLabel,
                  { color: tokens.textSecondary },
                ]}
              >
                Sesi
              </AppText>
              <AppText
                variant="metric"
                numeric
                style={[styles.summaryValue, { color: tokens.accentSecondary }]}
                testID="absensi-month-sessions"
              >
                {monthSummary.sessionCount}
              </AppText>
            </View>
            <View
              style={[
                styles.summaryItem,
                { backgroundColor: tokens.bgSurface },
              ]}
            >
              <AppText
                variant="label"
                style={[
                  styles.summaryLabel,
                  { color: tokens.textSecondary },
                ]}
              >
                Longest streak
              </AppText>
              <AppText
                variant="metric"
                numeric
                style={[styles.summaryValue, { color: tokens.tierGold }]}
                testID="absensi-month-longest"
              >
                {monthSummary.longestStreak}
              </AppText>
            </View>
          </View>
          <AppText
            numeric
            style={[styles.summaryFootnote, { color: tokens.textSecondary }]}
            testID="absensi-month-minutes"
          >
            Total {formatAngka(monthSummary.totalMinutes)} menit latihan pada{' '}
            {monthTitle}.
          </AppText>
        </View>

        <Button
          label="Lihat Rekap Bulanan"
          icon="bar-chart-outline"
          variant="secondary"
          onPress={() => router.push('/rekap')}
          testID="absensi-open-rekap"
        />
      </Card>
    </Screen>

    <Modal
      visible={rescueConfirmOpen}
      transparent
      animationType="fade"
      onRequestClose={() => setRescueConfirmOpen(false)}
    >
      <View style={styles.confirmOverlay}>
        <Card style={styles.confirmCard} testID="absensi-rescue-confirm-modal">
          <AppText variant="label" style={{ color: tokens.tierGold }}>
            Konfirmasi Rescue
          </AppText>
          <AppText variant="metric" style={{ color: tokens.textPrimary }}>
            Gunakan {rescueCost} poin?
          </AppText>
          <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
            Biaya: {rescueCost} poin{'\n'}
            Sisa saldo sesudah transaksi: {formatAngka(Math.max(0, saldo - rescueCost))} poin{'\n'}
            Tenggang baru s.d.: {formatTanggal(projectedRescue.graceUntil)}
          </AppText>
          <Button
            label="Konfirmasi Rescue"
            icon="medkit-outline"
            onPress={handleRescueConfirmed}
            testID="absensi-rescue-confirm"
          />
          <Button
            label="Batal"
            variant="secondary"
            onPress={() => setRescueConfirmOpen(false)}
            testID="absensi-rescue-cancel"
          />
        </Card>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  confirmOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  confirmCard: {
    width: '100%',
    maxWidth: 400,
    gap: spacing.md,
  },
  card: {
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  cardLabel: {
    fontSize: 11,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  statusPill: {
    flexShrink: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  statusPillText: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  flameWrap: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  heroValueRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  heroValue: {
    fontSize: 68,
    lineHeight: 80,
    letterSpacing: 0.5,
  },
  longStreak: { fontSize: 42, lineHeight: 52 },
  heroUnit: {
    fontSize: 14,
    lineHeight: 22,
    paddingBottom: spacing.sm,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  noteText: {
    flex: 1,
    minWidth: 0,
    fontSize: 12,
    lineHeight: 18,
  },
  saldoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  saldoValue: {
    fontSize: 22,
    lineHeight: 26,
  },
  saldoUnit: {
    fontSize: 11,
    lineHeight: 15,
  },
  emptyLedger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  ledgerList: {
    gap: spacing.sm,
  },
  ledgerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  ledgerIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  ledgerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  ledgerTime: {
    fontSize: 10.5,
    lineHeight: 14,
  },
  ledgerAmount: {
    fontSize: 12,
    lineHeight: 17,
    textAlign: 'right',
    flexShrink: 0,
  },
  weekRange: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'right',
    flexShrink: 1,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
  },
  weekDay: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: spacing.xs,
  },
  weekDayLabel: {
    fontSize: 11,
    letterSpacing: 0.3,
    lineHeight: 15,
  },
  weekCircle: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  weekDate: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    lineHeight: 16,
  },
  weekState: {
    fontSize: 11,
    lineHeight: 15,
    textAlign: 'center',
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  calendarNav: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  calendarTitleWrap: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 1,
  },
  calendarTitle: {
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
  },
  calendarHint: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarCell: {
    width: '14.2857%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  calendarWeekday: {
    fontSize: 11,
    lineHeight: 12,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  calendarDay: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  calendarDayText: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 11,
    lineHeight: 15,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendSwatchOutline: {
    borderWidth: 1.5,
    backgroundColor: 'transparent',
  },
  legendText: {
    fontSize: 10.5,
    lineHeight: 14,
  },
  summaryBox: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  summaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  summaryHeading: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  summaryMonth: {
    fontSize: 11,
    lineHeight: 15,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  summaryItem: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  summaryLabel: {
    fontSize: 11,
    letterSpacing: 0.3,
    lineHeight: 11,
    minHeight: 22,
  },
  summaryValue: {
    fontSize: 24,
    lineHeight: 28,
  },
  summaryFootnote: {
    fontSize: 10.5,
    lineHeight: 15,
  },
});
