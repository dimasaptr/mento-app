import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { formatTanggalSingkat } from '@/lib/format';
import { findRepeatedSubstitution, programSchedule } from '@/lib/program';
import { addCalendarDays, dateKey } from '@/lib/streak';
import { useProfileStore } from '@/store/profileStore';

import { AppIcon } from './AppIcon';
import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { ProgressBar } from './ProgressBar';

type Schedule = NonNullable<ReturnType<typeof programSchedule>>;

export function NextWorkout({ schedule, compact = false, recover = false }: {
  schedule: Schedule; compact?: boolean; recover?: boolean;
}) {
  const { tokens } = useTheme();
  const router = useRouter();
  const repeat = useProfileStore((s) => s.repeatProgram);
  const postpone = useProfileStore((s) => s.postponeStep);
  const customPrograms = useProfileStore((s) => s.customPrograms);
  const { next, program, steps, restDay, run } = schedule;
  const repeated = !next ? findRepeatedSubstitution(run, customPrograms ?? []) : undefined;
  const detail = () => router.push(`/program/${program.id}`);
  const link = next && { id: next.exerciseId, step: next.key };
  const rest = restDay || recover;
  const actionLabel = next?.inProgress ? `Lanjutkan ${next.remaining} menit` : 'Mulai latihan';
  const guideLines = next?.guide ?? [];

  return (
    <Card style={styles.section} testID="home-program-card">
      <AppText variant="label" style={{ color: tokens.accentPrimary }} testID="home-program-title">
        {compact ? `Latihan hari ini · ${program.judul}` : `Minggu ke-${run.week}`}
        {next ? ` · Sesi ${next.index + 1}/${steps.length}` : ''}
      </AppText>
      {next && link ? <>
        <View style={styles.title}>
          <AppText variant="metric" style={{ color: tokens.textPrimary }}>
            {rest ? 'Waktunya istirahat' : next.title}
          </AppText>
          <AppText style={{ color: tokens.textSecondary }}>
            {rest ? `Berikutnya · ${next.title} · ` : ''}
            {next.inProgress ? `Sisa ${next.remaining} menit` : `${next.targetMinutes} menit`} · {next.exercise.difficulty}
            {restDay ? ` · ${formatTanggalSingkat(next.date)}` : ''}
          </AppText>
        </View>
        {!rest && guideLines.length > 0 ? (
          <View style={styles.guideBox} testID="program-step-guide">
            {(compact ? guideLines.slice(0, 1) : guideLines).map((line) => (
              <AppText key={line} style={{ color: tokens.textSecondary }}>
                {line}
              </AppText>
            ))}
          </View>
        ) : null}
        {compact && rest ? (
          <Button label="Lihat jadwal" icon="calendar-outline" onPress={detail} testID="home-program-open" />
        ) : <>
          <Button label={rest ? 'Tetap latihan' : actionLabel} icon="play"
            variant={rest ? 'secondary' : 'primary'}
            onPress={() => router.push({ pathname: '/sesi/[exerciseId]',
              params: { exerciseId: next.exerciseId, step: next.key } })}
            testID="program-start" />
          {compact ? (
            <Button variant="secondary" label="Lihat jadwal" icon="calendar-outline"
              onPress={detail} testID="home-program-open" />
          ) : <>
            <Button variant="secondary" label="Catat manual sesi ini" icon="create-outline"
              onPress={() => router.push({ pathname: '/olahraga/[id]', params: { ...link, manual: '1' } })}
              testID="program-manual" />
            <Button label="Tunda satu hari" variant="secondary" icon="time-outline"
              onPress={() => postpone(next.index)} testID="program-postpone" />
          </>}
        </>}
      </> : <>
        <AppText variant="metric" style={{ color: tokens.textPrimary }}>Semua sesi minggu ini selesai!</AppText>
        <AppText style={{ color: tokens.textSecondary }}>
          Kamu menyelesaikan {steps.length} sesi di minggu ke-{run.week}.
        </AppText>
        {compact
          ? <Button label="Lihat ringkasan" onPress={detail} />
          : <>
              {repeated ? (
                <Button
                  label={`Perbarui jadwal dengan ${repeated.toExercise.nama}`}
                  icon="sparkles-outline"
                  onPress={() => repeat(repeated.updatedProgram)}
                  testID="program-evolve-repeat"
                />
              ) : null}
              <Button
                label="Ulangi minggu berikutnya"
                variant={repeated ? 'secondary' : 'primary'}
                onPress={() => repeat()}
                testID="program-repeat"
              />
              <Button label="Ganti program" variant="secondary" onPress={() => router.push('/program')} />
            </>}
      </>}
    </Card>
  );
}

