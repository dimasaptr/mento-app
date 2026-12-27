import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { AppIcon } from '@/components/AppIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ExerciseIcon } from '@/components/ExerciseIcon';
import { NextWorkout } from '@/components/ProgramSchedule';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { SessionDetailModal } from '@/components/SessionDetailModal';
import { CalorieIcon, StreakIcon } from '@/components/StreakIcon';
import { spacing } from '@/constants/theme';
import { getExerciseById } from '@/data/exercises';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { elapsedActiveSeconds } from '@/lib/activeSession';
import { getStreakVisualState } from '@/lib/attendance';
import { buildHomeSummary, resolveHomeFocus, weeklySuggestion } from '@/lib/dashboard';
import { calcTargetProgress, formatAngka, formatMenitDetik, formatSisaTarget, formatTanggalSingkat } from '@/lib/format';
import { buildHabitSuggestions } from '@/lib/habitProgram';
import { buildSessionDetail } from '@/lib/history';
import { programSchedule, shouldRest } from '@/lib/program';
import { RECOVERY_LABELS } from '@/lib/recovery';
import { dateKey } from '@/lib/streak';
import { useAchievementStore } from '@/store/achievementStore';
import { useActiveSessionStore } from '@/store/activeSessionStore';
import { useProfileStore } from '@/store/profileStore';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';

