import type { Coordinates, GameResultResponse } from './api/types';
import type { CellHighlight, MapCircle, MapLine, MapMarker } from './components/playground-map';
import { translate } from './i18n';
import { JOKER_TITLE_KEYS } from './joker-settings';
import { clockTime, compassArrow, TRAP_COLORS, TRAP_RADIUS_METERS, ZONE_COLORS, type TrapStatus } from './lobby';
import { cellAt, cellCenter } from './playground';
import { positionAt, teamColor, type ReplayLegendEntry, type ReplayTrack } from './replay';

/** Game time a joker result that shows one moment stays fully visible. */
export const SNAPSHOT_MS = 5 * 60_000;
/** Game time a result stays pale after its lifecycle ended, before it disappears. */
export const AFTERGLOW_MS = 10 * 60_000;

type ResultJoker = GameResultResponse['jokers'][number];

export type ReplayOverlays = { markers: MapMarker[]; lines: MapLine[]; circles: MapCircle[]; highlights: CellHighlight[] };

type Phase = 'hidden' | 'active' | 'faded';

/** Visible from `from`, fully until `until` (open-ended without), then pale for AFTERGLOW_MS. */
export function phaseAt(at: number, from: number, until?: number): Phase {
  if (at < from) return 'hidden';
  if (until === undefined || at < until) return 'active';
  return at < until + AFTERGLOW_MS ? 'faded' : 'hidden';
}

/** Everything replay needs about the game besides `at`; built once per result. */
export type ReplayJokerContext = {
  result: GameResultResponse;
  start: number;
  legend: ReplayLegendEntry[];
  tracks: ReplayTrack[];
};

/** Every joker result visible at `at` (ms since the start), each in the color of the team that used it. */
export function replayJokerOverlays(context: ReplayJokerContext, at: number): ReplayOverlays {
  const overlays: ReplayOverlays = { markers: [], lines: [], circles: [], highlights: [] };
  context.result.jokers.forEach((joker, index) => addJoker(overlays, context, joker, `replay-joker-${index}`, at));
  return overlays;
}

