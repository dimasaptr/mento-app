import { Pressable, StyleSheet, View } from 'react-native';

import { radius, spacing } from '@/constants/theme';
import { getCategoryMeta } from '@/data/exercises';
import { useTheme } from '@/hooks/useTheme';
import { calcCaloriesPerMinute } from '@/lib/calories';
import {
  MET_INTENSITY_LABEL,
  classifyMetIntensity,
  getCategoryAccentKey,
} from '@/lib/catalog';
import { formatAngka } from '@/lib/format';
import type { ExerciseDef } from '@/types/exercise';

import { AppIcon } from './AppIcon';
import { ExerciseIcon } from '@/components/ExerciseIcon';
import { AppText } from './AppText';

export interface ExerciseCardProps {
  exercise: ExerciseDef;
  number: number;
  weightKg: number;
  isTarget?: boolean;
  hideCategory?: boolean;
  width: number;
  onPress?: () => void;
}

export function ExerciseCard({
  exercise,
  number,
  weightKg,
  isTarget = false,
  hideCategory = false,
  width,
  onPress,
}: ExerciseCardProps) {
  const { tokens } = useTheme();
  const category = getCategoryMeta(exercise.kategori);
  const categoryLabel = category?.label ?? exercise.kategori;
  const accent = tokens[getCategoryAccentKey(exercise.kategori)];
  const intensity = classifyMetIntensity(exercise.met);
  const kcalPerMinute = Math.round(
    calcCaloriesPerMinute(exercise.met, weightKg),
  );
  const bib = number > 0 ? String(number).padStart(2, '0') : '--';
  const equipmentLabel = exercise.equipment[0] ?? 'Tanpa alat';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${exercise.nama}, ${categoryLabel}, ${exercise.difficulty}, ${MET_INTENSITY_LABEL[intensity]}, ${equipmentLabel}, estimasi ${kcalPerMinute} kkal per menit${isTarget ? ', sesuai target' : ''}`}
      onPress={onPress}
      testID={`olahraga-card-${exercise.id}`}
      style={({ pressed }) => [
        styles.card,
        {
          width,
          backgroundColor: tokens.bgSurface,
          borderColor: isTarget ? tokens.accentPrimary : tokens.borderSubtle,
          opacity: pressed ? 0.82 : 1,
        },
      ]}
    >
      <View style={styles.topRow}>
        <ExerciseIcon id={exercise.id} fallback={exercise.ikon} size={30} color={accent} />
        <View style={styles.bib}>
          <View style={[styles.bibStripe, { backgroundColor: accent }]} />
          <AppText numeric variant="metric" style={[styles.bibText, { color: tokens.textSecondary }]}>
            {bib}
          </AppText>
        </View>
      </View>
      <View style={styles.copy}>
        <AppText variant="bodyStrong" style={[styles.name, { color: tokens.textPrimary }]}>
          {exercise.nama}
        </AppText>
        <AppText style={[styles.caption, { color: tokens.textSecondary }]}>
          {hideCategory ? `${exercise.difficulty} · ${equipmentLabel}` : `${categoryLabel} · ${exercise.difficulty}`}
        </AppText>
      </View>
      <View style={styles.footer}>
        <AppText style={[styles.caption, { color: accent }]}>
          Intensitas {MET_INTENSITY_LABEL[intensity].toLowerCase()}
        </AppText>
        <View style={styles.kcalRow}>
          <AppText numeric variant="metric" style={[styles.value, { color: tokens.textPrimary }]}>
            {formatAngka(kcalPerMinute)}
          </AppText>
          <AppText style={[styles.caption, { color: tokens.textSecondary }]}>kkal/menit</AppText>
        </View>
      </View>
      {isTarget ? (
        <View style={styles.badge} testID={`olahraga-badge-${exercise.id}`}>
          <AppIcon name="checkmark-circle" size={16} color={tokens.accentPrimary} />
          <AppText variant="label" style={{ flexShrink: 1, color: tokens.accentPrimary }}>
            Sesuai target
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bib: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  bibStripe: { height: 3, width: 14, borderRadius: 2 },
  bibText: { fontSize: 17, lineHeight: 21 },
  copy: { gap: spacing.xxs },
  name: { fontSize: 16, lineHeight: 21 },
  caption: { fontSize: 12, lineHeight: 17 },
  footer: { gap: spacing.xxs, marginTop: 'auto' },
  kcalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  value: { fontSize: 22, lineHeight: 26 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
