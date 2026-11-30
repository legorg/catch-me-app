import type { Coordinates, GameResultResponse } from './api/types';
import type { MapMarker } from './components/playground-map';
import { getLanguage, translate } from './i18n';
import { clockTime, MARKER_COLORS, SPECTATOR_COLORS } from './lobby';
import { game } from './palette.json';

/** Game time shown behind each player as a tail. */
const TAIL_MS = 30 * 60_000;
/** Game seconds per real second. */
export const REPLAY_SPEEDS = [10, 60, 300] as const;
/** Hunter teams in order of their first member; used again from the start when there are more teams. */
const HUNTER_TEAM_COLORS = game.hunterTeams;

type TimedPoint = { latitude: number; longitude: number; at: number };

/** How a runner left the game: when (ms since the start) and whether caught or finished. */
type ReplayOutcome = { status: 'caught' | 'finished'; at: number; endedAt: string };

export type ReplayTrack = { playerId: string; name: string; color: string; points: TimedPoint[]; outcome?: ReplayOutcome };

/** One legend row: the runners, or one hunter team (without a name for hunters who never chose one). */
export type ReplayLegendEntry = { key: string; team: 'runner' | 'hunter'; hunterTeam?: string; color: string };

/** Local clock time of the same game moment used by the replay map and scrubber. */
export function formatReplayTime(startsAt: string, at: number): string {
  return new Date(Date.parse(startsAt) + at).toLocaleTimeString(getLanguage(), {
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  });
}

/** Runners first, then every hunter team in join order of its first member, each with its color. */
export function replayLegend(result: GameResultResponse): ReplayLegendEntry[] {
  const legend: ReplayLegendEntry[] = [];
  if (result.players.some((p) => p.team === 'runner')) legend.push({ key: 'runner', team: 'runner', color: SPECTATOR_COLORS.runner });
  for (const p of result.players) {
    if (p.team !== 'hunter' || legend.some((entry) => entry.key === hunterKey(p.hunterTeam))) continue;
    const index = legend.filter((entry) => entry.team === 'hunter').length;
    legend.push({ key: hunterKey(p.hunterTeam), team: 'hunter', hunterTeam: p.hunterTeam, color: HUNTER_TEAM_COLORS[index % HUNTER_TEAM_COLORS.length] });
  }
  return legend;
}

function hunterKey(hunterTeam: string | undefined): string {
  return `hunter:${hunterTeam ?? ''}`;
}

/** The legend color of the runners or of one hunter team. */
export function teamColor(legend: ReplayLegendEntry[], team: 'runner' | 'hunter', hunterTeam?: string): string {
  return legend.find((entry) => entry.key === (team === 'runner' ? 'runner' : hunterKey(hunterTeam)))?.color ?? SPECTATOR_COLORS[team];
}

/** Runners' and hunters' tracks with times in milliseconds since the start, in their legend color; spectators have none. */
export function replayTracks(result: GameResultResponse): ReplayTrack[] {
  const start = Date.parse(result.startsAt);
  const legend = replayLegend(result);
  return result.players.flatMap((p) => p.track && (p.team === 'runner' || p.team === 'hunter') ? [{
    playerId: p.playerId,
    name: p.name,
    color: teamColor(legend, p.team, p.hunterTeam),
    points: p.track.map(({ latitude, longitude, recordedAt }) => ({ latitude, longitude, at: Date.parse(recordedAt) - start })),
    ...(p.runner ? { outcome: { status: p.runner.status, at: Date.parse(p.runner.endedAt) - start, endedAt: p.runner.endedAt } } : {}),
  }] : []);
}

/**
 * Every player where they were at `at`: a dot with their initial while playing; from a runner's catch or finish on,
 * a pin at their last position instead, × for caught and ✓ for finished.
 */
export function replayPlayerMarkers(tracks: ReplayTrack[], at: number): MapMarker[] {
  return tracks.flatMap((track) => {
    const coordinate = positionAt(track.points, at);
    if (!coordinate) return [];
    const { outcome } = track;
    if (outcome && at >= outcome.at) {
      const caught = outcome.status === 'caught';
      return [{
        id: `${track.playerId}-${outcome.status}`,
        coordinate,
        title: translate(caught ? 'catch.marker' : 'replay.finishedMarker', { name: track.name }),
        description: translate(caught ? 'catch.markerTime' : 'replay.finishedTime', { time: clockTime(outcome.endedAt, true) }),
        color: caught ? MARKER_COLORS.caught : track.color,
        label: caught ? '×' : '✓',
      }];
    }
    return [{ id: track.playerId, coordinate, title: track.name, description: '', color: track.color, label: [...track.name][0].toUpperCase(), dot: true }];
  });
}

function between(a: TimedPoint, b: TimedPoint, at: number): Coordinates {
  const share = b.at === a.at ? 1 : (at - a.at) / (b.at - a.at);
  return { latitude: a.latitude + (b.latitude - a.latitude) * share, longitude: a.longitude + (b.longitude - a.longitude) * share };
}

/** Index of the last point at or before `at`, or -1. Points are oldest first. */
function lastIndexAt(points: TimedPoint[], at: number): number {
  let low = 0;
  let high = points.length - 1;
  while (low <= high) {
    const middle = (low + high) >> 1;
    if (points[middle].at <= at) low = middle + 1;
    else high = middle - 1;
  }
  return high;
}

/** Where the player was: hidden before the first point, linear between points, staying at the last one. */
export function positionAt(points: TimedPoint[], at: number): Coordinates | null {
  const index = lastIndexAt(points, at);
  if (index < 0) return null;
  const point = points[index];
  const next = points[index + 1];
  return next ? between(point, next, at) : { latitude: point.latitude, longitude: point.longitude };
}

/** The path covered during the `tailMs` before `at`, ending at the current position. */
export function tailAt(points: TimedPoint[], at: number, tailMs = TAIL_MS): Coordinates[] {
  const current = positionAt(points, at);
  if (!current) return [];
  const from = at - tailMs;
  const first = lastIndexAt(points, from);
  const start = first >= 0 ? positionAt(points, from) : null;
  const inside = points.slice(first + 1, lastIndexAt(points, at) + 1).map(({ latitude, longitude }) => ({ latitude, longitude }));
  return [...(start ? [start] : []), ...inside, current];
}
