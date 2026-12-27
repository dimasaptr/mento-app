import {
  planSessionFinalization,
  type FinalizeRequest,
  type FinalizeResult,
} from '@/lib/finalize';
import { useAchievementStore } from '@/store/achievementStore';
import { useLastFinalizeStore } from '@/store/lastFinalizeStore';
import { useProfileStore } from '@/store/profileStore';
import { useProgressStore } from '@/store/progressStore';
import { useSessionStore } from '@/store/sessionStore';

export function finalizeSession(request: FinalizeRequest): FinalizeResult {
  const profile = useProfileStore.getState();
  const sessionStore = useSessionStore.getState();
  const progressStore = useProgressStore.getState();
  const achievementStore = useAchievementStore.getState();

  const result = planSessionFinalization(request, {
    beratKg: profile.beratKg,
    sessions: sessionStore.sessions,
    saldo: progressStore.saldo,
    ledger: progressStore.ledger,
    awardedKeys: progressStore.awardedKeys,
    unlocked: achievementStore.unlocked,
    graceUntil: progressStore.graceUntil,
    now: Date.now(),
  });

  if (!result.accepted) {
    return result;
  }

  if (result.alreadyProcessed) {
    if (
      !sessionStore.sessions.some((session) => session.id === result.session.id)
    ) {
      sessionStore.addSession(result.session);
    }
    const lastFinalize = useLastFinalizeStore.getState();
    if (
      lastFinalize.latest?.session.id === result.session.id &&
      lastFinalize.latest.newAchievements.length > 0
    ) {
      lastFinalize.setLatest({
        ...result,
        newAchievements: lastFinalize.latest.newAchievements,
      });
    } else {
      lastFinalize.setLatest(result);
    }
    return result;
  }

  sessionStore.addSession(result.session);
  progressStore.applyAwardPlan(result.plan);
  if (result.newAchievements.length > 0) {
    achievementStore.unlockAchievements(
      result.newAchievements,
      result.session.id,
      result.session.endedAt,
    );
  }
  useLastFinalizeStore.getState().setLatest(result);
  return result;
}
