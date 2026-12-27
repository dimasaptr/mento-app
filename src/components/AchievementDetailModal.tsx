import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { fonts, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import {
  TIER_LABELS,
  formatAchievementProgress,
  type CollectionMedal,
} from '@/lib/collection';
import { formatAngka, formatTanggal } from '@/lib/format';

import { AchievementMedal } from './AchievementMedal';
import { AppIcon } from './AppIcon';
import { AppText } from './AppText';
import { Button } from './Button';
import { ProgressBar } from './ProgressBar';

export interface AchievementDetailModalProps {
  medal?: CollectionMedal;
  activeGelar?: string;
  onClose: () => void;
  onUseGelar: (gelar: string) => void;
}

export function AchievementDetailModal({
  medal,
  activeGelar,
  onClose,
  onUseGelar,
}: AchievementDetailModalProps) {
  const { tokens } = useTheme();

  if (medal === undefined) {
    return null;
  }

  const { achievement, unlocked, unlockedAt, progress } = medal;
  const tierColor =
    achievement.tier === 'gold'
      ? tokens.tierGold
      : achievement.tier === 'silver'
        ? tokens.tierSilver
        : tokens.tierBronze;
  const accentColor = unlocked ? tierColor : tokens.textSecondary;
  const gelar = achievement.gelar;
  const isActive = gelar !== undefined && activeGelar === gelar;
  const remaining = Math.max(
    0,
    Math.ceil(achievement.target - progress.current),
  );

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup detail medali"
          onPress={onClose}
          testID="pencapaian-detail-backdrop"
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: unlocked ? tierColor : tokens.borderSubtle,
            },
          ]}
          testID="pencapaian-detail-modal"
        >
          <View style={styles.header}>
            <AppText
              variant="label"
              style={[styles.eyebrow, { color: tokens.accentSecondary }]}
            >
              Detail medali
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup detail medali"
              onPress={onClose}
              testID="pencapaian-detail-close"
              style={({ pressed }) => [
                styles.closeButton,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tokens.borderSubtle,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <AppIcon name="close" size={20} color={tokens.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.body}
            showsVerticalScrollIndicator={false}
          >
            <View
              style={[
                styles.medalStage,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: unlocked ? tierColor : tokens.borderSubtle,
                },
              ]}
            >
              <AchievementMedal
                tier={achievement.tier}
                unlocked={unlocked}
                size={96}
                testID={`pencapaian-detail-medal-${achievement.tier}`}
              />
            </View>

            <AppText
              variant="label"
              style={[styles.tier, { color: accentColor }]}
              testID="pencapaian-detail-tier"
            >
              Medali {TIER_LABELS[achievement.tier]}
            </AppText>
            <AppText
              variant="display"
              style={[styles.title, { color: tokens.textPrimary }]}
              testID="pencapaian-detail-title"
            >
              {achievement.judul}
            </AppText>
            <AppText
              style={[styles.description, { color: tokens.textSecondary }]}
              testID="pencapaian-detail-desc"
            >
              {achievement.deskripsi}
            </AppText>

            <View style={styles.infoRow}>
              <View
                style={[
                  styles.infoBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  style={[
                    styles.infoLabel,
                    { color: tokens.textSecondary },
                  ]}
                >
                  Bonus poin
                </AppText>
                <AppText
                  variant="metric"
                  numeric
                  style={[styles.infoValue, { color: tokens.accentPrimary }]}
                  testID="pencapaian-detail-bonus"
                >
                  Medali koleksi
                </AppText>
              </View>
              <View
                style={[
                  styles.infoBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  style={[
                    styles.infoLabel,
                    { color: tokens.textSecondary },
                  ]}
                >
                  Status
                </AppText>
                <AppText
                  variant="metric"
                  style={[styles.infoValue, { color: accentColor }]}
                  testID="pencapaian-detail-status"
                >
                  {unlocked ? 'Terbuka' : 'Terkunci'}
                </AppText>
              </View>
            </View>

            {unlocked ? (
              <View
                style={[
                  styles.statusBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tierColor,
                  },
                ]}
              >
                <AppIcon
                  name="checkmark-circle"
                  size={22}
                  color={tierColor}
                />
                <View style={styles.statusCopy}>
                  <AppText
                    variant="label"
                    style={[
                      styles.statusLabel,
                      { color: tokens.textSecondary },
                    ]}
                  >
                    Tanggal terbuka
                  </AppText>
                  <AppText
                    variant="bodyStrong"
                    numeric
                    style={[styles.statusValue, { color: tokens.textPrimary }]}
                    testID="pencapaian-detail-date"
                  >
                    {unlockedAt !== undefined
                      ? formatTanggal(unlockedAt)
                      : 'Tanggal tidak tercatat'}
                  </AppText>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.progressBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <View style={styles.progressHeader}>
                  <AppText
                    variant="bodyStrong"
                    style={{ color: tokens.textPrimary }}
                  >
                    Progres menuju medali
                  </AppText>
                  <AppText
                    variant="bodyStrong"
                    numeric
                    style={{ color: tokens.textSecondary }}
                    testID="pencapaian-detail-progress-text"
                  >
                    {formatAchievementProgress(progress)}
                  </AppText>
                </View>
                <ProgressBar
                  value={progress.current}
                  max={progress.target}
                  color={accentColor}
                  height={8}
                  accessibilityLabel={`Progres ${achievement.judul}`}
                  testID="pencapaian-detail-progress"
                />
                <AppText
                  numeric
                  style={[styles.helper, { color: tokens.textSecondary }]}
                  testID="pencapaian-detail-remaining"
                >
                  {remaining > 0
                    ? `Kurang ${formatAngka(remaining)} lagi untuk membuka medali ini.`
                    : 'Target sudah tercapai. Selesaikan sesi untuk mengunci medali ini.'}
                </AppText>
              </View>
            )}

            {gelar !== undefined ? (
              <View
                style={[
                  styles.gelarBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: unlocked
                      ? tokens.accentSecondary
                      : tokens.borderSubtle,
                  },
                ]}
              >
                <View style={styles.gelarHeader}>
                  <View
                    style={[
                      styles.gelarIcon,
                      {
                        backgroundColor: tokens.bgSurface,
                        borderColor: tokens.borderSubtle,
                      },
                    ]}
                  >
                    <AppIcon
                      name="ribbon-outline"
                      size={18}
                      color={
                        unlocked ? tokens.accentSecondary : tokens.textSecondary
                      }
                    />
                  </View>
                  <View style={styles.gelarCopy}>
                    <AppText
                      variant="label"
                      style={[
                        styles.gelarLabel,
                        { color: tokens.textSecondary },
                      ]}
                    >
                      Gelar eksklusif
                    </AppText>
                    <AppText
                      variant="bodyStrong"
                      style={[
                        styles.gelarName,
                        {
                          color: unlocked
                            ? tokens.textPrimary
                            : tokens.textSecondary,
                        },
                      ]}
                      testID="pencapaian-detail-gelar"
                    >
                      {gelar}
                    </AppText>
                  </View>
                </View>
                <Button
                  label={
                    !unlocked
                      ? 'Gelar Terkunci'
                      : isActive
                        ? 'Gelar Aktif'
                        : 'Pakai gelar Ini'
                  }
                  icon={
                    !unlocked
                      ? 'lock-closed'
                      : isActive
                        ? 'checkmark-circle'
                        : 'ribbon-outline'
                  }
                  variant={unlocked && !isActive ? 'primary' : 'secondary'}
                  disabled={!unlocked || isActive}
                  onPress={() => onUseGelar(gelar)}
                  fullWidth
                  testID="pencapaian-detail-pakai-gelar"
                />
                <AppText
                  style={[styles.helper, { color: tokens.textSecondary }]}
                  testID="pencapaian-detail-gelar-note"
                >
                  {!unlocked
                    ? 'Gelar ini terbuka setelah medali berhasil diraih.'
                    : isActive
                      ? 'Gelar ini sedang tampil di Home dan Profil.'
                      : 'Pilih untuk menampilkan gelar ini di Home dan Profil.'}
                </AppText>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <Button
              label="Tutup"
              variant="secondary"
              onPress={onClose}
              fullWidth
              testID="pencapaian-detail-close-bottom"
            />
          </View>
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
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
  },
  card: {
    width: '100%',
    maxWidth: 400,
    maxHeight: '92%',
    overflow: 'hidden',
    borderWidth: 2,
    borderRadius: radius.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingLeft: spacing.xl,
    paddingRight: spacing.md,
    paddingVertical: spacing.md,
  },
  eyebrow: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  scroll: {
    flexGrow: 0,
  },
  body: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
  },
  medalStage: {
    width: 124,
    height: 124,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  tier: {
    fontSize: 12,
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  title: {
    fontSize: 28,
    lineHeight: 32,
    textAlign: 'center',
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignSelf: 'stretch',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  infoBox: {
    flexGrow: 1,
    maxWidth: '100%',
    gap: spacing.xxs,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  infoLabel: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  infoValue: {
    fontSize: 19,
    lineHeight: 24,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'stretch',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1.5,
    borderRadius: radius.sm,
  },
  statusCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  statusLabel: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  statusValue: {
    fontSize: 13,
    lineHeight: 18,
  },
  progressBox: {
    alignSelf: 'stretch',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  gelarBox: {
    alignSelf: 'stretch',
    gap: spacing.sm,
    marginTop: spacing.xs,
    padding: spacing.md,
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  gelarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  gelarIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  gelarCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  gelarLabel: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  gelarName: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    lineHeight: 21,
  },
  helper: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
