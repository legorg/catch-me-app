import { useEffect, useMemo, useState } from 'react';

import type { GameResultResponse } from './api/types';
import { routeMarkers } from './lobby';
import { REPLAY_SPEEDS, replayLegend, replayPlayerMarkers, replayTracks, tailAt } from './replay';
import { replayJokerOverlays } from './replay-jokers';

/** How often the playing replay moves on, in real milliseconds. */
const TICK_MS = 100;

/** The replay clock (game milliseconds since the start) and what the map shows at that time. */
export function useReplay(result: GameResultResponse) {
  const duration = Date.parse(result.endedAt) - Date.parse(result.startsAt);
  const tracks = useMemo(() => replayTracks(result), [result]);
  const legend = useMemo(() => replayLegend(result), [result]);
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<number>(REPLAY_SPEEDS[1]);
  // Stops by itself at the end; pressing play there starts over.
  const running = playing && at < duration;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setAt((previous) => Math.min(previous + TICK_MS * speed, duration)), TICK_MS);
    return () => clearInterval(timer);
  }, [running, speed, duration]);

  const toggle = () => {
    if (running) {
      setPlaying(false);
      return;
    }
    if (at >= duration) setAt(0);
    setPlaying(true);
  };
  const seek = (time: number) => setAt(Math.min(Math.max(time, 0), duration));

  const jokers = replayJokerOverlays({ result, start: Date.parse(result.startsAt), legend, tracks }, at);
  // Joker results below the players, so a dot is never hidden behind a pin.
  const markers = [...routeMarkers(result.route), ...jokers.markers, ...replayPlayerMarkers(tracks, at)];
  const lines = [
    ...jokers.lines,
    ...tracks.map((track) => ({ id: track.playerId, coordinates: tailAt(track.points, at), color: track.color })).filter((line) => line.coordinates.length >= 2),
  ];

  return { at, duration, running, speed, setSpeed, toggle, seek, markers, lines, circles: jokers.circles, highlights: jokers.highlights, legend };
}