export function ProgramSchedule({ schedule, recover }: { schedule: Schedule; recover: boolean }) {
  const { tokens } = useTheme();
  const router = useRouter();
  const setProgramId = useProfileStore((s) => s.setProgramId);
  const { steps, done, next, run } = schedule;
  const first = run.dates[0]!;
  const last = Math.max(addCalendarDays(first, 6), run.dates[steps.length - 1]!);
  // Show gaps compactly even if the program has been postponed for months.
  const rows = steps.flatMap((step, i) => {
    const items = [{ date: step.date, label: step.title, step }];
    const start = addCalendarDays(step.date, 1);
    const end = i + 1 < steps.length ? addCalendarDays(run.dates[i + 1]!, -1) : last;
    if (dateKey(start) > dateKey(end)) return items;
    const label = dateKey(start) === dateKey(end) ? 'Istirahat' : `Istirahat hingga ${formatTanggalSingkat(end)}`;
    return [...items, { date: start, label, step: undefined }];
  });

  return (
    <View style={styles.section} testID="program-schedule">
      <NextWorkout schedule={schedule} recover={recover} />

      <Card style={styles.section}>
        <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
          {done} dari {steps.length} sesi selesai
        </AppText>
        <ProgressBar value={done} max={steps.length} accessibilityLabel="Sesi selesai" />

        <View style={styles.rows}>
          {rows.map(({ date, label, step }) => {
            const current = step !== undefined && step === next;
            const color = step?.complete
              ? tokens.accentPrimary
              : current
                ? tokens.accentPrimary
                : step
                  ? tokens.textPrimary
                  : tokens.textSecondary;
            return (
              <View key={`${date}-${label}`} style={[styles.row, { borderColor: tokens.borderSubtle }]}>
                <AppIcon
                  name={step?.complete ? 'checkmark-circle' : current ? 'radio-button-on' :
                    step ? 'ellipse-outline' : 'moon-outline'}
                  size={20}
                  color={color}
                />
                <View style={styles.copy}>
                  <AppText variant="label" style={{ color: tokens.textSecondary }}>
                    {formatTanggalSingkat(date)}{current ? ' · Berikutnya' : ''}
                  </AppText>
                  <AppText variant="bodyStrong" style={{ color }}>{label}</AppText>
                  {step ? (
                    <AppText style={{ color: tokens.textSecondary }}>
                      {step.complete
                        ? 'Selesai'
                        : step.inProgress
                          ? `Sisa ${step.remaining} menit`
                          : `${step.targetMinutes} menit`}
                    </AppText>
                  ) : null}
                </View>
                {current && step ? (
                  <Button
                    label={step.inProgress ? 'Lanjut' : 'Mulai'}
                    onPress={() => router.push({
                      pathname: '/sesi/[exerciseId]',
                      params: { exerciseId: step.exerciseId, step: step.key },
                    })}
                    testID="program-row-start"
                  />
                ) : null}
              </View>
            );
          })}
        </View>
      </Card>

      <AppText style={{ color: tokens.textSecondary }}>
        Tanggal ini bersifat fleksibel. Menunda sesi menggeser jadwal berikutnya. Latihan di luar program tetap masuk ke target mingguan.
      </AppText>

      <Card style={styles.manageCard} testID="program-manage-card">
        <AppText variant="label" style={{ color: tokens.textSecondary }}>
          Kelola program
        </AppText>
        <View style={styles.manageActions}>
          <Button label="Ganti program" variant="secondary" onPress={() => router.push('/program')} testID="program-change" />
          <Button
            label="Berhenti mengikuti program"
            variant="secondary"
            textStyle={{ color: tokens.accentDanger }}
            onPress={() => {
              setProgramId(undefined);
              router.replace('/program');
            }}
            testID="program-stop"
          />
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  title: { gap: spacing.xs },
  guideBox: { gap: spacing.xxs },
  rows: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  copy: { flex: 1, minWidth: 0, gap: spacing.xxs },
  manageCard: { gap: spacing.sm, borderRadius: radius.md },
  manageActions: { gap: spacing.sm },
});
