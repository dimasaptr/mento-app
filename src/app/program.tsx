import { useMemo, useState } from 'react';
import { FilterChip } from '@/components/FilterChip';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { AppIcon } from '@/components/AppIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { radius, spacing } from '@/constants/theme';
import { getProgramOptions } from '@/data/programs';
import { useNow } from '@/hooks/useNow';
import { useTheme } from '@/hooks/useTheme';
import { buildHabitSuggestions } from '@/lib/habitProgram';
import { findProgramById, getProgramExercises } from '@/lib/program';
import { useProfileStore } from '@/store/profileStore';
import { useSessionStore } from '@/store/sessionStore';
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

interface MetaPillProps {
  label: string;
  value: string;
}

function MetaPill({ label, value }: MetaPillProps) {
  const { tokens } = useTheme();

  return (
    <View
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

export default function ProgramScreen() {
  const { tokens } = useTheme();
  const router = useRouter();

  const profile = useProfileStore(
    useShallow((state) => ({
      goal: state.goal,
      programId: state.programId,
      targetBeratKg: state.targetBeratKg,
      targetMenitMingguan: state.targetMenitMingguan,
      customPrograms: state.customPrograms,
    })),
  );
  const setProgramId = useProfileStore((state) => state.setProgramId);
  const activateCustomProgram = useProfileStore((state) => state.activateCustomProgram);
  const sessions = useSessionStore((state) => state.sessions);
  const now = useNow();

  const habitSuggestions = useMemo(
    () => buildHabitSuggestions(sessions, now, profile.targetMenitMingguan, profile.goal),
    [sessions, now, profile.targetMenitMingguan, profile.goal],
  );

  function goBack(): void {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }

  const [browseGoal, setBrowseGoal] = useState<WeightGoal>('maintain');
  const goal = profile.goal ?? browseGoal;
  const options = getProgramOptions(goal);
  const activeProgram = findProgramById(
    profile.programId,
    profile.customPrograms ?? [],
  );

  return (
    <Screen testID="screen-program">
      <PageHeader
        title="Pilih program"
        subtitle={profile.goal
          ? 'Riwayat dan poin tetap tersimpan saat kamu berganti program.'
          : 'Pilih program sesuai kebutuhanmu tanpa harus mengatur target berat badan.'}
        onBack={goBack}
      />

      {!profile.goal && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {(['maintain', 'gain', 'lose'] as const).map((item) =>
            <FilterChip key={item} label={GOAL_LABEL[item]} selected={item === goal}
              onPress={() => setBrowseGoal(item)} />)}
        </View>
      )}
      {profile.goal && <Card style={styles.card} testID="program-goal-card">
        <View style={styles.goalRow}>
          <View style={styles.copy}>
            <AppText
              variant="label"
              style={[styles.cardLabel, { color: tokens.accentPrimary }]}
            >
              Tujuan latihan
            </AppText>
            <AppText
              variant="bodyStrong"
              style={{ color: tokens.textPrimary }}
              testID="program-goal-label"
            >
              {GOAL_LABEL[goal]}
            </AppText>
            {profile.targetBeratKg !== undefined ? (
              <AppText
                style={[styles.helper, { color: tokens.textSecondary }]}
              >
                Target berat {formatBerat(profile.targetBeratKg)} kg
              </AppText>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ubah tujuan di Profil"
            onPress={() => router.push('/profil')}
            testID="program-edit-goal"
            style={({ pressed }) => [
              styles.linkButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <AppText
              variant="bodyStrong"
              style={[styles.linkText, { color: tokens.accentPrimary }]}
            >
              Ubah di Profil
            </AppText>
            <AppIcon
              name="chevron-forward"
              size={14}
              color={tokens.accentPrimary}
            />
          </Pressable>
        </View>
        <AppText
          style={[styles.helper, { color: tokens.textSecondary }]}
          testID="program-active-summary"
        >
          Program aktif ·{' '}
          {activeProgram !== undefined
            ? activeProgram.judul
            : 'belum dipilih.'}
        </AppText>
      </Card>}

      {habitSuggestions ? (
        <View style={styles.habitSection} testID="program-habit-section">
          <AppText variant="label" style={[styles.cardLabel, { color: tokens.accentPrimary }]}>
            Dibentuk dari kebiasaanmu ({habitSuggestions.analysis.sessionCount} sesi terakhir)
          </AppText>
          {[habitSuggestions.habitProgram, habitSuggestions.idealProgram].map((prog) => {
            const isActive = activeProgram?.id === prog.id;
            return (
              <Card
                key={prog.id}
                tone={isActive ? 'accent' : 'default'}
                style={styles.card}
                testID={`program-card-${prog.id}`}
              >
                <View style={styles.copy}>
                  <AppText variant="label" style={{ color: prog.source === 'ideal' ? tokens.accentSecondary : tokens.accentPrimary }}>
                    {prog.source === 'ideal' ? 'Saran Program Ideal' : 'Program dari Kebiasaanmu'}
                  </AppText>
                  <AppText variant="bodyStrong" style={[styles.programTitle, { color: tokens.textPrimary }]}>
                    {prog.judul}
                  </AppText>
                  <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
                    {prog.difficulty} · {prog.location} · {prog.equipment}{'\n'}{prog.deskripsi}
                  </AppText>
                </View>
                <View style={styles.metaRow}>
                  <MetaPill label="Sesi/minggu" value={`${prog.sesiPerMinggu}×`} />
                  <MetaPill label="Durasi sesi" value={`${prog.durasiSesiMenit} mnt`} />
                </View>
                <View style={styles.programActions}>
                  <Button
                    label={isActive ? 'Program aktif' : 'Pilih program'}
                    icon={isActive ? 'checkmark-circle' : 'checkmark-circle-outline'}
                    variant={isActive ? 'secondary' : 'primary'}
                    disabled={isActive}
                    fullWidth
                    onPress={() => {
                      activateCustomProgram(prog);
                      router.replace(`/program/${prog.id}`);
                    }}
                    testID={`program-select-${prog.id}`}
                  />
                </View>
              </Card>
            );
          })}
        </View>
      ) : null}

      {activeProgram && (
        <Button label="Berhenti mengikuti program" variant="secondary"
          onPress={() => setProgramId(undefined)} testID="program-stop" />
      )}
      {options.map((program, index) => {
        const isActive = activeProgram?.id === program.id;
        const exerciseNames = getProgramExercises(program)
          .map((exercise) => exercise.nama)
          .join(', ');

        return (
          <Card
            key={program.id}
            tone={isActive ? 'accent' : 'default'}
            style={styles.card}
            testID={`program-card-${program.id}`}
          >
            <View style={styles.programHeader}>
              <AppText
                variant="metric"
                numeric
                style={[
                  styles.bib,
                  {
                    color: isActive
                      ? tokens.accentPrimary
                      : tokens.textSecondary,
                  },
                ]}
              >
                {String(index + 1).padStart(2, '0')}
              </AppText>
              <View style={styles.copy}>
                <AppText
                  variant="bodyStrong"
                  style={[styles.programTitle, { color: tokens.textPrimary }]}
                >
                  {program.judul}
                </AppText>
                <AppText
                  style={[styles.helper, { color: tokens.textSecondary }]}
                >
                  {program.difficulty} · {program.location} · {program.equipment}{'\n'}
                    {program.deskripsi}
                </AppText>
              </View>
            </View>

            {isActive ? (
              <View
                testID={`program-active-badge-${program.id}`}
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
                  style={[
                    styles.activeBadgeText,
                    { color: tokens.accentPrimary },
                  ]}
                >
                  Program aktif
                </AppText>
              </View>
            ) : null}

            <View style={styles.metaRow}>
              <MetaPill label="Intensitas" value={program.intensitas} />
              <MetaPill
                label="Sesi/minggu"
                value={`${program.sesiPerMinggu}×`}
              />
              <MetaPill
                label="Durasi sesi"
                value={`${program.durasiSesiMenit} mnt`}
              />
            </View>

            <AppText
              style={[styles.helper, { color: tokens.textSecondary }]}
            >
              {exerciseNames}
            </AppText>

            <View style={styles.programActions}>
              <Button
                label={isActive ? 'Program aktif' : 'Pilih program'}
                icon={
                  isActive ? 'checkmark-circle' : 'checkmark-circle-outline'
                }
                variant={isActive ? 'secondary' : 'primary'}
                disabled={isActive}
                fullWidth
                onPress={() => { setProgramId(program.id); router.replace(`/program/${program.id}`); }}
                testID={`program-select-${program.id}`}
              />
              <Button
                label={isActive ? 'Lihat jadwal' : 'Lihat detail'}
                icon="list-outline"
                variant="secondary"
                fullWidth
                onPress={() => router.push(`/program/${program.id}`)}
                testID={`program-detail-${program.id}`}
              />
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  habitSection: {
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
  baselineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  baselineIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    minHeight: 44,
    paddingHorizontal: spacing.xs,
    flexShrink: 0,
  },
  linkText: {
    fontSize: 12,
    lineHeight: 16,
  },
  programHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  bib: {
    fontSize: 22,
    lineHeight: 26,
    flexShrink: 0,
  },
  programTitle: {
    fontSize: 16,
    lineHeight: 21,
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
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
  programActions: {
    gap: spacing.sm,
  },
});
