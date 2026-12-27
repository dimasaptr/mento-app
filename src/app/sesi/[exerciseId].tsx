import * as Haptics from 'expo-haptics';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type DimensionValue,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import { AppIcon, type AppIconName } from '@/components/AppIcon';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { HoldButton } from '@/components/HoldButton';
import { LoadingState } from '@/components/LoadingState';
import { ProgressBar } from '@/components/ProgressBar';
import { fonts, radius, spacing } from '@/constants/theme';
import { getCategoryMeta, getExerciseById } from '@/data/exercises';
import { useBatteryStatus } from '@/hooks/useBatteryStatus';
import { useTheme } from '@/hooks/useTheme';
import {
  buildActiveSessionSummary,
  createSessionId,
  elapsedActiveMs,
  type ActiveSessionSummary,
} from '@/lib/activeSession';
import { calcCalories, roundCalories } from '@/lib/calories';
import {
  MET_INTENSITY_LABEL,
  classifyMetIntensity,
  getCategoryAccentKey,
} from '@/lib/catalog';
import { MIN_SESSION_SECONDS } from '@/lib/finalize';
import { currentProgramKey, programSchedule } from '@/lib/program';
import { finalizeSession } from '@/lib/finalizeSession';
import { formatAngka, formatJam, formatMenitDetik, formatSisaTarget } from '@/lib/format';
import { WEEKLY_TARGET_SECONDS, weeklyTargetMinutes } from '@/lib/points';
import { getButtonPalette } from '@/lib/theme';
import { useActiveSessionStore } from '@/store/activeSessionStore';
import { useProfileStore } from '@/store/profileStore';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';
import type { ExerciseDef } from '@/types/exercise';
import type { ActiveSession } from '@/types/session';

const KEEP_AWAKE_TAG = 'mento-workout-active';
const HOLD_DURATION_MS = 1500;
const TICK_INTERVAL_MS = 250;
const MAX_SHELL_WIDTH = 480;

interface StoppedSummary {
  durationSeconds: number;
  calories: number;
}

interface StopRejectedSummary extends StoppedSummary {
  message: string;
}

function formatMet(met: number): string {
  return Number.isFinite(met) ? String(met).replace('.', ',') : '0';
}

function formatBerat(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return '0';
  }
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace('.', ',');
}

function batteryIcon(
  levelPercent: number | null,
  charging: boolean,
): AppIconName {
  if (charging) {
    return 'battery-charging-outline';
  }
  if (levelPercent === null) {
    return 'battery-half-outline';
  }
  if (levelPercent <= 20) {
    return 'battery-dead-outline';
  }
  if (levelPercent <= 50) {
    return 'battery-half-outline';
  }
  return 'battery-full-outline';
}

function impact(style: Haptics.ImpactFeedbackStyle): void {
  Haptics.impactAsync(style).catch(() => undefined);
}

interface LockOverlayProps {
  exercise: ExerciseDef;
  summary: ActiveSessionSummary;
  timerSize: number;
  horizontalPadding: number;
  onUnlock: () => void;
}

