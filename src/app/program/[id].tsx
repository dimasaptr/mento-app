import { useNow } from '@/hooks/useNow';
import { ProgramSchedule } from '@/components/ProgramSchedule';
import { buildRecoveryPlan } from '@/lib/recovery';
import { useSessionStore } from '@/store/sessionStore';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { AppIcon } from '@/components/AppIcon';
import { ExerciseIcon } from '@/components/ExerciseIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { radius, spacing } from '@/constants/theme';
import { getCategoryMeta } from '@/data/exercises';
import { useTheme } from '@/hooks/useTheme';
import {
  MET_INTENSITY_LABEL,
  classifyMetIntensity,
  getCategoryAccentKey,
} from '@/lib/catalog';
import { formatAngka } from '@/lib/format';
import { buildProgramSummary, findProgramById, isProgramForGoal, programSchedule, shouldRest } from '@/lib/program';
import { useProfileStore } from '@/store/profileStore';
import type { WeightGoal } from '@/types/weightGoal';

const GOAL_LABEL: Record<WeightGoal, string> = {
  lose: 'Turunkan berat',
  gain: 'Naikkan berat',
  maintain: 'Jaga berat',
};

function formatBerat(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return '0';
  }
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace('.', ',');
}

function formatMet(met: number): string {
  return Number.isFinite(met) ? String(met).replace('.', ',') : '0';
}

interface MetaPillProps {
  label: string;
  value: string;
  testID?: string;
}

function MetaPill({ label, value, testID }: MetaPillProps) {
  const { tokens } = useTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.metaPill,
        {
          backgroundColor: tokens.bgPrimary,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <AppText
        variant="label"
        style={[styles.metaPillLabel, { color: tokens.textSecondary }]}
      >
        {label}
      </AppText>
      <AppText
        variant="bodyStrong"
        numeric
        style={[styles.metaPillValue, { color: tokens.textPrimary }]}
      >
        {value}
      </AppText>
    </View>
  );
}

