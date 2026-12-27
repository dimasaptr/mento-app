import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';

import { AchievementDetailModal } from '@/components/AchievementDetailModal';
import { AchievementMedal } from '@/components/AchievementMedal';
import { AppIcon } from '@/components/AppIcon';
import { AppText } from '@/components/AppText';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { FilterChip } from '@/components/FilterChip';
import { PageHeader } from '@/components/PageHeader';
import { ProgressBar } from '@/components/ProgressBar';
import { Screen } from '@/components/Screen';
import { radius, spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';
import { findNearestAchievement } from '@/lib/achievements';
import {
  COLLECTION_FILTERS,
  TIER_LABELS,
  buildCollection,
  formatAchievementProgress,
  isGelarUnlocked,
  listUnlockedGelar,
  resolveGelarAktif,
  type CollectionFilter,
} from '@/lib/collection';
import { formatAngka, formatTanggalSingkat } from '@/lib/format';
import { buildAchievementStats, totalEarnedPoints } from '@/lib/stats';
import { useAchievementStore } from '@/store/achievementStore';
import { useProfileStore } from '@/store/profileStore';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';

const REFRESH_INTERVAL_MS = 30_000;

export default function PencapaianScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const [now, setNow] = useState(() => Date.now());
  const [filter, setFilter] = useState<CollectionFilter>('semua');
  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);

  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const timer = setInterval(() => setNow(Date.now()), REFRESH_INTERVAL_MS);
      return () => clearInterval(timer);
    }, []),
  );

  const sessions = useSessionStore((state) => state.sessions);
  const ledger = useProgressStore((state) => state.ledger);
  const graceUntil = useProgressStore((state) => state.graceUntil);
  const unlocked = useAchievementStore((state) => state.unlocked);
  const achievementGelar = useAchievementStore((state) => state.gelarAktif);
  const setAchievementGelar = useAchievementStore(
    (state) => state.setGelarAktif,
  );
  const profileGelar = useProfileStore((state) => state.gelarAktif);
  const setProfileGelar = useProfileStore((state) => state.setGelarAktif);

  const activeGelar = resolveGelarAktif(profileGelar, achievementGelar);
  const earnedPoints = useMemo(() => totalEarnedPoints(ledger), [ledger]);
  const stats = useMemo(
    () =>
      buildAchievementStats({
        sessions,
        now,
        graceUntil,
        totalPoints: earnedPoints,
      }),
    [sessions, now, graceUntil, earnedPoints],
  );
  const collection = useMemo(
    () => buildCollection(stats, unlocked, filter),
    [stats, unlocked, filter],
  );
  const nearestMedal = useMemo(
    () => findNearestAchievement(stats, Object.keys(unlocked)),
    [stats, unlocked],
  );
  const gelarOptions = useMemo(
    () => listUnlockedGelar(unlocked),
    [unlocked],
  );
  const selectedMedal =
    selectedId !== undefined
      ? collection.all.find((medal) => medal.achievement.id === selectedId)
      : undefined;
  const compactGrid = width < 380 || fontScale > 1.1;
  const medalSize = compactGrid ? 52 : 56;

  function handleBack(): void {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }

  function handleUseGelar(gelar: string): void {
    if (!isGelarUnlocked(gelar, unlocked)) {
      return;
    }
    setProfileGelar(gelar);
    setAchievementGelar(gelar);
  }

  let emptyTitle = 'Belum ada medali';
  let emptyDescription =
    'Selesaikan sesi latihan untuk mulai mengumpulkan medali.';
  if (filter === 'terbuka') {
    emptyTitle = 'Belum ada medali terbuka';
    emptyDescription =
      'Selesaikan sesi latihan pertamamu untuk meraih medali Langkah Pertama.';
  } else if (filter === 'terkunci') {
    emptyTitle = 'Semua medali sudah terbuka';
    emptyDescription =
      'Koleksi medali kamu sudah lengkap. Pertahankan konsistensi latihanmu!';
  }

  return (
    <Screen testID="screen-pencapaian">
      <PageHeader
        title="Pencapaian"
        onBack={handleBack}
        backTestID="pencapaian-back"
        titleTestID="pencapaian-title"
      />

      <Card style={styles.card} testID="pencapaian-summary-card">
        <View style={styles.summaryTop}>
          <View style={styles.summaryCopy}>
            <AppText
              variant="label"
              style={[styles.cardLabel, { color: tokens.accentPrimary }]}
            >
              Koleksi Medali
            </AppText>
            <View style={styles.summaryValueRow}>
              <AppText
                variant="display"
                numeric
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={[styles.summaryValue, { color: tokens.textPrimary }]}
                testID="pencapaian-summary"
              >
                {collection.summary.unlocked}/{collection.summary.total}
              </AppText>
              <AppText
                style={[styles.summaryUnit, { color: tokens.textSecondary }]}
              >
                medali terbuka
              </AppText>
            </View>
            <AppText
              style={[styles.helper, { color: tokens.textSecondary }]}
              testID="pencapaian-summary-text"
            >
              {collection.summary.locked} medali terkunci
            </AppText>
          </View>
          <View
            style={[
              styles.summaryIcon,
              {
                backgroundColor: tokens.bgPrimary,
                borderColor: tokens.tierGold,
              },
            ]}
          >
            <AppIcon name="medal-outline" size={30} color={tokens.tierGold} />
          </View>
        </View>

        <ProgressBar
          value={collection.summary.unlocked}
          max={collection.summary.total}
          color={tokens.accentPrimary}
          accessibilityLabel="Progres koleksi medali"
          testID="pencapaian-summary-progress"
        />

        <View
          style={[
            styles.activeBox,
            {
              backgroundColor: tokens.bgPrimary,
              borderColor: activeGelar !== undefined
                ? tokens.accentSecondary
                : tokens.borderSubtle,
            },
          ]}
          testID="pencapaian-active-box"
        >
          <View
            style={[
              styles.activeIcon,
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
                activeGelar !== undefined
                  ? tokens.accentSecondary
                  : tokens.textSecondary
              }
            />
          </View>
          <View style={styles.activeCopy}>
            <AppText
              variant="label"
              style={[styles.activeLabel, { color: tokens.textSecondary }]}
            >
              {activeGelar !== undefined ? 'Gelar dipakai' : 'Gelar aktif'}
            </AppText>
            <AppText
              variant="bodyStrong"
              style={[
                styles.activeValue,
                {
                  color:
                    activeGelar !== undefined
                      ? tokens.textPrimary
                      : tokens.textSecondary,
                },
              ]}
              testID="pencapaian-active-gelar"
            >
              {activeGelar ?? 'Belum ada gelar aktif'}
            </AppText>
          </View>
        </View>
        {nearestMedal ? (
          <AppText style={[styles.helper, { color: tokens.textSecondary }]} testID="pencapaian-nearest">
            Terdekat: {nearestMedal.achievement.judul} ({formatAngka(nearestMedal.progress.current)}/{formatAngka(nearestMedal.progress.target)})
          </AppText>
        ) : null}
        <AppText
          style={[styles.helper, { color: tokens.textSecondary }]}
          testID="pencapaian-gelar-hint"
        >
          {gelarOptions.length > 0
            ? `${gelarOptions.length} gelar terbuka. Buka detail medali bergelar untuk memilih gelar aktif.`
            : 'Raih medali bergelar untuk membuka pilihan gelar aktif.'}
        </AppText>
      </Card>

      <View style={styles.collectionSection}>
        <View style={styles.filterRow}>
          {COLLECTION_FILTERS.map((option) => (
            <FilterChip
              key={option.key}
              label={option.label}
              selected={filter === option.key}
              onPress={() => setFilter(option.key)}
              testID={`pencapaian-filter-${option.key}`}
            />
          ))}
        </View>

        <AppText
          style={[styles.helper, { color: tokens.textSecondary }]}
          testID="pencapaian-visible-count"
        >
          Menampilkan {collection.visible.length} dari{' '}
          {collection.summary.total} medali
        </AppText>

        {collection.visible.length === 0 ? (
          <EmptyState
            icon="medal-outline"
            title={emptyTitle}
            description={emptyDescription}
            testID="pencapaian-empty-filter"
          />
        ) : (
          <View style={styles.grid} testID="pencapaian-grid">
            {collection.visible.map((medal) => {
              const { achievement, unlocked: isUnlocked, unlockedAt, progress } =
                medal;
              const tierColor =
                achievement.tier === 'gold'
                  ? tokens.tierGold
                  : achievement.tier === 'silver'
                    ? tokens.tierSilver
                    : tokens.tierBronze;
              const borderColor = isUnlocked
                ? tierColor
                : tokens.borderSubtle;
              return (
                <Pressable
                  key={achievement.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${achievement.judul}, ${TIER_LABELS[achievement.tier]}, ${isUnlocked ? 'terbuka' : 'terkunci'}, progres ${formatAchievementProgress(progress)}`}
                  onPress={() => setSelectedId(achievement.id)}
                  testID={`pencapaian-medal-${achievement.id}`}
                  style={({ pressed }) => [
                    styles.medalCard,
                    { width: compactGrid ? '48%' : '31%' },
                    {
                      backgroundColor: tokens.bgSurface,
                      borderColor,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View style={styles.medalStage}>
                    <AchievementMedal
                      tier={achievement.tier}
                      unlocked={isUnlocked}
                      size={medalSize}
                      testID={`pencapaian-medal-svg-${achievement.id}`}
                    />
                    {!isUnlocked ? (
                      <View
                        style={[
                          styles.lockBadge,
                          {
                            backgroundColor: tokens.bgPrimary,
                            borderColor: tokens.borderSubtle,
                          },
                        ]}
                      >
                        <AppIcon
                          name="lock-closed"
                          size={10}
                          color={tokens.textSecondary}
                        />
                      </View>
                    ) : null}
                  </View>

                  <AppText
                    variant="bodyStrong"
                    style={[
                      styles.medalTitle,
                      {
                        color: isUnlocked
                          ? tokens.textPrimary
                          : tokens.textSecondary,
                      },
                    ]}
                  >
                    {achievement.judul}
                  </AppText>

                  <View
                    style={[
                      styles.tierPill,
                      {
                        backgroundColor: tokens.bgSurface,
                        borderColor,
                      },
                    ]}
                  >
                    <AppText
                      variant="label"
                      style={[
                        styles.tierText,
                        { color: isUnlocked ? tierColor : tokens.textSecondary },
                      ]}
                    >
                      {TIER_LABELS[achievement.tier]}
                    </AppText>
                  </View>

                  {isUnlocked ? (
                    <AppText
                      numeric
                      style={[
                        styles.medalMeta,
                        { color: tokens.textSecondary },
                      ]}
                      testID={`pencapaian-date-${achievement.id}`}
                    >
                      {unlockedAt !== undefined
                        ? formatTanggalSingkat(unlockedAt)
                        : 'Terbuka'}
                    </AppText>
                  ) : (
                    <View style={styles.progressWrap}>
                      <ProgressBar
                        value={progress.current}
                        max={progress.target}
                        color={tokens.textSecondary}
                        height={6}
                        accessibilityLabel={`Progres ${achievement.judul}`}
                        testID={`pencapaian-progress-bar-${achievement.id}`}
                      />
                      <AppText
                        numeric
                        style={[
                          styles.medalMeta,
                          { color: tokens.textSecondary },
                        ]}
                        testID={`pencapaian-progress-${achievement.id}`}
                      >
                        {formatAchievementProgress(progress)}
                      </AppText>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <AchievementDetailModal
        medal={selectedMedal}
        activeGelar={activeGelar}
        onClose={() => setSelectedId(undefined)}
        onUseGelar={handleUseGelar}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  cardLabel: {
    fontSize: 11,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  summaryCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  summaryValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  summaryValue: {
    fontSize: 42,
    lineHeight: 46,
  },
  summaryUnit: {
    fontSize: 12,
    lineHeight: 18,
    paddingBottom: spacing.xs,
  },
  summaryIcon: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  activeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  activeIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.sm,
  },
  activeCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  activeLabel: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  activeValue: {
    fontSize: 14,
    lineHeight: 19,
  },
  collectionSection: {
    gap: spacing.sm,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  medalCard: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 6,
    paddingVertical: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  medalStage: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBadge: {
    position: 'absolute',
    right: -4,
    bottom: -2,
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  medalTitle: {
    minHeight: 30,
    fontSize: 12,
    lineHeight: 15,
    textAlign: 'center',
  },
  tierPill: {
    marginTop: 'auto',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  tierText: {
    fontSize: 11,
    lineHeight: 10,
    letterSpacing: 0.5,
  },
  progressWrap: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 2,
  },
  medalMeta: {
    fontSize: 11,
    lineHeight: 12,
    textAlign: 'center',
  },
});
