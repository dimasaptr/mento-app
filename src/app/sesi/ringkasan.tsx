import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AchievementMedalModal } from '@/components/AchievementMedalModal';
import { AppIcon, type AppIconName } from '@/components/AppIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ExerciseIcon } from '@/components/ExerciseIcon';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { buildStoredSessionSummary } from '@/lib/finalize';
import {
  formatAngka,
  formatMenitDetik,
  formatTanggalJam,
} from '@/lib/format';
import { useAchievementStore } from '@/store/achievementStore';
import { useLastFinalizeStore } from '@/store/lastFinalizeStore';
import { useProfileStore } from '@/store/profileStore';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';
import { RECOVERY_LABELS } from '@/lib/recovery';
import { dateKey } from '@/lib/streak';

interface PointRowProps {
  icon: AppIconName;
  label: string;
  hint?: string;
  value: string;
  valueTestID?: string;
  rowTestID?: string;
  valueColor?: string;
}

function PointRow({
  icon,
  label,
  hint,
  value,
  valueTestID,
  rowTestID,
  valueColor,
}: PointRowProps) {
  const { tokens } = useTheme();

  return (
    <View style={styles.pointRow} testID={rowTestID}>
      <View
        style={[
          styles.rowIcon,
          {
            backgroundColor: tokens.bgPrimary,
            borderColor: tokens.borderSubtle,
          },
        ]}
      >
        <AppIcon name={icon} size={15} color={tokens.accentSecondary} />
      </View>
      <View style={styles.rowCopy}>
        <AppText
          variant="bodyStrong"
          style={[styles.rowLabel, { color: tokens.textPrimary }]}
        >
          {label}
        </AppText>
        {hint !== undefined ? (
          <AppText
            style={[styles.rowHint, { color: tokens.textSecondary }]}
          >
            {hint}
          </AppText>
        ) : null}
      </View>
      <AppText
        testID={valueTestID}
        variant="bodyStrong"
        numeric
        style={[
          styles.rowValue,
          { color: valueColor ?? tokens.accentPrimary },
        ]}
      >
        {value}
      </AppText>
    </View>
  );
}

