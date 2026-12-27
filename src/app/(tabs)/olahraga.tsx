import { DIFFICULTIES, LOCATIONS, EQUIPMENT, type Difficulty, type Location, type Equipment } from '@/types/exercise';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
  type ViewStyle,
} from 'react-native';
import { useShallow } from 'zustand/react/shallow';

import { AppIcon, toAppIconName } from '@/components/AppIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { EmptyState } from '@/components/EmptyState';
import { ExerciseCard } from '@/components/ExerciseCard';
import { FilterChip } from '@/components/FilterChip';
import { PageHeader } from '@/components/PageHeader';
import { Screen } from '@/components/Screen';
import { fonts, radius, spacing } from '@/constants/theme';
import { EXERCISES, EXERCISE_CATEGORIES } from '@/data/exercises';
import { findProgramById } from '@/lib/program';
import { useTheme } from '@/hooks/useTheme';
import {
  filterExercises,
  getBibNumber,
  normalizeSearchQuery,
  type CategoryFilter,
} from '@/lib/catalog';
import { formatAngka } from '@/lib/format';
import { useProfileStore } from '@/store/profileStore';

function Options<T extends string>({ label, values, active, onChange }: {
  label: string; values: readonly T[]; active?: T; onChange: (value?: T) => void;
}) {
  const { tokens } = useTheme();
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>{label}</AppText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {values.map((value) => (
          <FilterChip key={value} label={value} selected={value === active}
            onPress={() => onChange(active === value ? undefined : value)} />
        ))}
      </View>
    </View>
  );
}

const EMPTY_TARGET_IDS: readonly string[] = [];

