import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { PlusJakartaSans_400Regular } from '@expo-google-fonts/plus-jakarta-sans/400Regular';
import { PlusJakartaSans_500Medium } from '@expo-google-fonts/plus-jakarta-sans/500Medium';
import { PlusJakartaSans_600SemiBold } from '@expo-google-fonts/plus-jakarta-sans/600SemiBold';
import { PlusJakartaSans_700Bold } from '@expo-google-fonts/plus-jakarta-sans/700Bold';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoadingState } from '@/components/LoadingState';
import { useStoresHydrated } from '@/hooks/useStoresHydrated';
import { useActiveSessionStore } from '@/store/activeSessionStore';
import { useProfileStore } from '@/store/profileStore';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  const appReady = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (appReady) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [appReady]);

  if (!appReady) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <RootNavigator />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootNavigator() {
  const { resolved, tokens } = useTheme();
  const router = useRouter();
  const segments = useSegments();
  const hydrated = useStoresHydrated();
  const onboardingDone = useProfileStore((state) => state.onboardingDone);
  const activeSession = useActiveSessionStore((state) => state.activeSession);

  const isOnboardingRoute = segments[0] === 'onboarding';
  const isSesiRoute = segments[0] === 'sesi';
  let redirectTarget: Href | null = null;

  if (hydrated) {
    if (onboardingDone === isOnboardingRoute) {
      if (!onboardingDone) {
        redirectTarget = '/onboarding';
      } else {
        redirectTarget =
          activeSession !== null
            ? `/sesi/${activeSession.exerciseId}`
            : '/';
      }
    } else if (activeSession !== null && !isSesiRoute && segments.length > 1) {
      redirectTarget = `/sesi/${activeSession.exerciseId}`;
    }
  }

  useEffect(() => {
    if (redirectTarget !== null) {
      router.replace(redirectTarget);
    }
  }, [redirectTarget, router]);

  return (
    <>
      <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />
      {!hydrated || redirectTarget !== null ? (
        <View
          testID="app-hydrating"
          style={[styles.gate, { backgroundColor: tokens.bgPrimary }]}
        >
          <LoadingState label="Menyiapkan Mento…" />
        </View>
      ) : (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: tokens.bgPrimary },
          }}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  gate: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
