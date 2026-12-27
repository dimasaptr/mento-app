import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { getProgramOptions } from '@/data/programs';
import { useTheme } from '@/hooks/useTheme';
import { getButtonPalette } from '@/lib/theme';
import { resolveProgramId } from '@/lib/profile';
import {
  profileValuesToDraft,
  validateProfileDraft,
  type ProfileField,
  type ProfileFieldErrors,
} from '@/lib/profileValidation';
import type { ProfileDraft, ProfileFormValues } from '@/types/profile';
import type { WeightGoal } from '@/types/weightGoal';

import { AppText } from './AppText';
import { Button } from './Button';
import { Card } from './Card';
import { NumberField } from './NumberField';

interface GoalOption {
  value?: WeightGoal;
  label: string;
  testID: string;
}

const GOAL_OPTIONS: readonly GoalOption[] = [
  { value: undefined, label: 'Tanpa target berat', testID: 'goal-none' },
  { value: 'lose', label: 'Turunkan', testID: 'goal-lose' },
  { value: 'gain', label: 'Naikkan', testID: 'goal-gain' },
  { value: 'maintain', label: 'Pertahankan', testID: 'goal-maintain' },
];

const FIELD_ORDER: readonly ProfileField[] = [
  'tinggiCm',
  'beratKg',
  'targetKaloriHarian',
  'targetMenitMingguan',
  'targetBeratKg',
  'programId',
];

export interface ProfileFormProps {
  initialValues: Partial<ProfileFormValues>;
  onboarding?: boolean;
  submitLabel?: string;
  onSubmit: (values: ProfileFormValues) => void;
  onCancel?: () => void;
  onScrollToY?: (y: number) => void;
  testID?: string;
}