export default function OlahragaScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();

  const profile = useProfileStore(
    useShallow((state) => ({
      beratKg: state.beratKg,
      programId: state.programId,
      customPrograms: state.customPrograms,
    })),
  );

  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const manual = mode === 'manual';
  const [expanded, setExpanded] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [difficulty, setDifficulty] = useState<Difficulty>();
  const [location, setLocation] = useState<Location>();
  const [equipment, setEquipment] = useState<Equipment>();
  const [order, setOrder] = useState<'easy' | 'hard' | 'name'>('easy');
  const filters = [difficulty, location, equipment].filter(Boolean);
  const [searchFocused, setSearchFocused] = useState(false);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [onlyTarget, setOnlyTarget] = useState(false);

  const activeProgram = findProgramById(profile.programId, profile.customPrograms ?? []);
  const targetIds = activeProgram?.exerciseIds ?? EMPTY_TARGET_IDS;
  const showTargetFilter = activeProgram !== undefined;
  const targetActive = onlyTarget && showTargetFilter;

  const results = useMemo(
    () =>
      filterExercises(EXERCISES, {
        query, category, difficulty, location, equipment, order,
        onlyTarget: targetActive,
        targetExerciseIds: targetIds,
      }),
    [query, category, targetActive, targetIds, difficulty, location, equipment, order],
  );

  const normalizedQuery = normalizeSearchQuery(query);
  const hasFilter =
    normalizedQuery.length > 0 || category !== 'all' || targetActive || filters.length > 0 || order !== 'easy';

  const horizontalPadding = width <= 320 ? spacing.md : spacing.lg;
  const contentWidth = Math.max(
    0,
    Math.min(width, 480) - horizontalPadding * 2,
  );
  const gridGap = spacing.sm;
  const columns = contentWidth >= 320 * Math.min(1.3, fontScale) ? 2 : 1;
  const cardWidth =
    columns === 2 ? Math.floor((contentWidth - gridGap) / 2) : contentWidth;

  function resetFilters(): void {
    setQuery('');
    setCategory('all');
    setCategoryOpen(false);
    setOnlyTarget(false);
    setDifficulty(undefined);
    setLocation(undefined);
    setEquipment(undefined);
    setOrder('easy');
  }

  const activeFilterLabels = [
    category !== 'all' ? EXERCISE_CATEGORIES.find((c) => c.id === category)?.label : undefined,
    difficulty,
    location,
    equipment,
  ].filter((item): item is string => Boolean(item));

  const emptyTitle =
    normalizedQuery.length > 0
      ? 'Olahraga tidak ditemukan'
      : targetActive
        ? 'Belum ada yang sesuai target'
        : 'Belum ada olahraga';
  const emptyDescription =
    normalizedQuery.length > 0
      ? `Tidak ada olahraga yang cocok dengan "${query.trim()}"${activeFilterLabels.length ? ` pada filter ${activeFilterLabels.join(', ')}` : ''}. Coba kata kunci lain atau reset filter.`
      : targetActive
        ? `Program ${activeProgram?.judul ?? 'aktif'} belum punya olahraga di filter ini. Coba kategori lain atau matikan filter "Sesuai target".`
        : activeFilterLabels.length > 0
          ? `Tidak ada olahraga untuk kombinasi filter: ${activeFilterLabels.join(' · ')}. Coba ubah atau reset filter.`
          : 'Coba pilih kategori lain atau reset filter untuk melihat semua olahraga.';

  const groupedResults = useMemo(() => {
    if (order === 'name') {
      return undefined;
    }
    const difficultyOrder: readonly Difficulty[] =
      order === 'hard' ? ['Lanjutan', 'Menengah', 'Pemula'] : DIFFICULTIES;
    return difficultyOrder
      .map((level) => ({
        level,
        items: results.filter((item) => item.difficulty === level),
      }))
      .filter((group) => group.items.length > 0);
  }, [order, results]);

  return (
    <Screen testID="screen-olahraga">
      <PageHeader title={manual ? 'Catat manual' : 'Olahraga'}
        subtitle={manual ? 'Pilih olahraga yang sudah kamu lakukan.' : undefined}
        onBack={manual ? () => { router.setParams({ mode: 'browse' }); router.navigate('/'); } : undefined}
      />

      {activeProgram !== undefined ? (
        <Card style={styles.programStrip} testID="olahraga-program-strip">
          <View style={styles.programStripRow}>
            <View style={styles.programStripCopy}>
              <AppText
                variant="label"
                style={[styles.cardLabel, { color: tokens.accentPrimary }]}
              >
                Program aktif
              </AppText>
              <AppText
                variant="bodyStrong"
                style={{ color: tokens.textPrimary }}
              >
                {activeProgram.judul}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Lihat program aktif"
              onPress={() => router.push(`/program/${activeProgram.id}`)}
              testID="olahraga-program-link"
              style={({ pressed }) => [
                styles.linkButton,
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <AppText
                variant="bodyStrong"
                style={[styles.linkText, { color: tokens.accentPrimary }]}
              >
                Lihat program
              </AppText>
              <AppIcon
                name="chevron-forward"
                size={14}
                color={tokens.accentPrimary}
              />
            </Pressable>
          </View>
        </Card>
      ) : null}

      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: tokens.bgSurface,
            borderColor: searchFocused ? tokens.accentPrimary : tokens.borderSubtle,
          },
        ]}
      >
        <AppIcon
          name="search-outline"
          size={18}
          color={tokens.textSecondary}
        />
        <TextInput
          accessibilityLabel="Cari olahraga"
          value={query}
          onChangeText={setQuery}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          placeholder="Cari olahraga"
          placeholderTextColor={tokens.textSecondary}
          selectionColor={tokens.accentPrimary}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          maxLength={48}
          testID="olahraga-search"
          style={[styles.searchInput, { color: tokens.textPrimary }]}
        />
        {query.length > 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hapus pencarian"
            onPress={() => setQuery('')}
            testID="olahraga-search-clear"
            style={({ pressed }) => [
              styles.clearButton,
              { opacity: pressed ? 0.65 : 1 },
            ]}
          >
            <AppIcon
              name="close-circle"
              size={20}
              color={tokens.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>

      <View style={styles.filterBlock}>
        <View style={styles.controlsRow}>
          <FilterChip
            label={
              category === 'all'
                ? 'Kategori'
                : EXERCISE_CATEGORIES.find((c) => c.id === category)?.label ?? category
            }
            icon={categoryOpen ? 'chevron-up-outline' : 'chevron-down-outline'}
            selected={category !== 'all' || categoryOpen}
            style={styles.controlChip}
            onPress={() => {
              setCategoryOpen((prev) => !prev);
              if (!categoryOpen) setExpanded(false);
            }}
            testID="olahraga-category-dropdown"
          />
          <FilterChip
            label={filters.length ? `Filter (${filters.length})` : 'Filter'}
            icon="options-outline"
            selected={expanded || filters.length > 0}
            style={styles.controlChip}
            onPress={() => {
              setExpanded((prev) => !prev);
              if (!expanded) setCategoryOpen(false);
            }}
            testID="catalog-filters"
          />
          <FilterChip
            label={{ easy: 'Termudah', hard: 'Tersulit', name: 'A–Z' }[order]}
            icon="swap-vertical-outline"
            selected={order !== 'easy'}
            style={styles.controlChip}
            onPress={() => setOrder(order === 'easy' ? 'hard' : order === 'hard' ? 'name' : 'easy')}
            testID="catalog-order"
          />
        </View>

        {filters.length > 0 ? (
          <AppText style={{ color: tokens.textSecondary }}>{filters.join(' · ')}</AppText>
        ) : null}

        <Modal
          visible={expanded}
          transparent
          animationType="fade"
          onRequestClose={() => setExpanded(false)}
        >
          <View
            style={[
              styles.modalOverlay,
              Platform.OS === 'web'
                ? ({ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' } as unknown as ViewStyle)
                : undefined,
            ]}
          >
            <Pressable
              accessibilityLabel="Tutup filter"
              onPress={() => setExpanded(false)}
              style={StyleSheet.absoluteFill}
            />
            <Card style={styles.dropdownModalCard} testID="olahraga-filter-menu">
              <View style={styles.modalHeader}>
                <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
                  Filter olahraga
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tutup"
                  onPress={() => setExpanded(false)}
                  style={styles.modalClose}
                >
                  <AppIcon name="close" size={20} color={tokens.textSecondary} />
                </Pressable>
              </View>
              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.filterModalBody}>
                <Options label="Tingkat kesulitan" values={DIFFICULTIES} active={difficulty} onChange={setDifficulty} />
                <Options label="Lokasi" values={LOCATIONS} active={location} onChange={setLocation} />
                <Options label="Alat" values={EQUIPMENT} active={equipment} onChange={setEquipment} />
              </ScrollView>
              <View style={styles.modalFooter}>
                {filters.length > 0 ? (
                  <Button
                    label="Reset"
                    variant="secondary"
                    onPress={() => {
                      setDifficulty(undefined);
                      setLocation(undefined);
                      setEquipment(undefined);
                    }}
                    style={styles.modalAction}
                    testID="olahraga-filter-modal-reset"
                  />
                ) : null}
                <Button
                  label="Terapkan"
                  onPress={() => setExpanded(false)}
                  style={styles.modalAction}
                  testID="olahraga-filter-modal-apply"
                />
              </View>
            </Card>
          </View>
        </Modal>

        <Modal
          visible={categoryOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setCategoryOpen(false)}
        >
          <View
            style={[
              styles.modalOverlay,
              Platform.OS === 'web'
                ? ({ backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' } as unknown as ViewStyle)
                : undefined,
            ]}
          >
            <Pressable
              accessibilityLabel="Tutup pilihan kategori"
              onPress={() => setCategoryOpen(false)}
              style={StyleSheet.absoluteFill}
            />
            <Card style={styles.dropdownModalCard} testID="olahraga-category-menu">
              <View style={styles.modalHeader}>
                <AppText variant="bodyStrong" style={{ color: tokens.textPrimary }}>
                  Pilih kategori
                </AppText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Tutup"
                  onPress={() => setCategoryOpen(false)}
                  style={styles.modalClose}
                >
                  <AppIcon name="close" size={20} color={tokens.textSecondary} />
                </Pressable>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: category === 'all' }}
                  onPress={() => {
                    setCategory('all');
                    setCategoryOpen(false);
                  }}
                  testID="olahraga-filter-semua"
                  style={({ pressed }) => [
                    styles.dropdownItem,
                    { borderColor: tokens.borderSubtle, opacity: pressed ? 0.75 : 1 },
                  ]}
                >
                  <AppIcon name="grid-outline" size={16} color={category === 'all' ? tokens.accentPrimary : tokens.textSecondary} />
                  <AppText variant="bodyStrong" style={[styles.dropdownLabel, { color: category === 'all' ? tokens.accentPrimary : tokens.textPrimary }]}>
                    Semua kategori
                  </AppText>
                  {category === 'all' ? <AppIcon name="checkmark" size={16} color={tokens.accentPrimary} /> : null}
                </Pressable>
                {EXERCISE_CATEGORIES.map((item) => {
                  const selected = category === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        setCategory(item.id);
                        setCategoryOpen(false);
                      }}
                      testID={`olahraga-filter-${item.id}`}
                      style={({ pressed }) => [
                        styles.dropdownItem,
                        { borderColor: tokens.borderSubtle, opacity: pressed ? 0.75 : 1 },
                      ]}
                    >
                      <AppIcon name={toAppIconName(item.icon)} size={16} color={selected ? tokens.accentPrimary : tokens.textSecondary} />
                      <AppText variant="bodyStrong" style={[styles.dropdownLabel, { color: selected ? tokens.accentPrimary : tokens.textPrimary }]}>
                        {item.label}
                      </AppText>
                      {selected ? <AppIcon name="checkmark" size={16} color={tokens.accentPrimary} /> : null}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </Card>
          </View>
        </Modal>
        {showTargetFilter ? (
          <View style={styles.targetRow} testID="olahraga-target-row">
            <FilterChip
              label="Sesuai target"
              icon="checkmark-circle-outline"
              selected={targetActive}
              onPress={() => setOnlyTarget((previous) => !previous)}
              testID="olahraga-filter-target"
            />
            {targetActive ? (
              <AppText
                style={[styles.helper, { color: tokens.textSecondary }]}
              >
                Hanya {activeProgram?.exerciseIds.length} saran program
              </AppText>
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={styles.resultRow}>
        <AppText
          style={[styles.resultText, { color: tokens.textSecondary }]}
          testID="olahraga-count"
        >
          {results.length === EXERCISES.length
            ? `${formatAngka(EXERCISES.length)} olahraga`
            : `${formatAngka(results.length)} dari ${formatAngka(EXERCISES.length)} olahraga`}
        </AppText>
        {hasFilter ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset pencarian dan filter"
            onPress={resetFilters}
            testID="olahraga-reset-filter"
            style={({ pressed }) => [
              styles.resetButton,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <AppIcon
              name="refresh-outline"
              size={13}
              color={tokens.accentSecondary}
            />
            <AppText
              variant="bodyStrong"
              style={[styles.linkText, { color: tokens.accentSecondary }]}
            >
              Reset
            </AppText>
          </Pressable>
        ) : null}
      </View>

      {results.length === 0 ? (
        <Card tone="accent" padded={false} style={styles.emptyCard}>
          <EmptyState
            icon="search-outline"
            title={emptyTitle}
            description={emptyDescription}
            actionLabel="Reset Pencarian & Filter"
            actionTestID="olahraga-empty-reset"
            onAction={resetFilters}
            testID="olahraga-empty"
          />
        </Card>
      ) : groupedResults !== undefined ? (
        <View style={styles.groupedList} testID="olahraga-grid">
          {groupedResults.map((group) => (
            <View key={group.level} style={styles.groupSection} testID={`olahraga-group-${group.level.toLowerCase()}`}>
              <AppText variant="label" style={[styles.groupHeader, { color: tokens.textSecondary }]}>
                {group.level.toUpperCase()} · {formatAngka(group.items.length)}
              </AppText>
              <View style={[styles.grid, { gap: gridGap }]}>
                {group.items.map((exercise) => (
                  <ExerciseCard
                    key={exercise.id}
                    exercise={exercise}
                    number={getBibNumber(exercise.id)}
                    weightKg={profile.beratKg}
                    isTarget={targetIds.includes(exercise.id)}
                    hideCategory={category !== 'all'}
                    width={cardWidth}
                    onPress={() => {
                      if (manual) router.setParams({ mode: 'browse' });
                      router.push({ pathname: '/olahraga/[id]', params: {
                        id: exercise.id, ...(manual ? { manual: '1' } : {}),
                      } });
                    }}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View style={[styles.grid, { gap: gridGap }]} testID="olahraga-grid">
          {results.map((exercise) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              number={getBibNumber(exercise.id)}
              weightKg={profile.beratKg}
              isTarget={targetIds.includes(exercise.id)}
              hideCategory={category !== 'all'}
              width={cardWidth}
              onPress={() => {
                if (manual) router.setParams({ mode: 'browse' });
                router.push({ pathname: '/olahraga/[id]', params: {
                  id: exercise.id, ...(manual ? { manual: '1' } : {}),
                } });
              }}
            />
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  programStrip: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  programStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  programStripCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xxs,
  },
  cardLabel: {
    fontSize: 12,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    minHeight: 48,
    paddingHorizontal: spacing.xs,
    flexShrink: 0,
  },
  linkText: {
    fontSize: 12,
    lineHeight: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingVertical: spacing.xs,
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
  },
  clearButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBlock: {
    gap: spacing.sm,
  },
  controlsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  controlChip: {
    flex: 1,
    minWidth: 0,
  },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
  },
  dropdownModalCard: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '75%',
    gap: spacing.sm,
    padding: spacing.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs,
  },
  modalClose: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterModalBody: {
    gap: spacing.md,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  modalAction: {
    flex: 1,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dropdownLabel: {
    flex: 1,
    fontSize: 14,
  },
  groupedList: {
    gap: spacing.lg,
  },
  groupSection: {
    gap: spacing.sm,
  },
  groupHeader: {
    fontSize: 12,
    letterSpacing: 0.6,
  },
  chipRow: {
    gap: spacing.sm,
    paddingRight: spacing.md,
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: -spacing.xs,
  },
  resultText: {
    fontSize: 12,
    lineHeight: 16,
    flexShrink: 1,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    minHeight: 48,
    paddingHorizontal: spacing.xs,
    flexShrink: 0,
  },
  emptyCard: {
    overflow: 'hidden',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