export default function SessionSummaryScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const sessionId = typeof params.sessionId === 'string' ? params.sessionId : '';
  const [pointsExpanded, setPointsExpanded] = useState(true);

  const latest = useLastFinalizeStore((state) => state.latest);
  const markAchievementsSeen = useLastFinalizeStore(
    (state) => state.markAchievementsSeen,
  );
  const beratKg = useProfileStore((state) => state.beratKg);
  const sessions = useSessionStore((state) => state.sessions);
  const saldo = useProgressStore((state) => state.saldo);
  const ledger = useProgressStore((state) => state.ledger);
  const awardedKeys = useProgressStore((state) => state.awardedKeys);
  const graceUntil = useProgressStore((state) => state.graceUntil);
  const unlocked = useAchievementStore((state) => state.unlocked);

  let summary =
    latest !== null && (sessionId.length === 0 || latest.session.id === sessionId)
      ? latest
      : undefined;

  if (summary === undefined && sessionId.length > 0) {
    const storedSession = sessions.find((session) => session.id === sessionId);
    if (storedSession !== undefined) {
      summary = buildStoredSessionSummary(storedSession, {
        beratKg,
        sessions,
        saldo,
        ledger,
        awardedKeys,
        unlocked,
        graceUntil,
      });
    }
  }

  function goHome(): void {
    router.replace('/');
  }

  if (summary === undefined) {
    return (
      <Screen testID="screen-ringkasan">
        <PageHeader
          title="Ringkasan"
          subtitle="Sesi yang selesai akan tampil di sini."
          onBack={goHome}
        />
        <EmptyState
          icon="document-text-outline"
          title="Ringkasan tidak ditemukan"
          description="Sesi ini belum tersimpan atau sudah dihapus. Kembali ke Home untuk memulai latihan."
          actionLabel="Ke Home"
          actionTestID="ringkasan-home"
          onAction={goHome}
          testID="ringkasan-empty"
        />
      </Screen>
    );
  }

  const { session, exercise, points, recovery, newAchievements } = summary;
  const modeLabel = session.mode === 'manual' ? 'Manual' : 'Timer';
  const hasNote = session.catatan !== undefined && session.catatan.length > 0;
  const tags = session.tags ?? [];
  const recoveryColor =
    recovery.status === 'normal'
      ? tokens.accentPrimary
      : recovery.status === 'variasi'
        ? tokens.accentSecondary
        : tokens.accentDanger;

  return (
    <>
      <Screen testID="screen-ringkasan">
        <PageHeader
          title="Latihan tersimpan"
          onBack={goHome}
          backLabel="Home"
        />

        <Card style={styles.heroCard} testID="ringkasan-hero">
          <View style={styles.heroTop}>
            <View
              style={[
                styles.heroIcon,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tokens.accentPrimary,
                },
              ]}
            >
              <ExerciseIcon
                id={exercise.id}
                fallback={exercise.ikon}
                size={30}
                color={tokens.accentPrimary}
              />
            </View>
            <View style={styles.heroCopy}>
              <AppText
                variant="display"
                style={[styles.heroTitle, { color: tokens.textPrimary }]}
              >
                {exercise.nama}{session.subOption ? ` · ${session.subOption}` : ''}
              </AppText>
              <AppText style={[styles.helper, { color: tokens.textSecondary }]}>
                {formatTanggalJam(session.endedAt)}
              </AppText>
            </View>
          </View>

          <View style={styles.pillRow}>
            <View
              testID="ringkasan-mode"
              style={[
                styles.modePill,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              <AppIcon
                name={session.mode === 'manual' ? 'create-outline' : 'timer-outline'}
                size={13}
                color={tokens.accentSecondary}
              />
              <AppText
                variant="label"
                style={[styles.modeText, { color: tokens.accentSecondary }]}
              >
                {modeLabel}
              </AppText>
            </View>
          </View>

          <View style={styles.metricRow}>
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
                testID="ringkasan-duration"
                variant="metric"
                numeric
                style={[styles.metricValue, { color: tokens.textPrimary }]}
              >
                {formatMenitDetik(session.durationSeconds)}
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
                testID="ringkasan-calories"
                variant="metric"
                numeric
                style={[styles.metricValue, { color: tokens.accentPrimary }]}
              >
                {formatAngka(session.calories)} kkal
              </AppText>
            </View>
          </View>

          {hasNote ? (
            <View
              testID="ringkasan-catatan"
              style={[
                styles.noteBox,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tokens.borderSubtle,
                },
              ]}
            >
              <AppText
                variant="label"
                style={[styles.noteLabel, { color: tokens.textSecondary }]}
              >
                Catatan
              </AppText>
              <AppText style={[styles.noteText, { color: tokens.textPrimary }]}>
                {session.catatan}
              </AppText>
            </View>
          ) : null}

          {tags.length > 0 ? (
            <View testID="ringkasan-tags" style={styles.tagsRow}>
              {tags.map((tag) => (
                <View
                  key={tag}
                  testID={`ringkasan-tag-${tag}`}
                  style={[
                    styles.tag,
                    {
                      backgroundColor: tokens.bgPrimary,
                      borderColor: tokens.borderSubtle,
                    },
                  ]}
                >
                  <AppText
                    variant="label"
                    style={[styles.tagText, { color: tokens.textSecondary }]}
                  >
                    #{tag}
                  </AppText>
                </View>
              ))}
            </View>
          ) : null}
        </Card>

        <Card style={styles.pointsCard} testID="ringkasan-points">
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: pointsExpanded }}
            onPress={() => setPointsExpanded((prev) => !prev)}
            style={styles.totalRow}
            testID="ringkasan-points-toggle"
          >
            <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
              Rincian poin
            </AppText>
            <AppIcon
              name={pointsExpanded ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={tokens.textSecondary}
            />
          </Pressable>

          {pointsExpanded ? <>
          <PointRow
            icon="flash-outline"
            label="Poin dasar"
            hint="1 poin per 5 menit latihan hari ini"
            value={`+${formatAngka(points.base)}`}
            rowTestID="ringkasan-points-base-row"
            valueTestID="ringkasan-points-base"
          />
          <PointRow
            icon="sunny-outline"
            label="Bonus harian"
            hint="Setelah 10 menit latihan hari ini"
            value={`+${formatAngka(points.daily)}`}
            rowTestID="ringkasan-points-daily-row"
            valueTestID="ringkasan-points-daily"
          />
          <PointRow
            icon="calendar-outline"
            label="Bonus mingguan"
            hint="Menembus 150 menit dalam seminggu"
            value={`+${formatAngka(points.weekly)}`}
            rowTestID="ringkasan-points-weekly-row"
            valueTestID="ringkasan-points-weekly"
          />
          {points.achievements.map((item) => (
            <PointRow
              key={item.achievement.id}
              icon="medal-outline"
              label={item.achievement.judul}
              hint="Bonus medali baru"
              value={`+${formatAngka(item.points)}`}
              rowTestID={`ringkasan-ach-${item.achievement.id}`}
              valueTestID={`ringkasan-ach-points-${item.achievement.id}`}
            />
          ))}

          <View
            style={[styles.divider, { backgroundColor: tokens.borderSubtle }]}
          />
          </> : null}

          <View style={styles.totalRow}>
            <AppText
              variant="bodyStrong"
              style={{ color: tokens.textPrimary }}
            >
              Total poin sesi
            </AppText>
            <AppText
              testID="ringkasan-points-total"
              variant="metric"
              numeric
              style={[styles.totalValue, { color: tokens.accentPrimary }]}
            >
              +{formatAngka(points.total)}
            </AppText>
          </View>
          <View style={styles.balanceRow}>
            <AppText style={[styles.balanceLabel, { color: tokens.textSecondary }]}>
              Saldo akhir
            </AppText>
            <AppText
              testID="ringkasan-balance"
              variant="bodyStrong"
              numeric
              style={[styles.balanceValue, { color: tokens.textPrimary }]}
            >
              {formatAngka(summary.balanceAfter)} poin
            </AppText>
          </View>
          {points.total === 0 ? (() => {
            const sessionDay = dateKey(session.endedAt);
            const todaySeconds = sessions.reduce((total, item) =>
              dateKey(item.endedAt) === sessionDay ? total + Math.max(0, item.durationSeconds) : total, 0);
            const nextStepSeconds = 300 - (todaySeconds % 300);
            const nextMinutes = Math.max(1, Math.ceil(nextStepSeconds / 60));
            return (
              <AppText
                testID="ringkasan-points-zero-note"
                style={[styles.helper, { color: tokens.textSecondary }]}
              >
                Sesi tersimpan tanpa tambahan poin. Tambah {formatAngka(nextMinutes)} menit lagi hari ini untuk mendapatkan +1 poin.
              </AppText>
            );
          })() : null}
        </Card>

        <Card style={styles.recoveryCard} testID="ringkasan-recovery">
          <View style={styles.recoveryHeader}>
            <View
              style={[
                styles.recoveryIcon,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: recoveryColor,
                },
              ]}
            >
              <AppIcon name="heart-outline" size={20} color={recoveryColor} />
            </View>
            <View style={styles.copy}>
              <AppText
                variant="label"
                style={[styles.cardLabel, { color: recoveryColor }]}
              >
                Saran pemulihan
              </AppText>
              <AppText
                testID="ringkasan-recovery-status"
                variant="bodyStrong"
                style={{ color: tokens.textPrimary }}
              >
                {RECOVERY_LABELS[recovery.status]}
              </AppText>
            </View>
          </View>

          <AppText style={{ color: tokens.textSecondary }} testID="ringkasan-recovery-score">
            Beban latihan 24 jam terakhir · {recovery.score}
          </AppText>

          <View testID="ringkasan-recovery-tips" style={styles.tips}>
            {recovery.saran.map((tip, index) => (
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
                  <AppIcon name="checkmark" size={12} color={recoveryColor} />
                </View>
                <AppText
                  style={[styles.tipText, { color: tokens.textSecondary }]}
                >
                  {tip}
                </AppText>
              </View>
            ))}
          </View>
        </Card>

        <View style={styles.actions}>
          <Button
            label="Ke Home"
            icon="home"
            size="lg"
            fullWidth
            onPress={goHome}
            testID="ringkasan-home"
          />
          <Button
            label="Lihat Riwayat"
            icon="time-outline"
            variant="secondary"
            size="lg"
            fullWidth
            onPress={() => router.replace('/riwayat')}
            testID="ringkasan-riwayat"
          />
        </View>
      </Screen>

      {newAchievements.length > 0 ? (
        <AchievementMedalModal
          achievements={newAchievements}
          onDismiss={markAchievementsSeen}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    gap: spacing.md,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  heroIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  heroTitle: {
    fontSize: 23,
    lineHeight: 28,
  },
  copy: {
    gap: spacing.xs,
  },
  cardLabel: {
    fontSize: 11,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  modeText: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  metricRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  metricBox: {
    flexGrow: 1,
    maxWidth: '100%',
    gap: 2,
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
    fontSize: 27,
    lineHeight: 33,
  },
  noteBox: {
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  noteLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 19,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tag: {
    maxWidth: '100%',    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  tagText: {
    fontSize: 11,
    letterSpacing: 0.5,
  },
  pointsCard: {
    gap: spacing.sm,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rowIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  rowLabel: {
    fontSize: 14,
    lineHeight: 19,
  },
  rowHint: {
    fontSize: 11,
    lineHeight: 15,
  },
  rowValue: {
    fontSize: 17,
    lineHeight: 22,
  },
  divider: {
    width: '100%',
    height: 1,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  totalValue: {
    fontSize: 34,
    lineHeight: 38,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  balanceLabel: {
    fontSize: 13,
    lineHeight: 18,
  },
  balanceValue: {
    fontSize: 15,
    lineHeight: 20,
  },
  recoveryCard: {
    gap: spacing.sm,
  },
  recoveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recoveryIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  recoveryMetrics: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  recoveryMetric: {
    minWidth: 0,
    gap: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  recoveryMetricWide: {
    flex: 1,
  },
  tips: {
    gap: spacing.xs,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  tipIcon: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    borderWidth: 1,
    borderRadius: 11,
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
