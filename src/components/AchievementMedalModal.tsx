import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { radius, spacing } from '@/constants/theme';
import type { AchievementDef, AchievementTier } from '@/types/achievement';
import { useTheme } from '@/hooks/useTheme';

import { AppIcon, toAppIconName } from './AppIcon';
import { AppText } from './AppText';
import { Button } from './Button';

const TIER_LABEL: Record<AchievementTier, string> = {
  bronze: 'Perunggu',
  silver: 'Perak',
  gold: 'Emas',
};

export interface AchievementMedalModalProps {
  achievements: readonly AchievementDef[];
  onDismiss: () => void;
}

export function AchievementMedalModal({
  achievements,
  onDismiss,
}: AchievementMedalModalProps) {
  const { tokens } = useTheme();
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(reduceMotion ? 1 : 0.82);
  const opacity = useSharedValue(reduceMotion ? 1 : 0);
  const safeIndex = Math.min(index, Math.max(achievements.length - 1, 0));
  const achievement = achievements[safeIndex];
  const isLast = safeIndex >= achievements.length - 1;

  useEffect(() => {
    if (reduceMotion) {
      scale.set(1);
      opacity.set(1);
    } else {
      scale.set(0.82);
      opacity.set(0);
      scale.set(
        withSpring(1, {
          damping: 13,
          stiffness: 150,
          mass: 0.8,
        }),
      );
      opacity.set(withTiming(1, { duration: 220 }));
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
  }, [achievement?.id, opacity, reduceMotion, safeIndex, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  if (achievement === undefined) {
    return null;
  }

  const tierColor =
    achievement.tier === 'gold'
      ? tokens.tierGold
      : achievement.tier === 'silver'
        ? tokens.tierSilver
        : tokens.tierBronze;

  function handleNext(): void {
    if (isLast) {
      onDismiss();
      return;
    }
    Haptics.selectionAsync().catch(() => undefined);
    setIndex((current) => Math.min(current + 1, achievements.length - 1));
  }

  return (
    <Modal
      visible
      transparent
      animationType={reduceMotion ? 'none' : 'fade'}
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <Animated.View
          testID="ringkasan-medal-modal"
          style={[
            styles.card,
            {
              backgroundColor: tokens.bgSurface,
              borderColor: tierColor,
            },
            animatedStyle,
          ]}
        >
          <ScrollView
            key={achievement.id}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
          >
            <AppText
              variant="label"
              style={[styles.eyebrow, { color: tokens.accentSecondary }]}
            >
              Medali baru
            </AppText>

            <View
              style={[
                styles.medal,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tierColor,
                },
              ]}
            >
              <View
                style={[
                  styles.medalRing,
                  { borderColor: tierColor, backgroundColor: tokens.bgSurface },
                ]}
              >
                <AppIcon
                  name={toAppIconName(achievement.ikon, 'trophy-outline')}
                  size={46}
                  color={tierColor}
                />
              </View>
            </View>

            <AppText
              testID="ringkasan-medal-tier"
              variant="label"
              style={[styles.tierLabel, { color: tierColor }]}
            >
              Medali {TIER_LABEL[achievement.tier]}
            </AppText>
            <AppText
              testID="ringkasan-medal-title"
              variant="display"
              style={[styles.title, { color: tokens.textPrimary }]}
            >
              {achievement.judul}
            </AppText>
            <AppText
              style={[styles.description, { color: tokens.textSecondary }]}
            >
              {achievement.deskripsi}
            </AppText>

            {achievement.gelar !== undefined ? (
              <View
                testID="ringkasan-medal-gelar"
                style={[
                  styles.gelar,
                  {
                    backgroundColor: tokens.bgPrimary,
                    borderColor: tokens.accentSecondary,
                  },
                ]}
              >
                <AppIcon
                  name="ribbon-outline"
                  size={16}
                  color={tokens.accentSecondary}
                />
                <AppText
                  variant="bodyStrong"
                  numberOfLines={2}
                  style={[styles.gelarText, { color: tokens.textPrimary }]}
                >
                  Gelar: {achievement.gelar}
                </AppText>
              </View>
            ) : null}

            <AppText
              testID="ringkasan-medal-bonus"
              numeric
              style={[styles.bonus, { color: tokens.accentPrimary }]}
            >
              Medali koleksi
            </AppText>

            <AppText
              testID="ringkasan-medal-counter"
              variant="label"
              style={[styles.counter, { color: tokens.textSecondary }]}
            >
              {safeIndex + 1} dari {achievements.length}
            </AppText>

            <Button
              label={isLast ? 'Tutup' : 'Medali berikutnya'}
              icon={isLast ? 'checkmark' : 'arrow-forward'}
              iconPosition={isLast ? 'left' : 'right'}
              size="lg"
              fullWidth
              onPress={handleNext}
              testID="ringkasan-medal-next"
            />
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: 'rgba(0, 0, 0, 0.78)',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    maxHeight: '100%',
    borderWidth: 2,
    borderRadius: radius.xl,
    overflow: 'hidden',
  },
  content: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
  },
  eyebrow: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  medal: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xs,
    borderWidth: 1,
    borderRadius: 56,
  },
  medalRing: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 42,
  },
  tierLabel: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  title: {
    fontSize: 30,
    lineHeight: 34,
    textAlign: 'center',
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  gelar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: spacing.xs,
    maxWidth: '100%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  gelarText: {
    flexShrink: 1,
    fontSize: 13,
  },
  bonus: {
    fontFamily: 'BarlowCondensed_800ExtraBold',
    fontSize: 36,
    lineHeight: 40,
    marginTop: spacing.xs,
  },
  counter: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
});
