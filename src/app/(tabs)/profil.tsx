import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { AppIcon } from '@/components/AppIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { ProfileForm } from '@/components/ProfileForm';
import { Screen } from '@/components/Screen';
import { StatCard } from '@/components/StatCard';
import { spacing, type ThemeMode } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { resolveGelarAktif } from '@/lib/collection';
import { formatAngka } from '@/lib/format';
import { findProgramById } from '@/lib/program';
import {
  calcBmi,
  classifyBmi,
  getHealthyWeightRange,
  WEIGHT_DISCLAIMER,
} from '@/lib/weightGoal';
import { useAchievementStore } from '@/store/achievementStore';
import { useProfileStore } from '@/store/profileStore';
import { resetAllStores } from '@/store/resetAll';
import type { ProfileFormValues } from '@/types/profile';
import type { BmiCategory, WeightGoal } from '@/types/weightGoal';

const THEME_OPTIONS: readonly { mode: ThemeMode; label: string }[] = [
  { mode: 'dark', label: 'Gelap' },
  { mode: 'light', label: 'Terang' },
  { mode: 'system', label: 'Sistem' },
];

const GOAL_LABELS: Record<WeightGoal, string> = {
  lose: 'Turunkan berat',
  gain: 'Naikkan berat',
  maintain: 'Jaga berat',
};

const BMI_LABELS: Record<BmiCategory, string> = {
  kurang: 'Kurang',
  ideal: 'Ideal',
  kelebihan: 'Kelebihan',
  obesitas: 'Obesitas',
};

const POINT_RULES = [
  '1 poin setiap 5 menit dari total latihan harian (minimal 1 menit/sesi).',
  'Tambahan +1 poin setelah mencapai 10 menit dalam sehari.',
  'Tambahan +5 poin saat mencapai 150 menit dalam seminggu.',
  'Medali dan gelar diberikan terpisah dari poin.',
] as const;

const STREAK_RULES = [
  'Absensi terisi otomatis bila ada sesi selesai pada hari itu.',
  'Masa tenggang 7 hari menjaga streak tetap hidup.',
  'Rescue 50 poin memperpanjang tenggang 7 hari saat kritis (maks. 1×/30 hari).',
] as const;

function formatDecimal(value: number, digits: number): string {
  return value.toFixed(digits).replace('.', ',');
}

