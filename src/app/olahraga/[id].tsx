import { useNow } from '@/hooks/useNow';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { AppIcon, type AppIconName } from '@/components/AppIcon';
import { ExerciseIcon } from '@/components/ExerciseIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FilterChip } from '@/components/FilterChip';
import { ManualInputDialog } from '@/components/ManualInputDialog';
import { PageHeader } from '@/components/PageHeader';
import { ProgramConflictModal } from '@/components/ProgramConflictModal';
import { Screen } from '@/components/Screen';
import { radius, spacing } from '@/constants/theme';
import {
  MET_REFERENCE,
  getCategoryMeta,
  getExerciseById,
} from '@/data/exercises';
import { useTheme } from '@/hooks/useTheme';
import { calcCaloriesPerMinute } from '@/lib/calories';
import {
  MET_INTENSITY_LABEL,
  buildDurationEstimates,
  classifyMetIntensity,
  getCategoryAccentKey,
} from '@/lib/catalog';
import { formatAngka } from '@/lib/format';
import { useSessionStore } from '@/store/sessionStore';
import { currentProgramKey, detectProgramConflict, findProgramById, programSchedule } from '@/lib/program';
import { useProfileStore } from '@/store/profileStore';

function formatMet(met: number): string {
  return Number.isFinite(met) ? String(met).replace('.', ',') : '0';
}

function formatBerat(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return '0';
  }
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace('.', ',');
}

interface InfoPillProps {
  label: string;
  value: string;
  color?: string;
  testID?: string;
}

function InfoPill({ label, value, color, testID }: InfoPillProps) {
  const { tokens } = useTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.infoPill,
        {
          backgroundColor: tokens.bgPrimary,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <AppText
        variant="label"
        style={[styles.infoPillLabel, { color: tokens.textSecondary }]}
      >
        {label}
      </AppText>
      <AppText
        variant="bodyStrong"
        style={[styles.infoPillValue, { color: color ?? tokens.textPrimary }]}
      >
        {value}
      </AppText>
    </View>
  );
}

interface InfoRowProps {
  icon: AppIconName;
  label: string;
  value: string;
  testID?: string;
}

