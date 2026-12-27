import { Modal, ScrollView, StyleSheet, View } from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { formatTanggalSingkat } from '@/lib/format';
import type { detectProgramConflict } from '@/lib/program';

import { AppIcon } from './AppIcon';
import { AppText } from './AppText';
import { Button } from './Button';

type Conflict = NonNullable<ReturnType<typeof detectProgramConflict>>;

export interface ProgramConflictModalProps {
  conflict: Conflict;
  actionMode: 'timer' | 'manual';
  onSwapOrShift: () => void;
  onReplaceToday: () => void;
  onFollowProgram: () => void;
  onOutsideProgram: () => void;
  onClose: () => void;
}

export function ProgramConflictModal({
  conflict,
  actionMode,
  onSwapOrShift,
  onReplaceToday,
  onFollowProgram,
  onOutsideProgram,
  onClose,
}: ProgramConflictModalProps) {
  const { tokens } = useTheme();
  const { next, swapCandidate, chosenExercise, schedule } = conflict;
  const chosenName = chosenExercise?.nama ?? 'Olahraga pilihan';
  const verb = actionMode === 'manual' ? 'Catat' : 'Mulai';

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View
          testID="program-conflict-modal"
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <View style={styles.header}>
              <View style={[styles.iconBox, { backgroundColor: tokens.bgPrimary, borderColor: tokens.accentPrimary }]}>
                <AppIcon name="calendar-outline" size={20} color={tokens.accentPrimary} />
              </View>
              <View style={styles.headerCopy}>
                <AppText variant="label" style={{ color: tokens.accentPrimary }}>
                  Jadwal program · {schedule.program.judul}
                </AppText>
                <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
                  Sesi berikutnya: {next.title} ({next.remaining} menit)
                </AppText>
              </View>
            </View>

            <AppText style={[styles.desc, { color: tokens.textSecondary }]}>
              Kamu memilih <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>{chosenName}</AppText>. Atur penyesuaian jadwal programmu:
            </AppText>

            <View style={styles.actions}>
              <Button
                label={
                  swapCandidate
                    ? `Tukar jadwal dengan ${formatTanggalSingkat(swapCandidate.date)}`
                    : `${verb} ${chosenName} & geser ${next.title}`
                }
                icon="swap-horizontal-outline"
                fullWidth
                onPress={onSwapOrShift}
                testID="conflict-swap-shift"
              />
              <Button
                label={`Ganti sesi hari ini jadi ${chosenName}`}
                icon="refresh-outline"
                variant="secondary"
                fullWidth
                onPress={onReplaceToday}
                testID="conflict-replace-today"
              />
              <Button
                label={`Ikuti jadwal (${next.title})`}
                icon="play-outline"
                variant="secondary"
                fullWidth
                onPress={onFollowProgram}
                testID="conflict-follow-program"
              />
              <Button
                label="Latihan tambahan di luar program"
                icon="add-circle-outline"
                variant="secondary"
                fullWidth
                onPress={onOutsideProgram}
                testID="conflict-outside-program"
              />
              <Button
                label="Batal"
                variant="secondary"
                textStyle={{ color: tokens.textSecondary }}
                fullWidth
                onPress={onClose}
                testID="conflict-cancel"
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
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
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
  },
  actions: {
    gap: spacing.sm,
  },
});