export default function ProfilScreen() {
  const { tokens, mode, setMode } = useTheme();
  const router = useRouter();

  const profile = useProfileStore(
    useShallow((state) => ({
      tinggiCm: state.tinggiCm,
      beratKg: state.beratKg,
      targetKaloriHarian: state.targetKaloriHarian,
      targetMenitMingguan: state.targetMenitMingguan,
      goal: state.goal,
      targetBeratKg: state.targetBeratKg,
      programId: state.programId,
      customPrograms: state.customPrograms,
      themeMode: state.themeMode,
      gelarAktif: state.gelarAktif,
      onboardingDone: state.onboardingDone,
    })),
  );

  const updateProfile = useProfileStore((state) => state.updateProfile);
  const gelarDariAchievement = useAchievementStore((state) => state.gelarAktif);
  const gelarAktif = resolveGelarAktif(
    profile.gelarAktif,
    gelarDariAchievement,
  );

  const [editing, setEditing] = useState(false);
  const [rulesExpanded, setRulesExpanded] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const scrollRef = useRef<ScrollViewInstance>(null);

  const bmi = calcBmi(profile.beratKg, profile.tinggiCm);
  const bmiCategory = classifyBmi(bmi);
  const healthyRange = getHealthyWeightRange(profile.tinggiCm);
  const program = findProgramById(profile.programId, profile.customPrograms ?? []);
  const bmiColor =
    bmiCategory === 'ideal'
      ? tokens.accentPrimary
      : bmiCategory === 'kelebihan'
        ? tokens.tierGold
        : tokens.accentDanger;

  function handleProfileSubmit(values: ProfileFormValues): void {
    updateProfile(values);
    setEditing(false);
  }

  return (
    <Screen testID="screen-profil" scrollRef={scrollRef}>
      <PageHeader title="Profil" />

      <Card style={styles.compactCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Buka koleksi medali dan gelar"
          onPress={() => router.push('/pencapaian')}
          style={styles.cardHeader}
          testID="profil-buka-pencapaian"
        >
          <View style={styles.copy}>
            <AppText variant="label" style={[styles.cardLabel, { color: tokens.accentPrimary }]}>
              Gelar dipakai
            </AppText>
            <AppText
              variant="bodyStrong"
              style={{ color: tokens.textPrimary }}
              testID="profil-gelar-aktif"
            >
              {gelarAktif ?? 'Profil aktif'}
            </AppText>
          </View>
          <View style={styles.inlineLink}>
            <AppIcon name="medal-outline" size={18} color={tokens.tierGold} />
            <AppText variant="bodyStrong" style={{ color: tokens.textSecondary, fontSize: 13 }}>
              Medali
            </AppText>
            <AppIcon name="chevron-forward" size={16} color={tokens.textSecondary} />
          </View>
        </Pressable>
      </Card>

      <Card style={styles.card}>
        <View style={styles.statRow}>
          <StatCard
            label="Berat"
            value={formatDecimal(profile.beratKg, 1)}
            unit="kg"
            icon="scale-outline"
            tone="accent"
            style={styles.statItem}
            testID="profil-berat"
          />
          <StatCard
            label="Tinggi"
            value={formatAngka(profile.tinggiCm)}
            unit="cm"
            icon="resize-outline"
            tone="secondary"
            style={styles.statItem}
            testID="profil-tinggi"
          />
        </View>

        <View
          style={[
            styles.bmiBox,
            {
              backgroundColor: tokens.bgPrimary,
              borderColor: tokens.borderSubtle,
            },
          ]}
        >
          <View style={styles.bmiRow}>
            <AppText variant="label" style={[styles.cardLabel, { color: tokens.textSecondary }]}>
              BMI · {formatDecimal(healthyRange.minKg, 1)}–{formatDecimal(healthyRange.maxKg, 1)}{'\u00a0'}kg ideal
            </AppText>
            <AppText variant="bodyStrong" numeric style={{ color: bmiColor }}>
              {formatDecimal(bmi, 1)} · {BMI_LABELS[bmiCategory]}
            </AppText>
          </View>
        </View>

        <View style={styles.metaList}>
          <View style={styles.metaRow}>
            <AppText style={[styles.metaLabel, { color: tokens.textSecondary }]}>
              Target mingguan
            </AppText>
            <AppText variant="bodyStrong" numeric style={[styles.metaValue, { color: tokens.textPrimary }]}>
              {formatAngka(profile.targetMenitMingguan)} menit
            </AppText>
          </View>
          <View style={styles.metaRow}>
            <AppText style={[styles.metaLabel, { color: tokens.textSecondary }]}>
              Program aktif
            </AppText>
            <AppText variant="bodyStrong" style={[styles.metaValue, { color: tokens.textPrimary }]}>
              {program !== undefined ? program.judul : 'Tanpa program'}
            </AppText>
          </View>
          {profile.targetKaloriHarian ? (
            <View style={styles.metaRow}>
              <AppText style={[styles.metaLabel, { color: tokens.textSecondary }]}>
                Target kalori latihan
              </AppText>
              <AppText variant="bodyStrong" numeric style={[styles.metaValue, { color: tokens.textPrimary }]}>
                {formatAngka(profile.targetKaloriHarian)}{'\u00a0'}kkal/hari
              </AppText>
            </View>
          ) : null}
          {profile.goal !== undefined ? (
            <View style={styles.metaRow}>
              <AppText style={[styles.metaLabel, { color: tokens.textSecondary }]}>
                Tujuan berat
              </AppText>
              <AppText variant="bodyStrong" style={[styles.metaValue, { color: tokens.textPrimary }]}>
                {GOAL_LABELS[profile.goal]}
                {profile.targetBeratKg !== undefined
                  ? ` (${formatDecimal(profile.targetBeratKg, 1)}\u00a0kg)`
                  : ''}
              </AppText>
            </View>
          ) : null}
        </View>

        {profile.goal !== undefined ? (
          <AppText style={[styles.disclaimer, { color: tokens.textSecondary }]}>
            {WEIGHT_DISCLAIMER}
          </AppText>
        ) : null}

        {!editing ? (
          <Button
            label="Ubah profil & target"
            icon="create-outline"
            variant="secondary"
            onPress={() => setEditing(true)}
            testID="profil-edit-open"
          />
        ) : null}
      </Card>

      {editing ? (
        <Card style={styles.card}>
          <View style={styles.copy}>
            <AppText variant="label" style={[styles.cardLabel, { color: tokens.accentPrimary }]}>
              Edit profil
            </AppText>
            <AppText variant="body" style={{ color: tokens.textSecondary }}>
              Ubah data tubuh, target, dan program latihan.
            </AppText>
          </View>
          <ProfileForm
            initialValues={profile}
            submitLabel="Simpan perubahan"
            onSubmit={handleProfileSubmit}
            onCancel={() => setEditing(false)}
            onScrollToY={(y) => scrollRef.current?.scrollTo({ y, animated: true })}
            testID="profil-form"
          />
        </Card>
      ) : null}

      <Card style={styles.card}>
        <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
          Tema aplikasi
        </AppText>
        <View style={styles.themeRow}>
          {THEME_OPTIONS.map((option) => (
            <Button
              key={option.mode}
              label={option.label}
              variant={mode === option.mode ? 'primary' : 'secondary'}
              onPress={() => setMode(option.mode)}
              style={styles.themeButton}
              textStyle={styles.themeButtonText}
              testID={`theme-${option.mode}`}
            />
          ))}
        </View>
      </Card>

      <Card style={styles.compactCard}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: rulesExpanded }}
          onPress={() => setRulesExpanded((prev) => !prev)}
          style={styles.cardHeader}
          testID="profil-rules-toggle"
        >
          <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
            Aturan poin & streak
          </AppText>
          <AppIcon
            name={rulesExpanded ? 'chevron-up' : 'chevron-down'}
            size={18}
            color={tokens.textSecondary}
          />
        </Pressable>

        {rulesExpanded ? (
          <View style={styles.rulesBody}>
            {POINT_RULES.map((rule) => (
              <View key={rule} style={styles.ruleRow}>
                <AppIcon name="add-circle-outline" size={16} color={tokens.accentPrimary} />
                <AppText style={[styles.ruleText, { color: tokens.textSecondary }]}>
                  {rule}
                </AppText>
              </View>
            ))}
            <View style={[styles.ruleDivider, { backgroundColor: tokens.borderSubtle }]} />
            {STREAK_RULES.map((rule) => (
              <View key={rule} style={styles.ruleRow}>
                <AppIcon name="flame-outline" size={16} color={tokens.accentSecondary} />
                <AppText style={[styles.ruleText, { color: tokens.textSecondary }]}>
                  {rule}
                </AppText>
              </View>
            ))}
          </View>
        ) : null}
      </Card>

      <View style={styles.resetWrap}>
        {!confirmReset ? (
          <Button
            label="Reset semua data"
            icon="trash-outline"
            variant="danger"
            onPress={() => setConfirmReset(true)}
            testID="profil-reset-open"
          />
        ) : (
          <Card tone="danger" style={styles.confirmBox}>
            <AppText variant="bodyStrong" style={{ color: tokens.accentDanger }}>
              Yakin menghapus seluruh profil, riwayat, poin, medali, dan streak?
            </AppText>
            <View style={styles.confirmActions}>
              <Button
                label="Batal"
                variant="secondary"
                onPress={() => setConfirmReset(false)}
                style={styles.confirmButton}
                testID="profil-reset-cancel"
              />
              <Button
                label="Ya, hapus"
                variant="danger"
                onPress={() => {
                  setConfirmReset(false);
                  resetAllStores();
                }}
                style={styles.confirmButton}
                testID="profil-reset-confirm"
              />
            </View>
          </Card>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  compactCard: {
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  card: {
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 40,
  },
  copy: {
    flex: 1,
    gap: spacing.xxs,
  },
  cardLabel: {
    fontSize: 11,
  },
  inlineLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  statRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  statItem: {
    flex: 1,
  },
  bmiBox: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  bmiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  metaList: {
    gap: spacing.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  metaLabel: {
    fontSize: 12,
    lineHeight: 18,
    flexShrink: 1,
  },
  metaValue: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'right',
    flexShrink: 1,
    maxWidth: '62%',
  },
  disclaimer: {
    fontSize: 11,
    lineHeight: 16,
  },
  themeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  themeButton: {
    flex: 1,
    paddingHorizontal: spacing.xs,
  },
  themeButtonText: {
    fontSize: 13,
  },
  rulesBody: {
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  ruleText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  ruleDivider: {
    height: 1,
  },
  resetWrap: {
    paddingTop: spacing.xs,
  },
  confirmBox: {
    gap: spacing.sm,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  confirmButton: {
    flex: 1,
  },
});
