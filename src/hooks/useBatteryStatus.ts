import * as Battery from 'expo-battery';
import { useEffect, useState } from 'react';

export interface BatteryStatus {
  levelPercent: number | null;
  charging: boolean;
}

function toPercent(level: number): number | null {
  if (!Number.isFinite(level) || level < 0) {
    return null;
  }
  return Math.max(0, Math.min(100, Math.round(level * 100)));
}

function isCharging(state: Battery.BatteryState): boolean {
  return (
    state === Battery.BatteryState.CHARGING ||
    state === Battery.BatteryState.FULL
  );
}

export function useBatteryStatus(): BatteryStatus {
  const [status, setStatus] = useState<BatteryStatus>({
    levelPercent: null,
    charging: false,
  });

  useEffect(() => {
    let mounted = true;

    async function load(): Promise<void> {
      try {
        const [level, state] = await Promise.all([
          Battery.getBatteryLevelAsync(),
          Battery.getBatteryStateAsync(),
        ]);
        if (mounted) {
          setStatus({
            levelPercent: toPercent(level),
            charging: isCharging(state),
          });
        }
      } catch {
        if (mounted) {
          setStatus({ levelPercent: null, charging: false });
        }
      }
    }

    load().catch(() => undefined);

    let levelSubscription: Battery.Subscription | undefined;
    let stateSubscription: Battery.Subscription | undefined;

    try {
      levelSubscription = Battery.addBatteryLevelListener((event) => {
        if (!mounted) {
          return;
        }
        const levelPercent = toPercent(event.batteryLevel);
        if (levelPercent !== null) {
          setStatus((current) => ({ ...current, levelPercent }));
        }
      });
      stateSubscription = Battery.addBatteryStateListener((event) => {
        if (!mounted) {
          return;
        }
        setStatus((current) => ({
          ...current,
          charging: isCharging(event.batteryState),
        }));
      });
    } catch {
      levelSubscription?.remove();
      stateSubscription?.remove();
    }

    return () => {
      mounted = false;
      try {
        levelSubscription?.remove();
      } catch {
        // Subscription may already be detached by the native module.
      }
      try {
        stateSubscription?.remove();
      } catch {
        // Subscription may already be detached by the native module.
      }
    };
  }, []);

  return status;
}