function LockOverlay({
  exercise,
  summary,
  timerSize,
  horizontalPadding,
  onUnlock,
}: LockOverlayProps) {
  const { tokens } = useTheme();

  return (
    <View
      testID="sesi-lock-overlay"
      style={[
        StyleSheet.absoluteFill,
        styles.lockOverlay,
        { backgroundColor: tokens.bgPrimary },
      ]}
    >
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={styles.flex}
      >
        <View
          style={[
            styles.shell,
            styles.lockShell,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          <View
            style={[
              styles.lockBadge,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <AppIcon
              name="lock-closed-outline"
              size={16}
              color={tokens.accentPrimary}
            />
            <AppText
              variant="label"
              style={{ color: tokens.accentPrimary }}
            >
              Layar terkunci
            </AppText>
          </View>

          <AppText
            variant="bodyStrong"
            style={[styles.lockExercise, { color: tokens.textSecondary }]}
          >
            {exercise.nama}
          </AppText>

          <AppText
            testID="sesi-locked-timer"
            numeric
            allowFontScaling={false}
            maxFontSizeMultiplier={1}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={[
              styles.timer,
              {
                color: tokens.textPrimary,
                fontSize: timerSize,
                lineHeight: Math.round(timerSize * 1.16),
              },
            ]}
          >
            {summary.durationLabel}
          </AppText>

          <HoldButton
            label="Buka kunci"
            holdingLabel="Tahan…"
            icon="lock-open-outline"
            holdDurationMs={HOLD_DURATION_MS}
            orientation="vertical"
            onComplete={onUnlock}
            style={styles.unlockButton}
            testID="sesi-unlock-hold"
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

interface ActiveWorkoutProps {
  activeSession: ActiveSession;
  exercise: ExerciseDef;
  onStopped: (summary: StoppedSummary) => void;
  onRequestExitShort?: (summary: StoppedSummary) => void;
}

function ActiveWorkout({
  activeSession,
  exercise,
  onStopped,
  onRequestExitShort,
}: ActiveWorkoutProps) {
  const { tokens, resolved } = useTheme();
  const { width, height } = useWindowDimensions();
  const battery = useBatteryStatus();
  const [now, setNow] = useState(() => Date.now());
  const [panelIndex, setPanelIndex] = useState(0);
  const [locked, setLocked] = useState(false);
  const panelIndexRef = useRef(0);
  const scrollRef = useRef<ScrollViewInstance>(null);

  useKeepAwake(KEEP_AWAKE_TAG, { suppressDeactivateWarnings: true });

  const profile = useProfileStore(
    useShallow((state) => ({
      beratKg: state.beratKg,
      targetKaloriHarian: state.targetKaloriHarian,
      targetMenitMingguan: state.targetMenitMingguan,
    })),
  );
  const sessions = useSessionStore((state) => state.sessions);
  const programRun = useProfileStore((state) => state.programRun);
  const customPrograms = useProfileStore((state) => state.customPrograms);
  const scheduled = useMemo(() => activeSession.programStep
    ? programSchedule(programRun, sessions, activeSession.startedAt, customPrograms ?? []) : undefined,
    [activeSession.programStep, activeSession.startedAt, programRun, sessions, customPrograms]);
  const saldo = useProgressStore((state) => state.saldo);
  const awardedKeys = useProgressStore((state) => state.awardedKeys);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_INTERVAL_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setNow(Date.now());
      }
    });
    return () => subscription.remove();
  }, []);

  const summary = useMemo(
    () =>
      buildActiveSessionSummary({
        activeSession,
        exercise,
        beratKg: profile.beratKg,
        now,
        sessions,
        saldo,
        awardedKeys,
        targetMenitMingguan: profile.targetMenitMingguan,
        targetKaloriHarian: profile.targetKaloriHarian,
      }),
    [
      activeSession,
      exercise,
      profile.beratKg,
      profile.targetMenitMingguan,
      profile.targetKaloriHarian,
      now,
      sessions,
      saldo,
      awardedKeys,
    ],
  );

  const isRunning = activeSession.status === 'running';
  const exerciseDisplayName = activeSession.subOption
    ? `${exercise.nama} · ${activeSession.subOption}`
    : exercise.nama;
  const intensity = classifyMetIntensity(exercise.met);
  const intensityLabel = MET_INTENSITY_LABEL[intensity];
  const intensityColor =
    intensity === 'tinggi'
      ? tokens.accentDanger
      : intensity === 'sedang'
        ? tokens.accentSecondary
        : tokens.accentPrimary;
  const category = getCategoryMeta(exercise.kategori);
  const categoryLabel = category?.label ?? exercise.kategori;
  const categoryAccent = tokens[getCategoryAccentKey(exercise.kategori)];

  const shellWidth = Math.min(width, MAX_SHELL_WIDTH);
  const horizontalPadding = width <= 320 ? spacing.md : spacing.lg;
  const panelWidth = Math.max(0, shellWidth - horizontalPadding * 2);
  const isCompactHeight = height < 640;
  const timerSize = Math.min(
    Math.min(84, Math.max(64, Math.round(width * 0.21))),
    Math.floor((panelWidth - spacing.lg) / (summary.durationLabel.length * 0.57)),
  );
  const calSize = Math.min(40, Math.max(32, Math.round(width * 0.095)));

  const batteryPercentLabel =
    battery.levelPercent !== null ? `${battery.levelPercent}%` : '--%';
  const batteryColor =
    battery.levelPercent !== null && battery.levelPercent <= 20 && !battery.charging
      ? tokens.accentDanger
      : tokens.textSecondary;
  const statusColor = isRunning ? tokens.accentPrimary : tokens.tierGold;
  const pausePalette = isRunning
    ? {
        background: tokens.bgSurface,
        foreground: tokens.textPrimary,
        border: tokens.borderSubtle,
      }
    : getButtonPalette('primary', tokens, resolved);

  const edgeFillHeight: DimensionValue = `${Math.round(
    (profile.targetKaloriHarian ? summary.dailyCalorieProgress : summary.weeklyProgress) * 100,
  )}%`;
  const step = scheduled?.next;
  const programLeft = step && scheduled && step.key === activeSession.programStep
    ? Math.max(0, scheduled.program.durasiSesiMenit * 60 - step.seconds - summary.elapsedSeconds)
    : undefined;
  const weeklyPercent = summary.weeklyPercent;
  const weeklyReached = summary.weeklyRemainingSeconds <= 0;
  const sisaText = formatSisaTarget(summary.weeklyRemainingSeconds, 'Target mingguan tercapai');
  const hasPersonalBonusNote =
    summary.weeklyTargetMinutes > weeklyTargetMinutes &&
    summary.weeklySecondsWithActive >= WEEKLY_TARGET_SECONDS;
  const weeklyNote = weeklyReached
    ? 'Target mingguan tercapai — termasuk sesi berjalan ini.'
    : hasPersonalBonusNote
      ? `Bonus mingguan 150 menit diperoleh · ${sisaText} untuk target pribadi (termasuk sesi ini).`
      : `${sisaText} — termasuk sesi berjalan ini.`;
  const pointsNote = summary.minDurationMet
    ? '1 poin per 5 menit latihan hari ini.'
    : 'Sesi bisa disimpan mulai 1 menit.';

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (locked) {
        return true;
      }
      const actionNow = Date.now();
      const durationSeconds = Math.floor(elapsedActiveMs(activeSession, actionNow) / 1000);
      if (durationSeconds < MIN_SESSION_SECONDS && onRequestExitShort) {
        const calories = roundCalories(calcCalories(exercise.met, profile.beratKg, durationSeconds));
        onRequestExitShort({ durationSeconds, calories });
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [activeSession, exercise.met, locked, onRequestExitShort, profile.beratKg]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      x: panelIndexRef.current * panelWidth,
      animated: false,
    });
  }, [panelWidth]);

  function updatePanelIndex(next: number): void {
    panelIndexRef.current = next;
    setPanelIndex(next);
  }

  function handlePanelScroll(
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ): void {
    if (panelWidth <= 0) {
      return;
    }
    const raw = event.nativeEvent.contentOffset.x / panelWidth;
    const next = Math.max(0, Math.min(1, Math.round(raw)));
    if (next !== panelIndexRef.current) {
      updatePanelIndex(next);
    }
  }

  function goToPanel(index: number): void {
    const next = Math.max(0, Math.min(1, index));
    updatePanelIndex(next);
    scrollRef.current?.scrollTo({
      x: next * panelWidth,
      animated: true,
    });
  }

  function handleTogglePause(): void {
    if (locked) {
      return;
    }
    const actionNow = Date.now();
    setNow(actionNow);
    if (isRunning) {
      useActiveSessionStore.getState().pauseSession(actionNow);
    } else {
      useActiveSessionStore.getState().resumeSession(actionNow);
    }
    impact(Haptics.ImpactFeedbackStyle.Medium);
  }

  function handleLock(): void {
    if (locked) {
      return;
    }
    setLocked(true);
    impact(Haptics.ImpactFeedbackStyle.Light);
  }

  function handleUnlock(): void {
    setLocked(false);
  }

  function handleStop(): void {
    const stopNow = Date.now();
    const durationSeconds = Math.floor(
      elapsedActiveMs(activeSession, stopNow) / 1000,
    );
    const calories = roundCalories(
      calcCalories(exercise.met, profile.beratKg, durationSeconds),
    );
    onStopped({ durationSeconds, calories });
  }

  return (
    <>
      <View
        style={styles.flex}
        pointerEvents={locked ? 'none' : 'auto'}
        accessibilityElementsHidden={locked}
        importantForAccessibility={locked ? 'no-hide-descendants' : 'auto'}
      >
        <SafeAreaView
          edges={['top', 'bottom', 'left', 'right']}
          style={styles.flex}
        >
          <View
            style={[styles.shell, { paddingHorizontal: horizontalPadding }]}
          >
            <View style={styles.topZone} testID="sesi-top-zone">
              <View style={styles.topRow}>
                <AppText
                  testID="sesi-exercise-name"
                  numberOfLines={3}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={[
                    styles.exerciseName,
                    { color: tokens.textPrimary },
                  ]}
                >
                  {exerciseDisplayName}
                </AppText>
                <View style={styles.deviceInfo}>
                  <AppText
                    testID="sesi-clock"
                    variant="label"
                    style={[styles.clock, { color: tokens.textSecondary }]}
                  >
                    {formatJam(now)}
                  </AppText>
                  <View
                    testID="sesi-battery"
                    accessible
                    accessibilityLabel={`Baterai ${batteryPercentLabel}`}
                    style={styles.batteryWrap}
                  >
                    <AppIcon
                      name={batteryIcon(
                        battery.levelPercent,
                        battery.charging,
                      )}
                      size={16}
                      color={batteryColor}
                    />
                    <AppText
                      testID="sesi-battery-text"
                      variant="label"
                      style={[styles.batteryText, { color: batteryColor }]}
                    >
                      {batteryPercentLabel}
                    </AppText>
                  </View>
                </View>
              </View>

              <View style={styles.topRow}>
                <View
                  testID="sesi-status"
                  style={[
                    styles.statusPill,
                    {
                      backgroundColor: tokens.bgSurface,
                      borderColor: statusColor,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: statusColor },
                    ]}
                  />
                  <AppText
                    variant="label"
                    style={[styles.statusText, { color: statusColor }]}
                  >
                    {isRunning ? 'Aktif' : 'Dijeda'}
                  </AppText>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Kunci layar"
                  accessibilityState={{ disabled: locked }}
                  disabled={locked}
                  onPress={handleLock}
                  testID="sesi-lock-button"
                  style={({ pressed }) => [
                    styles.lockButton,
                    {
                      backgroundColor: tokens.bgSurface,
                      borderColor: tokens.borderSubtle,
                      opacity: pressed ? 0.82 : 1,
                    },
                  ]}
                >
                  <AppIcon
                    name="lock-closed-outline"
                    size={15}
                    color={tokens.textPrimary}
                  />
                  <AppText
                    variant="label"
                    style={{ color: tokens.textPrimary }}
                  >
                    Kunci layar
                  </AppText>
                </Pressable>
              </View>
            </View>

            <View style={styles.middleZone} testID="sesi-middle-zone">
              <ScrollView
                ref={scrollRef}
                testID="sesi-panel-scroll"
                horizontal
                pagingEnabled
                scrollEnabled={!locked}
                showsHorizontalScrollIndicator={false}
                bounces={false}
                decelerationRate="fast"
                snapToInterval={panelWidth}
                snapToAlignment="start"
                disableIntervalMomentum
                onScroll={handlePanelScroll}
                onMomentumScrollEnd={handlePanelScroll}
                scrollEventThrottle={16}
                style={styles.panels}
                contentContainerStyle={styles.panelsContent}
              >
                <View
                  testID="sesi-panel-timer"
                  style={[styles.panel, { width: panelWidth }]}
                >
                  <View
                    style={[
                      styles.panelContent,
                      { gap: isCompactHeight ? spacing.sm : spacing.lg },
                    ]}
                  >
                    <View
                      testID="sesi-edge-indicator"
                      accessible
                      accessibilityLabel={`Indikator intensitas ${intensityLabel} dan progres ${profile.targetKaloriHarian ? 'kalori harian' : 'mingguan'}`}
                      style={[
                        styles.edgeTrack,
                        { backgroundColor: tokens.borderSubtle },
                      ]}
                    >
                      <View
                        testID="sesi-edge-fill"
                        style={[
                          styles.edgeFill,
                          {
                            height: edgeFillHeight,
                            backgroundColor: intensityColor,
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.panelTopRow}>
                      <View style={styles.panelHeading}>
                        <AppText
                          variant="label"
                          style={{ color: categoryAccent }}
                        >
                          {programLeft === undefined ? categoryLabel :
                            programLeft === 0 ? 'Target sesi tercapai' : 'Sisa ' + formatMenitDetik(programLeft)}
                        </AppText>
                      </View>
                      <View
                        testID="sesi-intensity"
                        style={[
                          styles.intensityPill,
                          {
                            backgroundColor: tokens.bgSurface,
                            borderColor: intensityColor,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.intensityDot,
                            { backgroundColor: intensityColor },
                          ]}
                        />
                        <AppText
                          variant="label"
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.75}
                          style={{ color: intensityColor }}
                        >
                          {intensityLabel}
                        </AppText>
                      </View>
                    </View>

                    <AppText
                      testID="sesi-timer"
                      numeric
                      allowFontScaling={false}
                      maxFontSizeMultiplier={1}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      style={[
                        styles.timer,
                        {
                          color: tokens.textPrimary,
                          fontSize: timerSize,
                          lineHeight: Math.round(timerSize * 1.16),
                        },
                      ]}
                    >
                      {summary.durationLabel}
                    </AppText>
                    {!isRunning ? (
                      <View
                        testID="sesi-timer-paused-badge"
                        style={[
                          styles.timerPausedBadge,
                          {
                            backgroundColor: tokens.bgSurface,
                            borderColor: tokens.tierGold,
                          },
                        ]}
                      >
                        <AppIcon name="pause" size={14} color={tokens.tierGold} />
                        <AppText variant="label" style={{ color: tokens.tierGold }}>
                          Dijeda
                        </AppText>
                      </View>
                    ) : null}

                    <View style={styles.calorieBlock}>
                      <AppText
                        variant="label"
                        style={{ color: tokens.textSecondary }}
                      >
                        Estimasi kalori
                      </AppText>
                      <View style={styles.calorieRow}>
                        <AppText
                          testID="sesi-calories"
                          numeric
                          allowFontScaling={false}
                          maxFontSizeMultiplier={1}
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.7}
                          style={[
                            styles.calorieValue,
                            {
                              color: tokens.textPrimary,
                              fontSize: calSize,
                              lineHeight: Math.round(calSize * 1.16),
                            },
                          ]}
                        >
                          {formatAngka(summary.calories)}
                        </AppText>
                        <AppText
                          variant="bodyStrong"
                          style={[
                            styles.calorieUnit,
                            { color: tokens.textSecondary },
                          ]}
                        >
                          kkal
                        </AppText>
                      </View>
                      <AppText
                        testID="sesi-calorie-rate"
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.72}
                        style={[
                          styles.helper,
                          { color: tokens.textSecondary },
                        ]}
                      >
                        {formatAngka(summary.caloriesPerMinute)} kkal/menit · MET{' '}
                        {formatMet(exercise.met)} ·{' '}
                        {formatBerat(profile.beratKg)} kg
                      </AppText>
                    </View>
                  </View>
                </View>

                <View
                  testID="sesi-panel-target"
                  style={[styles.panel, { width: panelWidth }]}
                >
                  <View
                    style={[
                      styles.panelContent,
                      { gap: isCompactHeight ? spacing.sm : spacing.lg },
                    ]}
                  >
                    <View style={styles.panelTopRow}>
                      <AppText
                        variant="label"
                        style={{ color: tokens.accentSecondary }}
                      >
                        Target mingguan · termasuk sesi ini
                      </AppText>
                      <AppText
                        testID="sesi-weekly-percent"
                        variant="label"
                        style={{ color: tokens.textSecondary }}
                      >
                        {weeklyPercent}%
                      </AppText>
                    </View>

                    <View style={styles.weeklyValueRow}>
                      <AppText
                        testID="sesi-weekly-value"
                        numeric
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.7}
                        style={[
                          styles.weeklyValue,
                          { color: tokens.textPrimary },
                        ]}
                      >
                        {formatAngka(Math.floor(summary.weeklyMinutes))} /{' '}
                        {formatAngka(summary.weeklyTargetMinutes)}
                      </AppText>
                      <AppText
                        variant="bodyStrong"
                        style={[
                          styles.weeklyUnit,
                          { color: tokens.textSecondary },
                        ]}
                      >
                        menit
                      </AppText>
                    </View>

                    <ProgressBar
                      value={summary.weeklySecondsWithActive}
                      max={summary.weeklyTargetSeconds}
                      color={tokens.accentSecondary}
                      height={10}
                      accessibilityLabel="Progres target mingguan"
                      testID="sesi-weekly-progress"
                    />

                    <AppText
                      testID="sesi-weekly-note"
                      style={[styles.helper, { color: tokens.textSecondary }]}
                    >
                      {weeklyNote}
                    </AppText>

                    <View
                      style={[
                        styles.divider,
                        { backgroundColor: tokens.borderSubtle },
                      ]}
                    />

                    <View style={styles.pointsHeaderRow}>
                      <View style={styles.pointsCopy}>
                        <AppText
                          variant="label"
                          style={{ color: tokens.accentPrimary }}
                        >
                          Estimasi poin
                        </AppText>
                        <AppText
                          testID="sesi-points-note"
                          style={[
                            styles.helper,
                            { color: tokens.textSecondary },
                          ]}
                        >
                          {pointsNote}
                        </AppText>
                      </View>
                      <View style={styles.pointsTotalWrap}>
                        <AppText
                          testID="sesi-points-total"
                          numeric
                          numberOfLines={1}
                          style={[
                            styles.pointsTotal,
                            { color: tokens.accentPrimary },
                          ]}
                        >
                          {formatAngka(summary.pointsTotal)}
                        </AppText>
                        <AppText
                          variant="label"
                          style={{ color: tokens.textSecondary }}
                        >
                          poin
                        </AppText>
                      </View>
                    </View>

                    <View style={styles.breakdown}>
                      <View style={styles.breakdownRow}>
                        <AppText
                          style={[
                            styles.breakdownLabel,
                            { color: tokens.textSecondary },
                          ]}
                        >
                          Poin dasar
                        </AppText>
                        <AppText
                          testID="sesi-points-base"
                          numeric
                          style={[
                            styles.breakdownValue,
                            { color: tokens.textPrimary },
                          ]}
                        >
                          {formatAngka(summary.pointsBase)}
                        </AppText>
                      </View>
                      <View style={styles.breakdownRow}>
                        <AppText
                          style={[
                            styles.breakdownLabel,
                            { color: tokens.textSecondary },
                          ]}
                        >
                          Bonus harian
                        </AppText>
                        <AppText
                          testID="sesi-points-daily"
                          numeric
                          style={[
                            styles.breakdownValue,
                            { color: tokens.textPrimary },
                          ]}
                        >
                          +{formatAngka(summary.pointsDaily)}
                        </AppText>
                      </View>
                      <View style={styles.breakdownRow}>
                        <AppText
                          style={[
                            styles.breakdownLabel,
                            { color: tokens.textSecondary },
                          ]}
                        >
                          Bonus mingguan
                        </AppText>
                        <AppText
                          testID="sesi-points-weekly"
                          numeric
                          style={[
                            styles.breakdownValue,
                            { color: tokens.textPrimary },
                          ]}
                        >
                          +{formatAngka(summary.pointsWeekly)}
                        </AppText>
                      </View>
                    </View>
                  </View>
                </View>
              </ScrollView>

              <View style={styles.pageDots} testID="sesi-page-dots">
                {[0, 1].map((index) => {
                  const active = panelIndex === index;
                  return (
                    <Pressable
                      key={index}
                      accessibilityRole="button"
                      accessibilityLabel={
                        index === 0
                          ? 'Panel 1: timer dan kalori'
                          : 'Panel 2: target mingguan dan estimasi poin'
                      }
                      accessibilityState={{ selected: active }}
                      aria-pressed={active}
                      onPress={() => goToPanel(index)}
                      testID={`sesi-page-dot-${index}`}
                      style={styles.dotButton}
                    >
                      <View
                        style={[
                          styles.dot,
                          {
                            width: active ? 22 : 8,
                            backgroundColor: active
                              ? tokens.accentPrimary
                              : tokens.borderSubtle,
                          },
                        ]}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.bottomZone} testID="sesi-bottom-zone">
              <View style={styles.controlsRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={isRunning ? 'Jeda sesi' : 'Lanjutkan sesi'}
                  accessibilityState={{ disabled: locked }}
                  disabled={locked}
                  onPress={handleTogglePause}
                  testID="sesi-pause-toggle"
                  style={({ pressed }) => [
                    styles.pauseButton,
                    {
                      backgroundColor: pausePalette.background,
                      borderColor: pausePalette.border,
                      opacity: pressed ? 0.82 : 1,
                    },
                  ]}
                >
                  <AppIcon
                    name={isRunning ? 'pause' : 'play'}
                    size={24}
                    color={pausePalette.foreground}
                  />
                  <AppText
                    testID="sesi-pause-label"
                    variant="bodyStrong"
                    numberOfLines={1}
                    style={[
                      styles.controlLabel,
                      { color: pausePalette.foreground },
                    ]}
                  >
                    {isRunning ? 'Jeda' : 'Lanjut'}
                  </AppText>
                </Pressable>

                <HoldButton
                  label="Stop & Simpan"
                  holdingLabel="Tahan…"
                  icon="stop"
                  variant="danger"
                  orientation="vertical"
                  holdDurationMs={HOLD_DURATION_MS}
                  disabled={locked}
                  onComplete={handleStop}
                  style={styles.stopButton}
                  testID="sesi-stop-hold"
                />
              </View>

              <AppText
                testID="sesi-control-hint"
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[styles.bottomHint, { color: tokens.textSecondary }]}
              >
                {summary.elapsedSeconds < MIN_SESSION_SECONDS
                  ? 'Latihan minimal 1 menit agar tersimpan'
                  : panelIndex === 0
                    ? 'Geser ke kiri untuk melihat target'
                    : 'Geser ke kanan untuk melihat timer'}
              </AppText>
            </View>
          </View>
        </SafeAreaView>
      </View>

      {locked ? (
        <LockOverlay
          exercise={exercise}
          summary={summary}
          timerSize={timerSize}
          horizontalPadding={horizontalPadding}
          onUnlock={handleUnlock}
        />
      ) : null}
    </>
  );
}

interface StopRejectedDialogProps {
  exercise: ExerciseDef;
  summary: StopRejectedSummary;
  horizontalPadding: number;
  onContinue: () => void;
  onDiscard: () => void;
}

function StopRejectedDialog({
  exercise,
  summary,
  horizontalPadding,
  onContinue,
  onDiscard,
}: StopRejectedDialogProps) {
  const { tokens } = useTheme();

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={onContinue}
    >
      <SafeAreaView
        edges={['top', 'bottom', 'left', 'right']}
        style={[styles.flex, styles.rejectOverlay]}
      >
        <ScrollView
          contentContainerStyle={[
            styles.stopShell,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          <View
            testID="sesi-stop-rejected"
            style={[
              styles.stopCard,
              {
                backgroundColor: tokens.bgSurface,
                borderColor: tokens.borderSubtle,
              },
            ]}
          >
            <View
              style={[
                styles.stopIcon,
                {
                  backgroundColor: tokens.bgPrimary,
                  borderColor: tokens.accentSecondary,
                },
              ]}
            >
              <AppIcon
                name="hourglass-outline"
                size={32}
                color={tokens.accentSecondary}
              />
            </View>
            <AppText
              variant="display"
              style={[styles.rejectTitle, { color: tokens.textPrimary }]}
            >
              Akhiri latihan?
            </AppText>
            <AppText
              testID="sesi-stop-rejected-message"
              style={[styles.stopNote, { color: tokens.textPrimary }]}
            >
              Durasi latihanmu baru {formatAngka(summary.durationSeconds)} detik.
            </AppText>
            <AppText
              style={[styles.stopNote, { color: tokens.textSecondary }]}
            >
              Latihan di bawah 1 menit belum dapat disimpan.
            </AppText>
            <AppText
              variant="bodyStrong"
              numberOfLines={1}
              style={{ color: tokens.textSecondary }}
            >
              {exercise.nama}
            </AppText>
            <View style={styles.rejectMetrics}>
              <AppText
                testID="sesi-stop-rejected-duration"
                numeric
                style={[styles.rejectMetric, { color: tokens.textPrimary }]}
              >
                {formatMenitDetik(summary.durationSeconds)}
              </AppText>
              <AppText
                testID="sesi-stop-rejected-calories"
                numeric
                style={[styles.stopSubMetric, { color: tokens.textSecondary }]}
              >
                {formatAngka(summary.calories)} kkal
              </AppText>
            </View>
            <Button
              label="Lanjutkan sesi"
              icon="play"
              size="lg"
              fullWidth
              onPress={onContinue}
              testID="sesi-stop-rejected-continue"
            />
            <Button
              label="Keluar tanpa menyimpan"
              variant="secondary"
              textStyle={{ color: tokens.accentDanger }}
              fullWidth
              onPress={onDiscard}
              testID="sesi-stop-discard"
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function StartingView() {
  const { width } = useWindowDimensions();
  const horizontalPadding = width <= 320 ? spacing.md : spacing.lg;

  return (
    <SafeAreaView
      edges={['top', 'bottom', 'left', 'right']}
      style={styles.flex}
    >
      <View
        testID="sesi-starting"
        style={[
          styles.shell,
          styles.startingShell,
          { paddingHorizontal: horizontalPadding },
        ]}
      >
        <LoadingState label="Menyiapkan sesi…" />
      </View>
    </SafeAreaView>
  );
}

export default function ActiveSessionScreen() {
  const { tokens } = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const params = useLocalSearchParams<{ exerciseId?: string; step?: string; subOption?: string }>();
  const exerciseId =
    typeof params.exerciseId === 'string' ? params.exerciseId : '';
  const exercise = getExerciseById(exerciseId);

  const activeSession = useActiveSessionStore((state) => state.activeSession);
  const startSession = useActiveSessionStore((state) => state.startSession);
  const clearActiveSession = useActiveSessionStore(
    (state) => state.clearActiveSession,
  );
  const [finalized, setFinalized] = useState(false);
  const [stopRejected, setStopRejected] = useState<StopRejectedSummary | null>(
    null,
  );
  const horizontalPadding = width <= 320 ? spacing.md : spacing.lg;

  const goBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/olahraga');
    }
  }, [router]);

  useEffect(() => {
    if (finalized) {
      return;
    }

    if (activeSession !== null) {
      if (getExerciseById(activeSession.exerciseId) === undefined) {
        clearActiveSession();
        return;
      }
      if (
        exercise === undefined ||
        activeSession.exerciseId !== exercise.id
      ) {
        router.replace(`/sesi/${activeSession.exerciseId}`);
      }
      return;
    }

    if (exercise !== undefined) {
      const profileState = useProfileStore.getState();
      const key = currentProgramKey(
        profileState.programRun,
        useSessionStore.getState().sessions,
        exercise.id,
        params.step,
        profileState.customPrograms ?? [],
      );
      const cleanSubOption =
        typeof params.subOption === 'string' && params.subOption.trim().length > 0
          ? params.subOption.trim()
          : undefined;
      startSession(createSessionId(), exercise.id, Date.now(), key, cleanSubOption);
    }
  }, [
    activeSession,
    clearActiveSession,
    exercise,
    finalized,
    router,
    startSession,
    params.step,
    params.subOption,
  ]);

  const resumeAfterDialog = useRef(false);
  const handleStopped = useCallback(
    (summary: StoppedSummary) => {
      if (finalized || activeSession === null || exercise === undefined) {
        return;
      }
      const result = finalizeSession({
        sessionId: activeSession.sessionId,
        exerciseId: exercise.id,
        subOption: activeSession.subOption,
        mode: 'timer',
        programStep: activeSession.programStep,
        startedAt: activeSession.startedAt,
        endedAt: Date.now(),
        durationSeconds: summary.durationSeconds,
      });
      if (!result.accepted) {
        resumeAfterDialog.current = activeSession.status === 'running';
        useActiveSessionStore.getState().pauseSession();
        setStopRejected({ ...summary, message: result.message });
        return;
      }
      setFinalized(true);
      setStopRejected(null);
      clearActiveSession();
      router.replace({
        pathname: '/sesi/ringkasan',
        params: { sessionId: result.session.id },
      });
    },
    [activeSession, clearActiveSession, exercise, finalized, router],
  );

  const handleRequestExitShort = useCallback(
    (summary: StoppedSummary) => {
      if (finalized || activeSession === null || exercise === undefined) {
        return;
      }
      resumeAfterDialog.current = activeSession.status === 'running';
      useActiveSessionStore.getState().pauseSession();
      setStopRejected({ ...summary, message: 'Latihan di bawah 1 menit belum dapat disimpan.' });
    },
    [activeSession, exercise, finalized],
  );

  return (
    <View
      testID="screen-sesi"
      style={[styles.root, { backgroundColor: tokens.bgPrimary }]}
    >
      {exercise === undefined ? (
        <SafeAreaView
          edges={['top', 'bottom', 'left', 'right']}
          style={styles.flex}
        >
          <View
            style={[
              styles.shell,
              styles.startingShell,
              { paddingHorizontal: horizontalPadding },
            ]}
          >
            <EmptyState
              icon="help-circle-outline"
              title="Olahraga tidak ditemukan"
              description="Kembali ke katalog untuk memilih olahraga lain."
              actionLabel="Kembali"
              actionTestID="sesi-back"
              onAction={goBack}
              testID="sesi-not-found"
            />
          </View>
        </SafeAreaView>
      ) : activeSession === null || activeSession.exerciseId !== exercise.id ? (
        <StartingView />
      ) : (
        <ActiveWorkout
          key={activeSession.sessionId}
          activeSession={activeSession}
          exercise={exercise}
          onStopped={handleStopped}
          onRequestExitShort={handleRequestExitShort}
        />
      )}
      {stopRejected !== null && exercise !== undefined ? (
        <StopRejectedDialog
          exercise={exercise}
          summary={stopRejected}
          horizontalPadding={horizontalPadding}
          onContinue={() => {
            if (resumeAfterDialog.current) useActiveSessionStore.getState().resumeSession();
            setStopRejected(null);
          }}
          onDiscard={() => {
            setFinalized(true);
            setStopRejected(null);
            clearActiveSession();
            goBack();
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_SHELL_WIDTH,
    alignSelf: 'center',
  },
  startingShell: {
    justifyContent: 'center',
  },
  topZone: {
    flex: 15,
    minHeight: 112,
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xxs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  exerciseName: {
    flex: 1,
    minWidth: 0,
    fontFamily: fonts.displayBold,
    fontSize: 18,
    lineHeight: 21,
    letterSpacing: 0.1,
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  clock: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  batteryWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  batteryText: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 34,
    paddingHorizontal: spacing.sm,
    borderWidth: 0,
    borderRadius: radius.pill,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: radius.pill,
  },
  statusText: {
    fontSize: 11,
    letterSpacing: 0.2,
  },
  lockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  middleZone: {
    flex: 60,
    minHeight: 0,
  },
  panels: {
    flex: 1,
  },
  panelsContent: {
    alignItems: 'stretch',
  },
  panel: {
    height: '100%',
  },
  panelContent: {
    flex: 1,
    justifyContent: 'center',
    paddingLeft: spacing.md,
    paddingRight: spacing.xxs,
  },
  panelTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  panelHeading: {
    flexShrink: 1,
    gap: 2,
  },
  intensityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 28,
    maxWidth: '55%',
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  intensityDot: {
    width: 6,
    height: 6,
    borderRadius: radius.pill,
  },
  timer: {
    fontFamily: fonts.displayExtraBold,
    letterSpacing: 0.5,
    textAlign: 'left',
  },
  timerPausedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  calorieBlock: {
    gap: 2,
  },
  calorieRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  calorieValue: {
    fontFamily: fonts.displayExtraBold,
    letterSpacing: 0.3,
  },
  calorieUnit: {
    paddingBottom: 5,
    fontSize: 15,
  },
  helper: {
    fontSize: 12,
    lineHeight: 17,
  },
  weeklyValueRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  weeklyValue: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: 0.3,
  },
  weeklyUnit: {
    paddingBottom: 5,
    fontSize: 15,
  },
  divider: {
    height: 1,
    width: '100%',
  },
  pointsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  pointsCopy: {
    flex: 1,
    gap: 2,
  },
  pointsTotalWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  pointsTotal: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: 0.3,
  },
  breakdown: {
    gap: 4,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  breakdownLabel: {
    fontSize: 12,
    lineHeight: 17,
  },
  breakdownValue: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 13,
    lineHeight: 18,
  },
  pageDots: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
  },
  dotButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    height: 6,
    borderRadius: radius.pill,
  },
  bottomZone: {
    flex: 25,
    minHeight: 118,
    justifyContent: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.xs,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.sm,
  },
  pauseButton: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderWidth: 1.5,
    borderRadius: radius.md,
  },
  controlLabel: {
    fontSize: 14,
    lineHeight: 18,
  },
  stopButton: {
    flex: 1,
    minHeight: 72,
  },
  bottomHint: {
    textAlign: 'center',
    fontSize: 12,
    lineHeight: 16,
  },
  edgeTrack: {
    position: 'absolute',
    left: 0,
    top: spacing.xs,
    bottom: spacing.xs,
    width: 5,
    borderRadius: radius.pill,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  edgeFill: {
    width: '100%',
    borderRadius: radius.pill,
  },
  lockOverlay: {
    zIndex: 20,
    elevation: 20,
  },
  lockShell: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 36,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderRadius: radius.pill,
  },
  lockExercise: {
    fontSize: 15,
    textAlign: 'center',
  },
  unlockButton: {
    width: '100%',
    maxWidth: 300,
    minHeight: 112,
    marginTop: spacing.xs,
  },
  stopShell: {
    flexGrow: 1,
    paddingVertical: spacing.md,
    justifyContent: 'center',
  },
  rejectOverlay: {
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
  },
  rejectMetrics: {
    alignItems: 'center',
    gap: 2,
  },
  rejectTitle: {
    fontSize: 28,
    lineHeight: 32,
    textAlign: 'center',
  },
  rejectMetric: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 44,
    lineHeight: 48,
    letterSpacing: 0.5,
  },
  stopCard: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    borderWidth: 1.5,
    borderRadius: radius.lg,
  },
  stopIcon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderRadius: radius.pill,
  },
  stopTitle: {
    fontSize: 26,
    lineHeight: 30,
    textAlign: 'center',
  },
  stopMetric: {
    fontFamily: fonts.displayExtraBold,
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: 0.5,
  },
  stopSubMetric: {
    fontFamily: fonts.bodySemiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  stopNote: {
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
});