function addJoker(overlays: ReplayOverlays, context: ReplayJokerContext, joker: ResultJoker, id: string, at: number) {
  const { result, legend } = context;
  const ms = (iso: string) => Date.parse(iso) - context.start;
  const usedAt = ms(joker.usedAt);
  const title = translate(JOKER_TITLE_KEYS[joker.kind]);
  const owner = 'hunterTeam' in joker ? joker.hunterTeam : joker.usedBy.name;
  const used = translate('replay.joker.used', { joker: title, owner, time: clockTime(joker.usedAt, true) });
  const color = 'hunterTeam' in joker ? teamColor(legend, 'hunter', joker.hunterTeam) : teamColor(legend, 'runner');
  const name = (playerId: string) => result.players.find((p) => p.playerId === playerId)?.name ?? '';
  switch (joker.kind) {
    case 'showRunners':
    case 'showHunters': {
      const phase = phaseAt(at, usedAt, usedAt + SNAPSHOT_MS);
      if (phase === 'hidden') return;
      joker.positions.forEach((position) => overlays.markers.push({
        id: `${id}-${position.playerId}`, coordinate: { latitude: position.latitude, longitude: position.longitude },
        title: name(position.playerId), description: used, color, icon: 'eye', faded: phase === 'faded',
      }));
      return;
    }
    case 'queryZone': {
      const phase = phaseAt(at, usedAt, usedAt + SNAPSHOT_MS);
      if (phase === 'hidden') return;
      const zoneTitle = translate(joker.found ? 'joker.zoneFound' : 'joker.zoneEmpty', { cell: joker.cell });
      overlays.highlights.push({ cell: joker.cell, title: zoneTitle, color: joker.found ? ZONE_COLORS.found : ZONE_COLORS.empty, faded: phase === 'faded' });
      overlays.markers.push({
        id, coordinate: cellCenter(result.playground, joker.cell), title: zoneTitle, description: used, color,
        icon: joker.found ? 'checkmark' : 'close', faded: phase === 'faded',
      });
      return;
    }
    case 'compass': {
      const phase = phaseAt(at, usedAt, usedAt + SNAPSHOT_MS);
      if (phase === 'hidden') return;
      const faded = phase === 'faded';
      const length = result.playground.cellSizeMeters;
      overlays.markers.push({ id, coordinate: joker.origin, title, description: used, color, dot: true, faded });
      joker.bearings.forEach((bearing, index) => {
        const arrow = compassArrow(joker.origin, bearing.degrees, length);
        overlays.lines.push({ id: `${id}-${index}`, coordinates: arrow, color, faded });
        if (!bearing.playerId) return;
        const runner = name(bearing.playerId);
        overlays.markers.push({
          id: `${id}-${index}-${bearing.playerId}`, coordinate: arrow[1], title: runner,
          description: translate('replay.compass.bearing', { degrees: bearing.degrees, used }), color, label: [...runner][0]?.toUpperCase() ?? '', dot: true, faded,
        });
      });
      return;
    }
    case 'trap': {
      const triggeredAt = joker.triggeredAt ? ms(joker.triggeredAt) : undefined;
      const phase = phaseAt(at, usedAt, triggeredAt === undefined ? undefined : triggeredAt + SNAPSHOT_MS);
      if (phase === 'hidden') return;
      const faded = phase === 'faded';
      const status: TrapStatus = triggeredAt !== undefined && at >= triggeredAt ? 'triggered' : at >= ms(joker.activeAt) ? 'active' : 'waiting';
      overlays.circles.push({ id, center: joker.point, radius: TRAP_RADIUS_METERS, color: TRAP_COLORS[status], faded });
      const lifecycle = [
        used,
        translate('replay.trap.active', { time: clockTime(joker.activeAt, true) }),
        ...(joker.triggeredAt ? [translate(joker.triggeredBy ? 'replay.trap.triggeredBy' : 'replay.trap.triggered', {
          time: clockTime(joker.triggeredAt, true), name: joker.triggeredBy?.name ?? '',
        })] : []),
      ].join(' · ');
      overlays.markers.push({ id: `${id}-${status}`, coordinate: joker.point, title, description: lifecycle, color, label: '!', dot: true, faded });
      const runner = status === 'triggered' && joker.triggeredBy && triggeredAt !== undefined ? trackPosition(context, joker.triggeredBy.playerId, triggeredAt) : null;
      if (runner) overlays.lines.push({ id: `${id}-trigger`, coordinates: [joker.point, runner], color: TRAP_COLORS.triggered, dashed: true, faded });
      return;
    }
    case 'zoneOnly': {
      if (!joker.revealAt) return;
      const revealAt = ms(joker.revealAt);
      const phase = phaseAt(at, revealAt, revealAt + SNAPSHOT_MS);
      const real = trackPosition(context, joker.usedBy.playerId, revealAt);
      const cell = real && cellAt(result.playground, real);
      if (phase === 'hidden' || !cell) return;
      const zoneTitle = translate('replay.zoneOnly.acted', { name: joker.usedBy.name, cell });
      const time = translate('replay.revealAt', { time: clockTime(joker.revealAt, true), used });
      overlays.highlights.push({ cell, title: zoneTitle, color: ZONE_COLORS.revealed, faded: phase === 'faded' });
      overlays.markers.push({ id, coordinate: cellCenter(result.playground, cell), title: zoneTitle, description: time, color, icon: 'eye-off', faded: phase === 'faded' });
      return;
    }
    case 'fakePosition': {
      // Waits at its point until the reveal it acts on, then links what hunters saw with where the runner was.
      const revealAt = joker.revealAt ? ms(joker.revealAt) : undefined;
      const runnerEnd = context.tracks.find((track) => track.playerId === joker.usedBy.playerId)?.outcome?.at;
      const phase = phaseAt(at, usedAt, revealAt === undefined ? runnerEnd : revealAt + SNAPSHOT_MS);
      if (phase === 'hidden') return;
      const faded = phase === 'faded';
      const acted = revealAt !== undefined && at >= revealAt;
      overlays.markers.push({
        id: `${id}-${acted ? 'acted' : 'pending'}`, coordinate: joker.point, title: translate('joker.fakePosition.marker', { name: joker.usedBy.name }),
        description: acted && joker.revealAt ? translate('replay.fakePosition.acted', { time: clockTime(joker.revealAt, true), used }) : used,
        color, icon: 'eye-off', faded,
      });
      const real = acted && revealAt !== undefined ? trackPosition(context, joker.usedBy.playerId, revealAt) : null;
      if (real) overlays.lines.push({ id: `${id}-real`, coordinates: [joker.point, real], color, dashed: true, faded });
    }
  }
}

/** Where a player was at `at`, from their track. */
function trackPosition(context: ReplayJokerContext, playerId: string, at: number): Coordinates | null {
  const track = context.tracks.find((t) => t.playerId === playerId);
  return track ? positionAt(track.points, at) : null;
}