export default function HomeScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const now = useNow();
  const { width, fontScale } = useWindowDimensions();
  const active = useActiveSessionStore((s) => s.activeSession);
  const sessions = useSessionStore((s) => s.sessions);
  const target = useProfileStore((s) => s.targetMenitMingguan);
  const goal = useProfileStore((s) => s.goal);
  const calorieGoal = useProfileStore((s) => s.targetKaloriHarian);
  const run = useProfileStore((s) => s.programRun);
  const customPrograms = useProfileStore((s) => s.customPrograms);
  const dismissedHabitSignature = useProfileStore((s) => s.dismissedHabitSignature);
  const activateCustomProgram = useProfileStore((s) => s.activateCustomProgram);
  const dismissHabitPrompt = useProfileStore((s) => s.dismissHabitPrompt);
  const saldo = useProgressStore((s) => s.saldo);
  const ledger = useProgressStore((s) => s.ledger);
  const graceUntil = useProgressStore((s) => s.graceUntil);
  const title = useAchievementStore((s) => s.gelarAktif);
  const unlocked = useAchievementStore((s) => s.unlocked);
  const [selected, setSelected] = useState<string>();

  const summary = useMemo(() => buildHomeSummary({ sessions, now, graceUntil }), [sessions, now, graceUntil]);
  const schedule = useMemo(() => programSchedule(run, sessions, now, customPrograms ?? []), [run, sessions, now, customPrograms]);
  const habitSuggestions = useMemo(
    () => (!schedule ? buildHabitSuggestions(sessions, now, target, goal) : undefined),
    [schedule, sessions, now, target, goal],
  );
  const showHabitCard =
    habitSuggestions !== undefined &&
    dismissedHabitSignature !== habitSuggestions.analysis.signature;

  const latest = summary.latestSession;
  const detail = selected && sessions.find((s) => s.id === selected);
  const plan = summary.recovery?.plan;
  const today = Boolean(latest && dateKey(latest.endedAt) === summary.todayKey);
  const weeklyStats = calcTargetProgress(summary.weeklySeconds, target * 60);
  const left = Math.ceil(weeklyStats.remainingSeconds / 60);
  const weeklyRemainingLabel = formatSisaTarget(weeklyStats.remainingSeconds, 'Target mingguan tercapai!');
  const isProgramRestOrRecover = Boolean(schedule?.restDay || shouldRest(schedule, plan));
  const focus = resolveHomeFocus({
    hasActiveSession: active !== null,
    hasSchedule: schedule !== undefined,
    isProgramRestOrRecover,
    hasAnySession: latest !== undefined,
    exercisedToday: today,
    weeklyReached: weeklyStats.reached,
    hasHabitSuggestion: showHabitCard,
  });

  const hour = new Date(now).getHours();
  const greeting = hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
  const primary = { color: tokens.textPrimary };
  const muted = { color: tokens.textSecondary };
  const accent = { color: tokens.accentPrimary };
  const small = width < 370 || fontScale > 1.1;
  const pick = () => router.navigate({ pathname: '/olahraga', params: { mode: 'browse' } });
  const manual = () => router.navigate({ pathname: '/olahraga', params: { mode: 'manual' } });
  const recent = summary.sortedSessions.slice(0, 3);
  const activeExercise = active ? getExerciseById(active.exerciseId) : undefined;
  const latestExercise = latest ? getExerciseById(latest.exerciseId) : undefined;
  const streakVisualState = getStreakVisualState(summary.streak);

  return (
    <Screen testID="screen-home">
      <View style={styles.row}>
        <View style={styles.fill}>
          <AppText variant="label" style={muted}>{formatTanggalSingkat(now)}{title ? ' · ' + title : ''}</AppText>
          <AppText variant="metric" style={primary}>Selamat {greeting}!</AppText>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Buka Profil" onPress={() => router.navigate('/profil')}
          style={[styles.profile, { backgroundColor: tokens.bgSurface, borderColor: tokens.borderSubtle }]}>
          <AppIcon name="person-outline" size={22} color={tokens.textPrimary} />
        </Pressable>
      </View>

      <View style={styles.section} testID="home-weekly-card">
        <View style={styles.wrap}>
          <AppText variant="bodyStrong" style={muted}>Latihan minggu ini</AppText>
          <AppText variant="label" numeric style={muted} testID="home-weekly-percent">
            {weeklyStats.percent}%
          </AppText>
        </View>
        <View style={styles.numbers}>
          <AppText variant="display" numeric style={[accent, { fontSize: small ? 48 : 60 }]} testID="home-weekly-value">
            {formatAngka(weeklyStats.completedMinutes)}
          </AppText>
          <AppText variant="metric" numeric style={[primary, styles.target]}>/ {formatAngka(target)} menit</AppText>
        </View>
        <ProgressBar value={summary.weeklySeconds} max={target * 60} height={9}
          accessibilityLabel={`Target latihan mingguan ${formatAngka(weeklyStats.completedMinutes)} dari ${formatAngka(target)} menit, ${weeklyStats.percent}%`}
          testID="home-weekly-progress" />
        <View style={styles.wrap}>
          <AppText variant="bodyStrong" style={weeklyStats.reached ? accent : primary} testID="home-weekly-note">
            {weeklyRemainingLabel}
          </AppText>
          <AppText style={muted}>{summary.weeklySessions} sesi · {summary.weeklyAttendanceDays} hari</AppText>
        </View>
      </View>

      {focus === 'active_session' && active ? (
        <Card tone="accent" style={styles.section} testID="home-active-card">
          <AppText variant="label" style={accent}>
            {active.status === 'paused' ? 'Sesi dijeda' : 'Sesi sedang berjalan'}
          </AppText>
          <AppText variant="metric" style={primary}>
            {activeExercise?.nama ?? 'Latihan'}{active.subOption ? ` · ${active.subOption}` : ''}
          </AppText>
          <AppText numeric style={muted}>
            Durasi berjalan {formatMenitDetik(elapsedActiveSeconds(active, now))}
          </AppText>
          <Button
            label="Lanjutkan sesi"
            icon="play"
            onPress={() => router.push(`/sesi/${active.exerciseId}`)}
            testID="home-resume-session"
          />
        </Card>
      ) : (focus === 'program_workout' || focus === 'program_rest') && schedule ? (
        <NextWorkout schedule={schedule} compact recover={shouldRest(schedule, plan)} />
      ) : focus === 'new_user' ? (
        <Card style={styles.section} testID="home-empty-card">
          <AppText variant="metric" style={primary}>Latihan pertama</AppText>
          <AppText style={muted}>
            Pilih olahraga untuk mulai sekarang, atau ikuti jadwal latihan tanpa alat di rumah.
          </AppText>
          <Button label="Mulai latihan pertama" icon="play" onPress={pick} testID="home-open-catalog" />
          <Button label="Pilih program" variant="secondary" icon="calendar-outline"
            onPress={() => router.push('/program')} testID="home-program-open" />
        </Card>
      ) : focus === 'habit_suggestion' && habitSuggestions ? (
        <Card tone="accent" style={styles.section} testID="home-habit-card">
          <AppText variant="label" style={accent}>Program dari kebiasaanmu</AppText>
          <AppText variant="metric" style={primary}>{habitSuggestions.habitProgram.judul}</AppText>
          <AppText style={muted}>
            Dibentuk dari {habitSuggestions.analysis.sessionCount} sesi terakhirmu ({habitSuggestions.habitProgram.sesiPerMinggu}×/minggu · {habitSuggestions.habitProgram.durasiSesiMenit} menit).
          </AppText>
          <Button
            label="Lihat & aktifkan program"
            icon="sparkles-outline"
            onPress={() => {
              activateCustomProgram(habitSuggestions.habitProgram);
              router.push(`/program/${habitSuggestions.habitProgram.id}`);
            }}
            testID="home-habit-activate"
          />
          <View style={small ? styles.section : styles.row}>
            <Button
              label="Pilih opsi lain"
              variant="secondary"
              onPress={() => router.push('/program')}
              style={small ? undefined : styles.fill}
              testID="home-program-open"
            />
            <Button
              label="Nanti saja"
              variant="secondary"
              onPress={() => dismissHabitPrompt(habitSuggestions.analysis.signature)}
              style={small ? undefined : styles.fill}
              testID="home-habit-dismiss"
            />
          </View>
        </Card>
      ) : focus === 'weekly_reached' ? (
        <Card style={styles.section} testID="home-weekly-reached-card">
          <AppText variant="label" style={accent}>Target mingguan tercapai</AppText>
          <AppText variant="metric" style={primary}>Kerja bagus minggu ini!</AppText>
          <AppText style={muted}>
            Kamu sudah mengumpulkan {formatAngka(weeklyStats.completedMinutes)} menit dari target {formatAngka(target)} menit. Ambil waktu istirahat atau pilih aktivitas ringan bila ingin tetap bergerak.
          </AppText>
          <Button label="Pilih program" variant="secondary" icon="calendar-outline"
            onPress={() => router.push('/program')} testID="home-program-open" />
        </Card>
      ) : focus === 'exercised_today' && latest ? (
        <Card style={styles.section} testID="home-today-card">
          <AppText variant="label" style={accent}>Sudah berolahraga hari ini</AppText>
          <AppText variant="metric" style={primary}>
            {latestExercise?.nama ?? 'Latihan'}{latest.subOption ? ` · ${latest.subOption}` : ''}
          </AppText>
          <AppText style={muted}>
            {formatMenitDetik(latest.durationSeconds)} · {formatAngka(latest.calories)} kkal
            {plan ? ` · ${RECOVERY_LABELS[plan.status]}` : ''}
          </AppText>
          <Button label="Lihat program latihan" variant="secondary" icon="calendar-outline"
            onPress={() => router.push('/program')} testID="home-program-open" />
        </Card>
      ) : (
        <Card style={styles.section} testID="home-empty-card">
          <AppText variant="metric" style={primary}>Siap berlatih?</AppText>
          <AppText style={muted}>
            Pilih olahraga untuk mulai sekarang, atau ikuti jadwal latihan yang terstruktur.
          </AppText>
          <Button label="Pilih olahraga" icon="play" onPress={pick} testID="home-open-catalog" />
          <Button label="Cari program" variant="secondary" icon="calendar-outline"
            onPress={() => router.push('/program')} testID="home-program-open" />
        </Card>
      )}

      {!active ? (
        <View style={small ? styles.section : styles.row}>
          <Button label="Pilih olahraga" variant="secondary" icon="barbell-outline" onPress={pick}
            style={small ? undefined : styles.fill} testID="home-quick-catalog" />
          <Button label="Catat manual" icon="create-outline" variant="secondary" onPress={manual}
            style={small ? undefined : styles.fill} testID="home-manual" />
        </View>
      ) : null}

      <View style={[styles.stats, { borderColor: tokens.borderSubtle }]}>
        <View style={styles.fill}>
          <View style={styles.statTitleRow}>
            <CalorieIcon size={15} />
            <AppText variant="label" style={muted}>Kalori hari ini</AppText>
          </View>
          <AppText variant="metric" numeric style={primary} testID="home-calories">
            {formatAngka(summary.caloriesToday)}{'\u00a0'}kkal
          </AppText>
          {calorieGoal ? <AppText style={muted}>Target {formatAngka(calorieGoal)}{'\u00a0'}kkal</AppText> : null}
        </View>
        <View style={styles.fill}>
          <Pressable accessibilityRole="button" onPress={() => router.navigate('/absensi')}
            testID="home-streak-chip">
            <View style={styles.statTitleRow}>
              <StreakIcon state={streakVisualState} size={16} testID="home-streak-icon" />
              <AppText variant="label" style={muted}>Streak</AppText>
            </View>
            <AppText variant="metric" numeric style={primary} testID="home-streak-value">
              {summary.streak.current} hari
            </AppText>
          </Pressable>
          <Pressable accessibilityRole="button"
            onPress={() => router.navigate({ pathname: '/absensi', params: { section: 'poin', focusAt: String(Date.now()) } })}
            testID="home-points-chip">
            <AppText style={accent} testID="home-points">{formatAngka(saldo)} poin</AppText>
          </Pressable>
        </View>
      </View>

      {plan && (today || plan.score > 0 || plan.restingGroups.length > 0) && (
        <View style={styles.section} testID="home-recovery-card">
          <AppText variant="label" style={muted}>Pemulihan · Beban 24 jam {plan.score}</AppText>
          <AppText variant="bodyStrong" style={primary} testID="home-recovery-status">{RECOVERY_LABELS[plan.status]}</AppText>
          {plan.saran.map((text) => <AppText key={text} style={muted}>{text}</AppText>)}
          <AppText style={primary}>
            {weeklySuggestion(left, now, isProgramRestOrRecover)}
          </AppText>
        </View>
      )}

      {recent.length > 0 && <View style={styles.section} testID="home-recent-list">
        <View style={styles.row}>
          <AppText variant="bodyStrong" style={[primary, styles.fill]}>Aktivitas terakhir</AppText>
          <Pressable accessibilityRole="button" onPress={() => router.navigate('/riwayat')} style={styles.link}>
            <AppText variant="bodyStrong" style={accent}>Lihat semua</AppText>
          </Pressable>
        </View>
        {recent.map((s) => {
          const exercise = getExerciseById(s.exerciseId);
          return (
            <Pressable key={s.id} onPress={() => setSelected(s.id)} accessibilityRole="button"
              style={[styles.row, styles.link]} testID={`home-recent-${s.id}`}>
              {exercise && <ExerciseIcon id={exercise.id} fallback={exercise.ikon} color={tokens.accentPrimary} size={24} />}
              <View style={styles.fill}>
                <AppText variant="bodyStrong" style={primary}>
                  {exercise?.nama ?? 'Latihan'}{s.subOption ? ` · ${s.subOption}` : ''}
                </AppText>
                <AppText variant="label" style={muted}>{formatTanggalSingkat(s.endedAt)} · {formatAngka(s.calories)} kkal</AppText>
              </View>
              <AppText numeric style={primary}>{formatMenitDetik(s.durationSeconds)}</AppText>
              <AppIcon name="chevron-forward" size={16} color={tokens.textSecondary} />
            </Pressable>
          );
        })}
      </View>}
      <Button label={'Pencapaian · ' + Object.keys(unlocked).length + ' medali'} icon="medal-outline"
        variant="secondary" onPress={() => router.push('/pencapaian')} testID="home-achievement-open" />
      {detail && <SessionDetailModal detail={buildSessionDetail(detail, ledger, now, sessions)}
        onClose={() => setSelected(undefined)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: spacing.xs },
  numbers: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: spacing.sm },
  target: { fontSize: 24 },
  fill: { flex: 1, minWidth: 0 },
  link: { minHeight: 48, justifyContent: 'center' },
  profile: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stats: { flexDirection: 'row', gap: spacing.md, borderTopWidth: 1, paddingTop: spacing.lg },
  statTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
