import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { createSessionId } from '@/lib/activeSession';
import {
  MAX_MANUAL_MINUTES,
  parseManualMinutes,
  parseSessionTags,
} from '@/lib/finalize';
import { finalizeSession } from '@/lib/finalizeSession';
import { formatAngka } from '@/lib/format';
import type { ExerciseDef } from '@/types/exercise';

import { AppIcon } from './AppIcon';
import { AppText } from './AppText';
import { Button } from './Button';
import { NumberField } from './NumberField';

interface OptionalFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  testID: string;
  maxLength: number;
  autoCapitalize?: 'none' | 'sentences';
}

function OptionalField({
  label,
  value,
  onChangeText,
  placeholder,
  testID,
  maxLength,
  autoCapitalize = 'sentences',
}: OptionalFieldProps) {
  const { tokens } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.field}>
      <AppText
        variant="label"
        style={[styles.fieldLabel, { color: tokens.textSecondary }]}
      >
        {label}
      </AppText>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={tokens.textSecondary}
        selectionColor={tokens.accentSecondary}
        autoCorrect={false}
        autoCapitalize={autoCapitalize}
        maxLength={maxLength}
        testID={testID}
        style={[
          styles.input,
          {
            color: tokens.textPrimary,
            backgroundColor: tokens.bgPrimary,
            borderColor: focused ? tokens.accentSecondary : tokens.borderSubtle,
          },
        ]}
      />
    </View>
  );
}

export interface ManualInputDialogProps {
  programStep?: string;
  subOption?: string;
  exercise: ExerciseDef;
  onClose: () => void;
  onFinalized: (sessionId: string) => void;
}

export function ManualInputDialog({
  programStep,
  subOption,
  exercise,
  onClose,
  onFinalized,
}: ManualInputDialogProps) {
  const { tokens } = useTheme();
  const [sessionId] = useState(() => createSessionId());
  const [minutesText, setMinutesText] = useState('');
  const [catatan, setCatatan] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [minutesError, setMinutesError] = useState<string | undefined>(
    undefined,
  );
  const [formError, setFormError] = useState<string | undefined>(undefined);
  const busyRef = useRef(false);

  function handleMinutesChange(value: string): void {
    setMinutesText(value);
    if (minutesError !== undefined) {
      setMinutesError(undefined);
    }
    if (formError !== undefined) {
      setFormError(undefined);
    }
  }

  function handleSubmit(): void {
    if (busyRef.current) {
      return;
    }

    const parsed = parseManualMinutes(minutesText);
    if (!parsed.ok) {
      setMinutesError(parsed.error);
      setFormError(undefined);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => undefined,
      );
      return;
    }

    setMinutesError(undefined);
    setFormError(undefined);
    busyRef.current = true;

    const now = Date.now();
    const durationSeconds = parsed.minutes * 60;
    const result = finalizeSession({
      sessionId,
      exerciseId: exercise.id,
      subOption,
      mode: 'manual',
      programStep,
      startedAt: now - durationSeconds * 1000,
      endedAt: now,
      durationSeconds,
      catatan,
      tags: parseSessionTags(tagsText),
    });

    if (!result.accepted) {
      busyRef.current = false;
      setFormError(result.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
        () => undefined,
      );
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
    onFinalized(result.session.id);
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View
          testID="detail-manual-dialog"
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <View style={styles.header}>
              <View
                style={[
                  styles.headerIcon,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppIcon
                  name="create-outline"
                  size={20}
                  color={tokens.accentSecondary}
                />
              </View>
              <View style={styles.headerCopy}>
                <AppText
                  variant="label"
                  style={{ color: tokens.accentSecondary }}
                >
                  Catat manual
                </AppText>
                <AppText
                  variant="bodyStrong"
                  style={{ color: tokens.textPrimary }}
                >
                  {exercise.nama}{subOption ? ` · ${subOption}` : ''}
                </AppText>
              </View>
            </View>

            <AppText
              style={[styles.description, { color: tokens.textSecondary }]}
            >
              Poin, kalori, dan medali dihitung sama seperti saat memakai timer.
            </AppText>

            <View style={styles.fieldRow}>
              <NumberField
                label="Durasi latihan"
                unit="menit"
                value={minutesText}
                onChangeText={handleMinutesChange}
                placeholder="30"
                error={minutesError}
                hint={`Masukkan 1–${formatAngka(MAX_MANUAL_MINUTES)} menit penuh.`}
                keyboardType="number-pad"
                maxLength={5}
                testID="detail-manual-minutes"
              />
            </View>

            <OptionalField
              label="Catatan (opsional)"
              value={catatan}
              onChangeText={setCatatan}
              placeholder="mis. bench press 3×10, squat"
              testID="detail-manual-catatan"
              maxLength={200}
            />
            <OptionalField
              label="Tag gerakan (pisahkan dengan koma)"
              value={tagsText}
              onChangeText={setTagsText}
              placeholder="bench press, squat"
              testID="detail-manual-tags"
              maxLength={120}
              autoCapitalize="none"
            />

            {formError !== undefined ? (
              <AppText
                testID="detail-manual-error"
                style={[styles.formError, { color: tokens.accentDanger }]}
              >
                {formError}
              </AppText>
            ) : null}

            <View style={styles.actions}>
              <Button
                label="Simpan sesi"
                icon="checkmark"
                size="lg"
                fullWidth
                onPress={handleSubmit}
                testID="detail-manual-submit"
              />
              <Button
                label="Batal"
                variant="secondary"
                size="lg"
                fullWidth
                onPress={onClose}
                testID="detail-manual-close"
              />
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.68)',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '92%',
    borderWidth: 1,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  content: {
    gap: spacing.md,
    padding: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  headerIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
  },
  fieldRow: {
    flexDirection: 'row',
  },
  field: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontSize: 12,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
    fontSize: 15,
  },
  formError: {
    fontSize: 12,
    lineHeight: 17,
  },
  actions: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
