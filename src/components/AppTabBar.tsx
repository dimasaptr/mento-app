import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  fonts,
  maxFontSizeMultiplier,
  radius,
  spacing,
} from '@/constants/theme';
import { useTheme } from '@/hooks/useTheme';

import { AppIcon, type AppIconName } from './AppIcon';
import { AppText } from './AppText';

interface TabMeta {
  label: string;
  icon: AppIconName;
  activeIcon: AppIconName;
}

const TAB_META: Record<string, TabMeta> = {
  index: { label: 'Home', icon: 'home-outline', activeIcon: 'home' },
  olahraga: { label: 'Olahraga', icon: 'barbell-outline', activeIcon: 'barbell' },
  absensi: { label: 'Absensi', icon: 'calendar-outline', activeIcon: 'calendar' },
  riwayat: { label: 'Riwayat', icon: 'time-outline', activeIcon: 'time' },
  profil: { label: 'Profil', icon: 'person-outline', activeIcon: 'person' },
};

const FALLBACK_META: TabMeta = {
  label: 'Menu',
  icon: 'ellipse-outline',
  activeIcon: 'ellipse',
};

const TAB_BAR_HEIGHT = 62;

export function AppTabBar({
  state,
  descriptors,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const { tokens } = useTheme();

  return (
    <View
      accessibilityRole="tablist"
      testID="app-tab-bar"
      style={[
        styles.container,
        {
          backgroundColor: tokens.bgSurface,
          borderTopColor: tokens.borderSubtle,
          height: TAB_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const descriptor = descriptors[route.key];
        const meta = TAB_META[route.name] ?? FALLBACK_META;
        const label =
          typeof descriptor?.options.tabBarLabel === 'string'
            ? descriptor.options.tabBarLabel
            : typeof descriptor?.options.title === 'string'
              ? descriptor.options.title
              : meta.label;

        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: isFocused }}
            aria-selected={isFocused}
            onPress={() => navigateToTab(route.key)}
            testID={`tab-${route.name}`}
            style={({ pressed }) => [
              styles.item,
              pressed ? styles.pressed : null,
            ]}
          >
            <View
              style={[
                styles.indicator,
                { backgroundColor: tokens.accentPrimary },
                isFocused ? styles.indicatorVisible : null,
              ]}
            />
            <View style={styles.iconWrap}>
              <AppIcon
                name={isFocused ? meta.activeIcon : meta.icon}
                size={23}
                color={isFocused ? tokens.accentPrimary : tokens.textSecondary}
              />
            </View>
            <AppText
              variant="label"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              maxFontSizeMultiplier={maxFontSizeMultiplier.metric}
              style={[
                styles.label,
                {
                  color: isFocused
                    ? tokens.accentPrimary
                    : tokens.textSecondary,
                },
              ]}
            >
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: 1,
  },
  item: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: spacing.xxs,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  pressed: {
    opacity: 0.72,
  },
  indicator: {
    position: 'absolute',
    top: 0,
    width: 24,
    height: 3,
    borderBottomLeftRadius: radius.sm,
    borderBottomRightRadius: radius.sm,
    opacity: 0,
  },
  indicatorVisible: {
    opacity: 1,
  },
  iconWrap: {
    width: 42,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 10,
    letterSpacing: 0,
    textTransform: 'none',
    maxWidth: '100%',
    textAlign: 'center',
  },
});