function InfoRow({ icon, label, value, testID }: InfoRowProps) {
  const { tokens } = useTheme();

  return (
    <View style={styles.infoRow} testID={testID}>
      <View
        style={[
          styles.infoIcon,
          {
            backgroundColor: tokens.bgPrimary,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <AppIcon name={icon} size={15} color={tokens.accentPrimary} />
      </View>
      <View style={styles.infoCopy}>
        <AppText
          variant="label"
          style={[styles.infoLabel, { color: tokens.textSecondary }]}
        >
          {label}
        </AppText>
        <AppText
          variant="bodyStrong"
          style={{ color: tokens.textPrimary }}
        >
          {value}
        </AppText>
      </View>
    </View>
  );
}

export default function ExerciseDetailScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; step?: string; manual?: string }>();
  const exerciseId = typeof params.id === 'string' ? params.id : '';
  const exercise = getExerciseById(exerciseId);

  const profile = useProfileStore(
    useShallow((state) => ({
      beratKg: state.beratKg,
      programId: state.programId,
      customPrograms: state.customPrograms,
    })),
  );

  const [selectedOption, setSelectedOption] = useState<string | undefined>(
    undefined,
  );
  const [manualOpen, setManualOpen] = useState(params.manual === '1');
  const [manualStepOverride, setManualStepOverride] = useState<string | undefined>(undefined);
  const [conflictAction, setConflictAction] = useState<'timer' | 'manual' | undefined>(undefined);
  const run = useProfileStore((state) => state.programRun);
  const postponeStep = useProfileStore((state) => state.postponeStep);
  const replaceProgramStep = useProfileStore((state) => state.replaceProgramStep);
  const swapProgramSteps = useProfileStore((state) => state.swapProgramSteps);
  const sessions = useSessionStore((state) => state.sessions);
  const programStep = currentProgramKey(run, sessions, exerciseId, params.step, profile.customPrograms ?? []);
  const now = useNow();
  const step = programStep ? programSchedule(run, sessions, now, profile.customPrograms ?? [])?.next : undefined;
  const conflict = !programStep
    ? detectProgramConflict(run, sessions, exerciseId, now, profile.customPrograms ?? [])
    : undefined;

  function goBack(): void {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/olahraga');
    }
  }

  function launchAction(mode: 'timer' | 'manual', stepKey?: string): void {
    if (mode === 'timer') {
      router.push({
        pathname: '/sesi/[exerciseId]',
        params: {
          exerciseId: exercise!.id,
          ...(stepKey ? { step: stepKey } : {}),
          ...(activeOption ? { subOption: activeOption } : {}),
        },
      });
      return;
    }
    setManualStepOverride(stepKey);
    setManualOpen(true);
  }

  function handleActionPress(mode: 'timer' | 'manual'): void {
    if (conflict !== undefined) {
      setConflictAction(mode);
      return;
    }
    launchAction(mode, programStep);
  }
  function handleManualFinalized(sessionId: string): void {
    setManualOpen(false);
    setManualStepOverride(undefined);
    router.push({
      pathname: '/sesi/ringkasan',
      params: { sessionId },
    });
  }

  if (exercise === undefined) {
    return (
      <Screen testID="screen-olahraga-detail">
        <PageHeader
          title="Olahraga"
          subtitle="Informasi olahraga ini tidak ditemukan di katalog."
          onBack={goBack}
        />
        <EmptyState
          icon="help-circle-outline"
          title="Olahraga tidak ditemukan"
          description="Kembali ke katalog untuk memilih olahraga lain."
          actionLabel="Kembali ke Katalog"
          actionTestID="olahraga-detail-back"
          onAction={goBack}
          testID="olahraga-detail-empty"
        />
      </Screen>
    );
  }

  const category = getCategoryMeta(exercise.kategori);
  const categoryLabel = category?.label ?? exercise.kategori;
  const accent = tokens[getCategoryAccentKey(exercise.kategori)];
  const intensity = classifyMetIntensity(exercise.met);
  const kcalPerMinute = Math.round(
    calcCaloriesPerMinute(exercise.met, profile.beratKg),
  );
  const estimates = buildDurationEstimates(exercise.met, profile.beratKg);
  const activeProgram = findProgramById(profile.programId, profile.customPrograms ?? []);
  const isTarget = activeProgram?.exerciseIds.includes(exercise.id) === true;
  const activeOption = selectedOption ?? exercise.subOptions?.[0];

  return (
    <>
      <Screen testID="screen-olahraga-detail">
        <PageHeader
          title={exercise.nama}
          onBack={goBack}
        />

        <Card style={styles.card} testID="detail-hero">
          <View style={styles.heroRow}>
            <View
              style={[
                styles.heroIcon,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: accent,
                },
              ]}
            >
              <ExerciseIcon
                id={exercise.id}
                fallback={exercise.ikon}
                size={30}
                color={accent}
              />
            </View>
            <View style={styles.heroCopy}>
              <AppText
                variant="label"
                style={[styles.cardLabel, { color: accent }]}
              >
                {categoryLabel}
              </AppText>
              <AppText
                variant="bodyStrong"
                style={{ color: tokens.textPrimary }}
              >
                {exercise.fokus}
              </AppText>
            </View>
          </View>

          <View style={styles.pillRow}>
            <InfoPill
              label="MET"
              value={formatMet(exercise.met)}
              testID="detail-met"
            />
            <InfoPill
              label="Intensitas"
              value={MET_INTENSITY_LABEL[intensity]}
              color={accent}
              testID="detail-intensitas"
            />
            <InfoPill
              label="Tingkat"
              value={exercise.difficulty}
              testID="detail-recovery-base"
            />
          </View>

          {isTarget && activeProgram !== undefined ? (
            <View
              testID="detail-target-badge"
              style={[
                styles.targetBadge,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tokens.accentPrimary,
                },
              ]}
            >
              <AppIcon
                name="checkmark-circle"
                size={14}
                color={tokens.accentPrimary}
              />
              <AppText
                variant="label"
                style={[styles.targetBadgeText, { color: tokens.accentPrimary }]}
              >
                Sesuai target · {activeProgram.judul}
              </AppText>
            </View>
          ) : null}
        </Card>

        {exercise.subOptions !== undefined &&
        exercise.subOptions.length > 0 ? (
          <Card style={styles.card} testID="detail-suboptions">
            <View style={styles.copy}>
              <AppText
                variant="label"
                style={[styles.cardLabel, { color: tokens.accentSecondary }]}
              >
                Variasi latihan
              </AppText>
              <AppText
                variant="bodyStrong"
                style={{ color: tokens.textPrimary }}
              >
                Pilih gaya sesi
              </AppText>
              <AppText
                style={[styles.helper, { color: tokens.textSecondary }]}
              >
                Sesuaikan dengan latihanmu.
              </AppText>
            </View>
            <View style={styles.optionRow}>
              {exercise.subOptions.map((option) => (
                <FilterChip
                  key={option}
                  label={option}
                  selected={activeOption === option}
                  onPress={() => setSelectedOption(option)}
                  testID={`detail-opsi-${option}`}
                />
              ))}
            </View>
          </Card>
        ) : null}

        {step && (
          <Card style={styles.card} testID="detail-program-step">
            <AppText variant="bodyStrong" style={{ color: tokens.accentPrimary }}>
              Sesi {step.index + 1} · Sisa {step.remaining} menit
            </AppText>
            <AppText style={{ color: tokens.textPrimary }}>{activeProgram?.catatan}</AppText>
          </Card>
        )}
        <View style={styles.actions} testID="detail-actions">
          <Button
            label="Mulai timer"
            icon="play"
            size="lg"
            fullWidth
            onPress={() => handleActionPress('timer')}
            testID="detail-start-timer"
          />
          <Button
            label="Catat manual"
            icon="create-outline"
            variant="secondary"
            size="lg"
            fullWidth
            onPress={() => handleActionPress('manual')}
            testID="detail-input-manual"
          />
        </View>

        <Card style={styles.card} testID="detail-calories">
          <View style={styles.copy}>
            <AppText
              variant="label"
              style={[styles.cardLabel, { color: tokens.accentPrimary }]}
            >
              Estimasi kalori
            </AppText>
            <View style={styles.kcalRow} testID="detail-kcal-minute">
              <AppText
                variant="metric"
                numeric
                style={[styles.kcalValue, { color: tokens.accentPrimary }]}
              >
                {formatAngka(kcalPerMinute)}
              </AppText>
              <AppText
                variant="bodyStrong"
                style={[styles.kcalUnit, { color: tokens.textSecondary }]}
              >
                kkal / menit
              </AppText>
            </View>
            <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
              Rumus: MET × 3,5 × berat ÷ 200 per menit.
            </AppText>
          </View>

          <View style={styles.estimatesRow}>
            {estimates.map((item) => (
              <View
                key={item.minutes}
                testID={`detail-estimate-${item.minutes}`}
                style={[
                  styles.estimatePill,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  style={[
                    styles.estimateLabel,
                    { color: tokens.textSecondary },
                  ]}
                >
                  {item.minutes} mnt
                </AppText>
                <AppText
                  variant="bodyStrong"
                  numeric
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={{ color: tokens.textPrimary }}
                >
                  {formatAngka(item.calories)} kkal
                </AppText>
              </View>
            ))}
          </View>

          <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
            Estimasi memakai berat badanmu ({formatBerat(profile.beratKg)}{'\u00a0'}kg).
            Ubah di Profil bila berat berubah.
          </AppText>
        </Card>

        <Card style={styles.card} testID="detail-info">
          <AppText
            variant="label"
            style={[styles.cardLabel, { color: tokens.accentPrimary }]}
          >
            Info latihan
          </AppText>
          <InfoRow
            icon="body-outline"
            label="Fokus"
            value={exercise.fokus}
            testID="detail-fokus"
          />
          <InfoRow
            icon="hourglass-outline"
            label="Lokasi dan alat"
            value={[exercise.locations.join(', '), exercise.equipment.join(' atau ')].join(' · ')}
            testID="detail-recovery"
          />
          <View
            style={[styles.divider, { backgroundColor: tokens.borderSubtle }]}
          />
          <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
            Saran pemulihan dihitung dari beban latihan kumulatif 24 jam dan jeda otot kekuatan. Referensi MET: {MET_REFERENCE}.
          </AppText>
        </Card>

        <Card style={styles.card} testID="detail-tips">
          <AppText
            variant="label"
            style={[styles.cardLabel, { color: tokens.accentSecondary }]}
          >
            Tips pemulihan
          </AppText>
          {exercise.tipsPemulihan.map((tip, index) => (
            <View key={`${index}-${tip}`} style={styles.tipRow}>
              <View
                style={[
                  styles.tipIcon,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppIcon name="checkmark" size={12} color={accent} />
              </View>
              <AppText
                style={[styles.tipText, { color: tokens.textSecondary }]}
              >
                {tip}
              </AppText>
            </View>
          ))}
        </Card>
      </Screen>

      {manualOpen ? (
        <ManualInputDialog
          programStep={manualStepOverride ?? programStep}
          subOption={activeOption}
          exercise={exercise}
          onClose={() => {
            setManualOpen(false);
            setManualStepOverride(undefined);
          }}
          onFinalized={handleManualFinalized}
        />
      ) : null}

      {conflictAction !== undefined && conflict !== undefined ? (
        <ProgramConflictModal
          conflict={conflict}
          actionMode={conflictAction}
          onClose={() => setConflictAction(undefined)}
          onSwapOrShift={() => {
            const mode = conflictAction;
            setConflictAction(undefined);
            if (conflict.swapCandidate) {
              swapProgramSteps(conflict.next.index, conflict.swapCandidate.index);
              launchAction(mode, conflict.next.key);
            } else {
              postponeStep(conflict.next.index);
              launchAction(mode, undefined);
            }
          }}
          onReplaceToday={() => {
            const mode = conflictAction;
            setConflictAction(undefined);
            replaceProgramStep(conflict.next.index, conflict.next.exerciseId, exercise.id);
            launchAction(mode, conflict.next.key);
          }}
          onFollowProgram={() => {
            const mode = conflictAction;
            setConflictAction(undefined);
            router.push({
              pathname: mode === 'timer' ? '/sesi/[exerciseId]' : '/olahraga/[id]',
              params: mode === 'timer'
                ? { exerciseId: conflict.next.exerciseId, step: conflict.next.key }
                : { id: conflict.next.exerciseId, step: conflict.next.key, manual: '1' },
            });
          }}
          onOutsideProgram={() => {
            const mode = conflictAction;
            setConflictAction(undefined);
            launchAction(mode, undefined);
          }}
        />
      ) : null}
    </>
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
    gap: spacing.xs,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  infoPill: {
    flexGrow: 1,
    maxWidth: '100%',
    gap: 2,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  infoPillLabel: {
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.2,
  },
  infoPillValue: {
    fontSize: 13,
    lineHeight: 17,
  },
  targetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
    maxWidth: '100%',
  },
  targetBadgeText: {
    fontSize: 11,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  kcalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  kcalValue: {
    fontSize: 32,
    lineHeight: 35,
  },
  kcalUnit: {
    fontSize: 13,
    lineHeight: 18,
  },
  estimatesRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  estimatePill: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  estimateLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  infoIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  infoLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  tipIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  tipText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    gap: spacing.sm,
  },
});
