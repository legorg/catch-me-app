import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { ApiError, getGameState } from '@/api/client';
import { gameDestination } from '@/game-state';
import { playerSession } from '@/player-session';

/**
 * Whenever the home screen gets focus, looks for a game that is still the player's (a saved token whose game has
 * not ended): where it continues, the lobby or the game screen, or null. Unlike useResumeGame this never
 * navigates by itself, so coming home on purpose stays possible; `resume` goes back in. Unknown tokens are forgotten.
 */
export function useRunningGame() {
  const [destination, setDestination] = useState<'/game' | '/lobby' | null>(null);

  useFocusEffect(useCallback(() => {
    let current = true;
    void (async () => {
      const token = await playerSession.restore();
      if (!token) {
        if (current) setDestination(null);
        return;
      }
      try {
        const state = await getGameState(token);
        const next = gameDestination(state);
        if (current) setDestination(next === '/game' || next === '/lobby' ? next : null);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) playerSession.clear();
        if (current) setDestination(null);
      }
    })();
    return () => { current = false; };
  }, []));

  const resume = () => {
    if (destination) router.replace(destination);
  };
  return { destination, resume };
}
