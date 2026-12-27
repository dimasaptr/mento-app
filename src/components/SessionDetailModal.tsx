import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { fonts, radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import type { SessionDetail } from '@/lib/history';

import { AppIcon, type AppIconName } from './AppIcon';
import { ExerciseIcon } from '@/components/ExerciseIcon';
import { AppText } from './AppText';
import { Button } from './Button';

export interface SessionDetailModalProps {
  detail?: SessionDetail;
  onClose: () => void;
}

export function SessionDetailModal({
  detail,
  onClose,
}: SessionDetailModalProps) {
  const { tokens } = useTheme();

  if (detail === undefined) {
    return null;
  }

  const recovery = detail.recovery;
  const recoveryColor =
    recovery?.status === 'normal'
      ? tokens.accentPrimary
      : recovery?.status === 'variasi'
        ? tokens.accentSecondary
        : tokens.tierGold;
  const recoveryIcon: AppIconName =
    recovery?.status === 'normal'
      ? 'checkmark-circle-outline'
      : recovery?.status === 'variasi'
        ? 'walk-outline'
        : 'hourglass-outline';
  const categoryText =
    detail.categoryLabel !== undefined
      ? `${detail.categoryLabel} · ${detail.modeLabel}`
      : detail.modeLabel;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tutup detail sesi"
          onPress={onClose}
          testID="riwayat-detail-backdrop"
          style={StyleSheet.absoluteFill}
        />
        <View
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tokens.borderSubtle,
            },
          ]}
          testID="riwayat-detail-modal"
        >
          <View style={styles.header}>
            <AppText
              variant="label"
              style={[styles.eyebrow, { color: tokens.accentPrimary }]}
            >
              Detail sesi
            </AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup detail sesi"
              onPress={onClose}
              testID="riwayat-detail-close"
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
                styles.heroBox,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.heroIcon,
                  {
                    backgroundColor: tokens.bgSurface,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <ExerciseIcon
                  id={detail.session.exerciseId}
                  fallback={detail.exerciseIkon}
                  size={26}
                  color={tokens.accentPrimary}
                />
              </View>
              <View style={styles.heroCopy}>
                <AppText
                  variant="display"
                  style={[styles.title, { color: tokens.textPrimary }]}
                  testID="riwayat-detail-title"
                >
                  {detail.exerciseName}
                </AppText>
                <AppText
                  style={[styles.helper, { color: tokens.textSecondary }]}
                  testID="riwayat-detail-category"
                >
                  {categoryText}
                </AppText>
                <View style={styles.metaRow}>
                  <AppIcon
                    name="calendar-outline"
                    size={13}
                    color={tokens.textSecondary}
                  />
                  <AppText
                    numeric
                    style={[styles.metaText, { color: tokens.textPrimary }]}
                    testID="riwayat-detail-datetime"
                  >
                    {detail.dateTimeLabel}
                  </AppText>
                </View>
                <View style={styles.metaRow}>
                  <AppIcon
                    name="time-outline"
                    size={13}
                    color={tokens.textSecondary}
                  />
                  <AppText
                    numeric
                    style={[styles.metaText, { color: tokens.textSecondary }]}
                    testID="riwayat-detail-time"
                  >
                    {detail.timeRangeLabel}
                  </AppText>
                </View>
              </View>
            </View>

            <View style={styles.metricsRow}>
              <View
                style={[
                  styles.metricBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  style={[styles.metricLabel, { color: tokens.textSecondary }]}
                >
                  Durasi
                </AppText>
                <AppText
                  variant="metric"
                  numeric
                  style={[styles.metricValue, { color: tokens.accentPrimary }]}
                  testID="riwayat-detail-duration"
                >
                  {detail.durationLabel}
                </AppText>
              </View>
              <View
                style={[
                  styles.metricBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  style={[styles.metricLabel, { color: tokens.textSecondary }]}
                >
                  Kalori
                </AppText>
                <AppText
                  variant="metric"
                  numeric
                  style={[styles.metricValue, { color: tokens.accentSecondary }]}
                  testID="riwayat-detail-calories"
                >
                  {detail.caloriesLabel}
                </AppText>
              </View>
              <View
                style={[
                  styles.metricBox,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.borderSubtle,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  style={[styles.metricLabel, { color: tokens.textSecondary }]}
                >
                  Poin
                </AppText>
                <AppText
                  variant="metric"
                  numeric
                  style={[styles.metricValue, { color: tokens.textPrimary }]}
                  testID="riwayat-detail-points"
                >
                  {detail.pointsLabel}
                </AppText>
              </View>
            </View>

            <View style={styles.section}>
              <AppText
                variant="label"
                style={[styles.sectionLabel, { color: tokens.accentSecondary }]}
              >
                Rincian poin
              </AppText>
              {detail.pointLines.length > 0 ? (
                <View style={styles.pointList}>
                  {detail.pointLines.map((line, index) => (
                    <View
                      key={line.id}
                      style={[
                        styles.pointRow,
                        {
                          backgroundColor: tokens.bgPrimary,
                          borderColor: tokens.borderSubtle,
                        },
                      ]}
                      testID={`riwayat-detail-point-line-${index}`}
                    >
                      <View
                        style={[
                          styles.pointDot,
                          { backgroundColor: tokens.accentSecondary },
                        ]}
                      />
                      <AppText
                        numberOfLines={2}
                        style={[styles.pointTitle, { color: tokens.textPrimary }]}
                        testID={`riwayat-detail-point-title-${index}`}
                      >
                        {line.title}
                      </AppText>
                      <AppText
                        variant="bodyStrong"
                        numeric
                        style={[styles.pointAmount, { color: tokens.accentPrimary }]}
                        testID={`riwayat-detail-point-amount-${index}`}
                      >
                        {line.amountLabel}
                      </AppText>
                    </View>
                  ))}
                </View>
              ) : (
                <View
                  style={[
                    styles.noteBox,
                    {
                      backgroundColor: tokens.bgPrimary,
                      borderColor: tokens.borderSubtle,
                    },
                  ]}
                  testID="riwayat-detail-points-empty"
                >
                  <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
                    Sesi tercatat tanpa tambahan poin. Setiap 5 menit akumulasi latihan harian menghasilkan 1 poin.
                  </AppText>
                </View>
              )}
            </View>

            <View style={styles.section}>
              <AppText
                variant="label"
                style={[styles.sectionLabel, { color: tokens.accentSecondary }]}
              >
                Saran pemulihan saat ini
              </AppText>
              {recovery !== undefined ? (
                <View
                  style={[
                    styles.recoveryBox,
                    {
                      backgroundColor: tokens.bgPrimary,
                      borderColor: recoveryColor,
                    },
                  ]}
                  testID="riwayat-detail-recovery"
                >
                  <View style={styles.recoveryHeader}>
                    <View style={styles.recoveryTitleRow}>
                      <AppIcon
                        name={recoveryIcon}
                        size={18}
                        color={recoveryColor}
                      />
                      <AppText
                        variant="label"
                        style={[
                          styles.recoveryPill,
                          {
                            color: recoveryColor,
                            backgroundColor: tokens.bgSurface,
                            borderColor: recoveryColor,
                          },
                        ]}
                        testID="riwayat-detail-recovery-status"
                      >
                        {recovery.statusLabel}
                      </AppText>
                    </View>
                    <AppText
                      variant="label"
                      numeric
                      style={[
                        styles.recoveryHours,
                        { color: tokens.textSecondary },
                      ]}
                      testID="riwayat-detail-recovery-score"
                    >
                      Beban 24 jam · {recovery.score}
                    </AppText>
                  </View>
                  <View style={styles.tipList}>
                    {recovery.tips.map((tip, index) => (
                      <View
                        key={`tip-${index}`}
                        style={styles.tipRow}
                        testID={`riwayat-detail-tip-${index}`}
                      >
                        <AppIcon
                          name="ellipse"
                          size={5}
                          color={tokens.textSecondary}
                          style={styles.tipBullet}
                        />
                        <AppText
                          style={[
                            styles.tipText,
                            { color: tokens.textSecondary },
                          ]}
                        >
                          {tip}
                        </AppText>
                      </View>
                    ))}
                  </View>
                </View>
              ) : (
                <View
                  style={[
                    styles.noteBox,
                    {
                      backgroundColor: tokens.bgPrimary,
                      borderColor: tokens.borderSubtle,
                    },
                  ]}
                  testID="riwayat-detail-recovery-empty"
                >
                  <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
                    Saran pemulihan saat ini belum tersedia untuk olahraga ini.
                  </AppText>
                </View>
              )}
            </View>

            {detail.note !== undefined || detail.tags.length > 0 ? (
              <View style={styles.section}>
                <AppText
                  variant="label"
                  style={[styles.sectionLabel, { color: tokens.accentSecondary }]}
                >
                  Catatan dan tag
                </AppText>
                <View
                  style={[
                    styles.noteCard,
                    {
                      backgroundColor: tokens.bgPrimary,
                      borderColor: tokens.borderSubtle,
                    },
                  ]}
                  testID="riwayat-detail-notes"
                >
                  {detail.note !== undefined ? (
                    <>
                      <AppText
                        variant="label"
                        style={[styles.noteLabel, { color: tokens.textSecondary }]}
                      >
                        Catatan
                      </AppText>
                      <AppText
                        style={[styles.noteText, { color: tokens.textPrimary }]}
                        testID="riwayat-detail-note"
                      >
                        {detail.note}
                      </AppText>
                    </>
                  ) : null}
                  {detail.tags.length > 0 ? (
                    <>
                      <AppText
                        variant="label"
                        style={[styles.noteLabel, { color: tokens.textSecondary }]}
                      >
                        Tag
                      </AppText>
                      <View style={styles.tagsRow} testID="riwayat-detail-tags">
                        {detail.tags.map((tag, index) => (
                          <View
                            key={`${tag}-${index}`}
                            style={[
                              styles.tagChip,
                              {
                                backgroundColor: tokens.bgSurface,
                                borderColor: tokens.borderSubtle,
                              },
                            ]}
                            testID={`riwayat-detail-tag-${index}`}
                          >
                            <AppText
                              style={[styles.tagText, { color: tokens.textSecondary }]}
                            >
                              #{tag}
                            </AppText>
                          </View>
                        ))}
                      </View>
                    </>
                  ) : null}
                </View>
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <Button
              label="Tutup"
              variant="secondary"
              onPress={onClose}
              fullWidth
              testID="riwayat-detail-close-bottom"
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
    padding: spacing.md,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '94%',
    overflow: 'hidden',
    borderWidth: 2,
    borderRadius: radius.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
    paddingVertical: spacing.md,
  },
  eyebrow: {
    fontSize: 11,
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
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  heroBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  heroIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  title: {
    fontSize: 22,
    lineHeight: 27,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaText: {
    flexShrink: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metricBox: {
    flexGrow: 1,
    maxWidth: '100%',
    gap: spacing.xxs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  metricLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  metricValue: {
    fontSize: 19,
    lineHeight: 23,
  },
  section: {
    gap: spacing.sm,
  },
  sectionLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  pointList: {
    gap: spacing.xs,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  pointDot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
  },
  pointTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 12.5,
    lineHeight: 18,
  },
  pointAmount: {
    flexShrink: 0,
    fontSize: 12.5,
  },
  noteBox: {
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  recoveryBox: {
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  recoveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  recoveryTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: spacing.xs,
  },
  recoveryPill: {
    fontSize: 11,
    letterSpacing: 0.2,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  recoveryHours: {
    fontSize: 11,
    letterSpacing: 0.2,
    textTransform: 'none',
  },
  recoveryTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recoveryTimeCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  recoveryTimeLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
    textTransform: 'none',
  },
  recoveryTimeValue: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
  },
  tipList: {
    gap: 5,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  tipBullet: {
    marginTop: 6,
  },
  tipText: {
    flex: 1,
    minWidth: 0,
    fontSize: 11.5,
    lineHeight: 17,
  },
  noteCard: {
    gap: spacing.xs,
    padding: spacing.md,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  noteLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  noteText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tagChip: {
    maxWidth: '100%',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  tagText: {
    fontSize: 11,
    lineHeight: 15,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
  },
});
