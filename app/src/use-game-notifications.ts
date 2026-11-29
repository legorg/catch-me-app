import { useEffect, useState } from 'react';

import type { GameStateResponse } from '@/api/types';
import { canShareGameLocation } from '@/game-state';
import { ensureNotificationPermission, notifyGameAlerts, type NotificationPermission } from '@/game-notifications';

/**
 * While the game runs: asks for the notification permission once and notifies new alerts from every game state;
 * everyone is told about a caught runner, spectators and runners who are out too. The reveal warning stays
 * scheduled only while a runner or hunter actively plays. Returns the permission for active players, whom the
 * game screen tells when it is off; null until known.
 */
export function useGameNotifications(state: GameStateResponse | undefined, receivedAt: number): NotificationPermission | null {
  const running = state?.status === 'running';
  const active = canShareGameLocation(state);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);

  useEffect(() => {
    if (!running) return;
    let current = true;
    void ensureNotificationPermission().then((result) => { if (current) setPermission(result); });
    return () => { current = false; };
  }, [running]);

  useEffect(() => {
    // A caught or finished runner, or a spectator, gets no warning before a reveal that does not concern them:
    // notifyGameAlerts cancels it then, and an ended game is never running.
    if (state) void notifyGameAlerts(state, receivedAt);
  }, [state, receivedAt]);

  return active ? permission : null;
}
