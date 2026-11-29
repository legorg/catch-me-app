import { useEffect, useRef } from 'react';
import { Vibration } from 'react-native';

import type { GameStateResponse } from '@/api/types';
import { catchEntries } from '@/lobby';

/** Vibrates when the game starts, whenever a reveal happens, and whenever another runner is caught. */
export function useGameHaptics(state: GameStateResponse | undefined) {
  // The game screen only opens when the countdown ends, so this buzzes once at the start.
  // (iOS ignores the pattern and vibrates once for a fixed time.)
  useEffect(() => {
    Vibration.vibrate([0, 400, 200, 400]);
  }, []);

  // A new nextRevealAt means the previous reveal just happened. The first value seen is not a reveal.
  const revealAt = state?.nextRevealAt;
  const lastRevealAt = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (lastRevealAt.current && revealAt && revealAt !== lastRevealAt.current) Vibration.vibrate(300);
    if (revealAt) lastRevealAt.current = revealAt;
  }, [revealAt]);

  // More caught runners than in the last state: one was just caught. Without a state yet, nobody was just caught.
  // A pattern of its own, and also with notifications off.
  const caught = state ? catchEntries(state).length : null;
  const lastCaught = useRef<number | null>(null);
  useEffect(() => {
    if (caught === null) return;
    if (lastCaught.current !== null && caught > lastCaught.current) Vibration.vibrate([0, 200, 100, 200, 100, 200]);
    lastCaught.current = caught;
  }, [caught]);
}