export function ProfileForm({
  initialValues,
  onboarding = false,
  submitLabel = 'Simpan',
  onSubmit,
  onCancel,
  onScrollToY,
  testID,
}: ProfileFormProps) {
  const { tokens, resolved } = useTheme();
  const activePalette = getButtonPalette('primary', tokens, resolved);
  const fieldYRef = useRef<Partial<Record<ProfileField, number>>>({});

  const [draft, setDraft] = useState<ProfileDraft>(() =>
    profileValuesToDraft(initialValues),
  );
  const [goal, setGoal] = useState<WeightGoal | undefined>(initialValues.goal);
  const [programId, setProgramId] = useState<string | undefined>(() =>
    resolveProgramId(initialValues.goal, initialValues.programId),
  );
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [warnings, setWarnings] = useState<string[]>([]);

  const programOptions =
    goal === undefined ? [] : getProgramOptions(goal);

  function clearFieldError(field: ProfileField): void {
    setErrors((previous) => {
      if (previous[field] === undefined) {
        return previous;
      }
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function updateDraft(field: keyof ProfileDraft, value: string): void {
    setDraft((previous) => ({ ...previous, [field]: value }));
    clearFieldError(field);
    setWarnings([]);
  }

  function handleGoalChange(nextGoal?: WeightGoal): void {
    if (nextGoal === goal) {
      return;
    }
    setGoal(nextGoal);
    setProgramId(undefined);
    setErrors((previous) => {
      const next = { ...previous };
      delete next.programId;
      delete next.targetBeratKg;
      return next;
    });
    setWarnings([]);
  }

  function handleProgramChange(nextProgramId?: string): void {
    setProgramId(nextProgramId);
    clearFieldError('programId');
    setWarnings([]);
  }

  function handleSubmit(): void {
    const result = validateProfileDraft(draft, { goal, programId });
    setErrors(result.errors);
    setWarnings(result.warnings);
    if (result.valid && result.values !== undefined) {
      onSubmit(result.values);
      return;
    }
    const firstError = FIELD_ORDER.find((field) => result.errors[field] !== undefined);
    if (firstError !== undefined && onScrollToY !== undefined) {
      onScrollToY(fieldYRef.current[firstError] ?? 0);
    }
  }

  return (
    <View style={styles.container} testID={testID}>
      <View
        style={styles.row}
        onLayout={(event) => {
          const y = event.nativeEvent.layout.y;
          fieldYRef.current.tinggiCm = y;
          fieldYRef.current.beratKg = y;
        }}
      >
        <NumberField
          label="Tinggi badan"
          unit="cm"
          value={draft.tinggiCm}
          onChangeText={(value) => updateDraft('tinggiCm', value)}
          placeholder="Contoh: 170"
          error={errors.tinggiCm}
          testID="profile-tinggiCm"
        />
        <NumberField
          label="Berat badan"
          unit="kg"
          value={draft.beratKg}
          onChangeText={(value) => updateDraft('beratKg', value)}
          placeholder="Contoh: 60"
          error={errors.beratKg}
          testID="profile-beratKg"
        />
      </View>

      <View
        style={styles.section}
        onLayout={(event) => {
          const y = event.nativeEvent.layout.y;
          fieldYRef.current.targetKaloriHarian = y;
          fieldYRef.current.targetMenitMingguan = y;
        }}
      >
        {!onboarding && <NumberField
          label="Target kalori latihan (opsional)"
          unit="kkal"
          value={draft.targetKaloriHarian}
          onChangeText={(value) =>
            updateDraft('targetKaloriHarian', value)
          }
          hint="Dihitung dari aktivitas olahraga yang dicatat, bukan kebutuhan kalori makanan. Kosongkan jika tidak diperlukan."
          error={errors.targetKaloriHarian}
          testID="profile-targetKaloriHarian"
        />}
        <NumberField
          label="Target latihan mingguan"
          unit="menit"
          value={draft.targetMenitMingguan}
          onChangeText={(value) =>
            updateDraft('targetMenitMingguan', value)
          }
          placeholder="150"
          error={errors.targetMenitMingguan}
          hint="Minimal 150 menit per minggu, setara dengan 30 menit selama 5 hari."
          testID="profile-targetMenitMingguan"
        />
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText
            variant="label"
            style={{ color: tokens.textSecondary }}
          >
            Tujuan berat badan (opsional)
          </AppText>
          <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
            Pilih tujuan untuk melihat saran program latihan.
          </AppText>
        </View>
        <View style={styles.chips}>
          {GOAL_OPTIONS.map((option) => {
            const active = goal === option.value;
            return (
              <Pressable
                key={option.testID}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => handleGoalChange(option.value)}
                testID={option.testID}
                style={({ pressed }) => [
                  styles.chip,
                  {
                    backgroundColor: active
                      ? activePalette.background
                      : tokens.bgPrimary,
                    borderColor: active
                      ? activePalette.border
                      : tokens.borderSubtle,
                    opacity: pressed ? 0.82 : 1,
                  },
                ]}
              >
                <AppText
                  variant="bodyStrong"
                  style={{
                    color: active
                      ? activePalette.foreground
                      : tokens.textPrimary,
                  }}
                >
                  {option.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {goal !== undefined ? (
        <>
          <View
            onLayout={(event) => {
              fieldYRef.current.targetBeratKg = event.nativeEvent.layout.y;
            }}
          >
            <NumberField
              label="Target berat (opsional)"
              unit="kg"
              value={draft.targetBeratKg}
              onChangeText={(value) => updateDraft('targetBeratKg', value)}
              placeholder="Contoh: 65"
              hint="Kosongkan bila belum menentukan target angka."
              error={errors.targetBeratKg}
              testID="profile-targetBeratKg"
            />
          </View>

          <View
            style={styles.section}
            onLayout={(event) => {
              fieldYRef.current.programId = event.nativeEvent.layout.y;
            }}
          >
            <View style={styles.sectionHeader}>
              <AppText
                variant="label"
                style={{ color: tokens.textSecondary }}
              >
                Program (opsional)
              </AppText>
              <AppText
                style={[styles.helper, { color: tokens.textSecondary }]}
              >
                Pilih varian yang paling nyaman. Bisa diganti nanti di Profil.
              </AppText>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: programId === undefined }}
              onPress={() => handleProgramChange(undefined)}
              testID="program-none"
              style={({ pressed }) => [
                styles.programNone,
                {
                  backgroundColor:
                    programId === undefined
                      ? tokens.bgPrimary
                      : tokens.bgSurface,
                  borderColor:
                    programId === undefined
                      ? tokens.accentPrimary
                      : tokens.borderSubtle,
                  opacity: pressed ? 0.82 : 1,
                },
              ]}
            >
              <AppText
                variant="bodyStrong"
                style={{ color: tokens.textPrimary }}
              >
                Tanpa program
              </AppText>
              <AppText
                style={[styles.programMeta, { color: tokens.textSecondary }]}
              >
                Cukup ikuti target latihan mingguan.
              </AppText>
            </Pressable>

            <View style={styles.programList}>
              {programOptions.map((program) => {
                const selected = programId === program.id;
                return (
                  <Pressable
                    key={program.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => handleProgramChange(program.id)}
                    testID={`program-${program.id}`}
                    style={({ pressed }) => [
                      styles.programCard,
                      {
                        backgroundColor: tokens.bgPrimary,
                        borderColor: selected
                          ? tokens.accentPrimary
                          : tokens.borderSubtle,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <View style={styles.programTitleRow}>
                      <AppText
                        variant="bodyStrong"
                        style={[styles.programTitle, { color: tokens.textPrimary }]}
                      >
                        {program.judul}
                      </AppText>
                      {selected ? (
                        <AppText
                          variant="label"
                          style={{ color: tokens.accentPrimary }}
                        >
                          Dipilih
                        </AppText>
                      ) : null}
                    </View>
                    <AppText
                      style={[styles.programMeta, { color: tokens.textSecondary }]}
                    >
                      {program.difficulty} · {program.sesiPerMinggu}×/minggu ·{' '}
                      {program.durasiSesiMenit} menit
                    </AppText>
                    <AppText
                      style={[
                        styles.programDescription,
                        { color: tokens.textSecondary },
                      ]}
                    >
                      {program.location} · {program.equipment}{'\n'}{program.deskripsi}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
            {errors.programId ? (
              <AppText style={[styles.errorText, { color: tokens.accentDanger }]}>
                {errors.programId}
              </AppText>
            ) : null}
          </View>
        </>
      ) : null}

      {warnings.length > 0 ? (
        <Card tone="secondary" style={styles.warningCard}>
          <AppText
            variant="label"
            style={{ color: tokens.accentSecondary }}
          >
            Perhatian
          </AppText>
          {warnings.map((warning) => (
            <AppText
              key={warning}
              style={[styles.warningText, { color: tokens.textPrimary }]}
            >
              {warning}
            </AppText>
          ))}
        </Card>
      ) : null}

      <View style={styles.actions}>
        {onCancel ? (
          <Button
            label="Batal"
            variant="secondary"
            onPress={onCancel}
            style={styles.actionButton}
            testID="profile-form-cancel"
          />
        ) : null}
        <Button
          label={submitLabel}
          onPress={handleSubmit}
          style={styles.actionButton}
          testID="profile-form-submit"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  section: {
    gap: spacing.sm,
  },
  sectionHeader: {
    gap: spacing.xxs,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    flexBasis: '46%',
    minWidth: 0,
    flexGrow: 1,
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    justifyContent: 'center',
  },
  programNone: {
    gap: spacing.xxs,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  programList: {
    gap: spacing.sm,
  },
  programCard: {
    gap: spacing.xs,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  programTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  programTitle: {
    flexShrink: 1,
  },
  programMeta: {
    fontSize: 12,
    lineHeight: 17,
  },
  programDescription: {
    fontSize: 12,
    lineHeight: 18,
  },
  errorText: {
    fontSize: 12,
    lineHeight: 17,
  },
  warningCard: {
    gap: spacing.xs,
    padding: spacing.md,
  },
  warningText: {
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