export default function ProgramDetailScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const programId = typeof params.id === 'string' ? params.id : '';

  const profile = useProfileStore(
    useShallow((state) => ({
      beratKg: state.beratKg,
      weeklyTarget: state.targetMenitMingguan,
      goal: state.goal,
      programId: state.programId,
      customPrograms: state.customPrograms,
    })),
  );
  const program = findProgramById(programId, profile.customPrograms ?? []);
  const run = useProfileStore((state) => state.programRun);
  const sessions = useSessionStore((state) => state.sessions);
  const now = useNow();
  const schedule = programSchedule(run, sessions, now, profile.customPrograms ?? []);
  const setProgramId = useProfileStore((state) => state.setProgramId);

  function goBack(): void {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/program');
    }
  }

  if (program === undefined) {
    return (
      <Screen testID="screen-program-detail">
        <PageHeader
          title="Program"
          subtitle="Program ini tidak ditemukan."
          onBack={goBack}
        />
        <EmptyState
          icon="clipboard-outline"
          title="Program tidak ditemukan"
          description="Kembali ke daftar program untuk memilih varian yang tersedia."
          actionLabel="Kembali ke Program"
          actionTestID="program-detail-back"
          onAction={goBack}
          testID="program-detail-empty"
        />
      </Screen>
    );
  }

  const summary = buildProgramSummary(program, profile.beratKg);
  const isActive = profile.programId === program.id;
  const compatible = !profile.goal || !program.goal || isProgramForGoal(program, profile.goal);

  return (
    <Screen testID="screen-program-detail">
      <PageHeader
        title={isActive ? 'Program Saya' : program.judul}
        subtitle={isActive ? program.judul : program.deskripsi}
        onBack={goBack}
      />

      {isActive && schedule && (
        <ProgramSchedule schedule={schedule} recover={shouldRest(schedule, buildRecoveryPlan(sessions, now))} />
      )}
      <Card style={styles.card} testID="program-detail-summary">
        <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
          {program.difficulty} · {program.location}
        </AppText>
        <AppText style={{ color: tokens.textSecondary }}>{program.equipment}</AppText>
        <View style={styles.summaryHeader}>
          <View style={styles.copy}>
            <AppText
              variant="label"
              style={[styles.cardLabel, { color: tokens.accentPrimary }]}
            >
              {program.goal ? `Program ${GOAL_LABEL[program.goal]}` : 'Program adaptif'}
            </AppText>
            <AppText
              variant="bodyStrong"
              style={{ color: tokens.textPrimary }}
            >
              {summary.exercises.length} pilihan olahraga
            </AppText>
          </View>
          {isActive && compatible ? (
            <View
              testID="program-detail-active"
              style={[
                styles.activeBadge,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tokens.accentPrimary,
                },
              ]}
            >
              <AppIcon
                name="checkmark-circle"
                size={13}
                color={tokens.accentPrimary}
              />
              <AppText
                variant="label"
                style={[styles.activeBadgeText, { color: tokens.accentPrimary }]}
              >
                Aktif
              </AppText>
            </View>
          ) : null}
        </View>

        <View style={styles.metaRow}>
          <MetaPill
            label="Intensitas"
            value={program.intensitas}
            testID="program-detail-intensitas"
          />
          <MetaPill
            label="Sesi/minggu"
            value={`${program.sesiPerMinggu}×`}
            testID="program-detail-sesi"
          />
          <MetaPill
            label="Durasi sesi"
            value={`${program.durasiSesiMenit} mnt`}
            testID="program-detail-durasi"
          />
        </View>

        <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
          Total program ± {formatAngka(summary.weeklyMinutes)} menit/minggu.{' '}
          {summary.weeklyMinutes < profile.weeklyTarget
            ? `Tambahkan ${formatAngka(profile.weeklyTarget - summary.weeklyMinutes)} menit aktivitas lain untuk mencapai targetmu.`
            : 'Durasi program ini cukup untuk target mingguanmu.'}
        </AppText>
      </Card>

      {isActive ? null : compatible ? (
        <Card style={styles.card} testID="program-detail-action">
          <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
            Jadwal dimulai dari sesi pertama. Riwayat, poin, medali, dan target mingguan tetap tersimpan.
          </AppText>
          <Button label="Pilih program" icon="checkmark-circle-outline" fullWidth
            onPress={() => setProgramId(program.id)} testID="program-detail-activate" />
        </Card>
      ) : (
        <Card tone="danger" style={styles.card} testID="program-detail-incompatible">
          <AppText
            variant="bodyStrong"
            style={{ color: tokens.accentDanger }}
          >
            {profile.goal === undefined
              ? 'Tujuan belum dipilih'
              : 'Tujuan latihan berbeda'}
          </AppText>
          <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
            {profile.goal === undefined
              ? 'Program ini tidak sesuai dengan pengaturan profil saat ini.'
              : program.goal
                ? `Pilih “${GOAL_LABEL[program.goal]}” di Profil untuk menggunakan program ini.`
                : 'Program ini tidak sesuai dengan tujuanmu.'}
          </AppText>
          <Button
            label="Buka Profil"
            icon="person-outline"
            variant="secondary"
            fullWidth
            onPress={() => router.push('/profil')}
            testID="program-detail-open-profil"
          />
        </Card>
      )}

      <View style={styles.section} testID="program-detail-exercises">
        <View style={styles.sectionHeader}>
          <AppText
            variant="label"
            style={[styles.sectionLabel, { color: tokens.textSecondary }]}
          >
            Saran Olahraga
          </AppText>
          <AppText
            variant="bodyStrong"
            style={{ color: tokens.textPrimary }}
          >
            Estimasi untuk berat {formatBerat(profile.beratKg)} kg
          </AppText>
        </View>

        <View style={styles.exerciseList}>
          {summary.exercises.map((estimate, index) => {
            const { exercise } = estimate;
            const category = getCategoryMeta(exercise.kategori);
            const accent = tokens[getCategoryAccentKey(exercise.kategori)];
            const intensity = classifyMetIntensity(exercise.met);

            return (
              <Pressable
                key={exercise.id}
                accessibilityRole="button"
                accessibilityLabel={`${exercise.nama}, estimasi ${estimate.caloriesPerMinute} kkal per menit`}
                onPress={() => router.push(`/olahraga/${exercise.id}`)}
                testID={`program-detail-exercise-${exercise.id}`}
                style={({ pressed }) => [
                  styles.exerciseRow,
                  {
                    backgroundColor: tokens.bgSurface,
                    borderColor: tokens.borderSubtle,
                    opacity: pressed ? 0.82 : 1,
                  },
                ]}
              >
                <AppText
                  variant="metric"
                  numeric
                  style={[styles.rowBib, { color: tokens.textSecondary }]}
                >
                  {String(index + 1).padStart(2, '0')}
                </AppText>
                <View
                  style={[
                    styles.rowIcon,
                    {
                      backgroundColor: tokens.bgPrimary,
                      borderColor: tokens.borderSubtle,
                    },
                  ]}
                >
                  <ExerciseIcon
                    id={exercise.id}
                    fallback={exercise.ikon}
                    size={18}
                    color={accent}
                  />
                </View>
                <View style={styles.rowCopy}>
                  <AppText
                    variant="bodyStrong"
                    style={{ color: tokens.textPrimary }}
                  >
                    {exercise.nama}
                  </AppText>
                  <AppText
                    style={[styles.helper, { color: tokens.textSecondary }]}
                  >
                    {category?.label ?? exercise.kategori} · MET{' '}
                    {formatMet(exercise.met)} ·{' '}
                    {MET_INTENSITY_LABEL[intensity]}
                  </AppText>
                  <AppText
                    numeric
                    testID={`program-detail-kcal-${exercise.id}`}
                    style={[styles.helper, { color: tokens.textSecondary }]}
                  >
                    {formatAngka(estimate.caloriesPerMinute)} kkal/mnt ·{' '}
                    {formatAngka(estimate.caloriesPerSession)} kkal/sesi{' '}
                    {program.durasiSesiMenit} mnt
                  </AppText>
                </View>
                <AppIcon
                  name="chevron-forward"
                  size={16}
                  color={tokens.textSecondary}
                />
              </Pressable>
            );
          })}
        </View>
      </View>

      <Card style={styles.card} testID="program-detail-notes">
        <AppText
          variant="label"
          style={[styles.cardLabel, { color: tokens.accentSecondary }]}
        >
          Catatan Program
        </AppText>
        <AppText style={[styles.body, { color: tokens.textSecondary }]}>
          {program.catatan}
        </AppText>
        <View
          style={[styles.divider, { backgroundColor: tokens.borderSubtle }]}
        />
        <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
          Estimasi kalori memakai berat badanmu saat ini (
          {formatBerat(profile.beratKg)} kg) dan nilai MET dari katalog.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  cardLabel: {
    fontSize: 11,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
    flexShrink: 0,
  },
  activeBadgeText: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metaPill: {
    flexGrow: 1,
    maxWidth: '100%',
    gap: 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  metaPillLabel: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.2,
  },
  metaPillValue: {
    fontSize: 13,
    lineHeight: 17,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    gap: spacing.xxs,
  },
  sectionLabel: {
    fontSize: 11,
  },
  exerciseList: {
    gap: spacing.sm,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  rowBib: {
    fontSize: 18,
    lineHeight: 22,
    flexShrink: 0,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  divider: {
    height: 1,
    width: '100%',
  },
});
