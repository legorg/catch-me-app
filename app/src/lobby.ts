import { isGameStateHunterResponse, isGameStateRunnerResponse, isGameStateSpectatorResponse,type Coordinates, type GameRoute, type GameStateHunterResponse, type GameStateResponse, type GameStateRunnerResponse, type JoinCodes, type PlayerResponse, type Playground, type RevealResponse } from './api/types';
import { getLanguage, translate } from './i18n';
import { canShareGameLocation, isActivePlayer, isSpectator } from './game-state';
import { cellAt, cellCenter, offsetPoint, START_RADIUS_METERS } from './playground';
import { game } from './palette.json';

/**
 * Whole seconds until a server timestamp, or null without one.
 * Uses the server's clock (serverTime) plus the time elapsed locally since the
 * response arrived, so a wrong phone clock does not matter.
 */
export function secondsUntil(target: string | undefined, state: GameStateResponse, receivedAt: number, now: number): number | null {
  if (!target) return null;
  const remaining = Date.parse(target) - Date.parse(state.serverTime) - (now - receivedAt);
  return Math.max(0, Math.ceil(remaining / 1000));
}

export function secondsUntilStart(state: GameStateResponse, receivedAt: number, now: number): number | null {
  return secondsUntil(state.startsAt, state, receivedAt, now);
}

/** For callbacks that must be passed but have nothing to do. */
export function noop() {}

/** The lobby's explanation of how the game starts (or, once counting down, what is happening). */
/**
 * Why the game has not started yet, answered with the first reason that applies: the countdown, an empty team,
 * the player's own readiness (`readyBlocker` says what keeps them from it), then the others still not ready.
 * The server starts the countdown once every runner and hunter is ready and both teams have someone (spectators
 * never count). `kind` tells the player whether it is on them ('you'), on others ('waiting'), or starting.
 */
export function lobbyStatus({ players, playerId, countdown, readyBlocker }: {
  players: PlayerResponse[];
  playerId: string;
  countdown: number | null;
  readyBlocker: string | null;
}): { text: string; kind: 'starting' | 'you' | 'waiting' } {
  if (countdown !== null && countdown > 0) return { text: translate('lobby.statusStarting', { seconds: countdown }), kind: 'starting' };
  const playing = players.filter((p) => p.team !== 'spectator');
  if (!playing.some((p) => p.team === 'runner')) return { text: translate('lobby.statusNoRunner'), kind: 'waiting' };
  if (!playing.some((p) => p.team === 'hunter')) return { text: translate('lobby.statusNoHunter'), kind: 'waiting' };
  const me = playing.find((p) => p.playerId === playerId);
  if (me && !me.ready) return { text: readyBlocker ?? translate('lobby.statusTapReady'), kind: 'you' };
  const waiting = playing.filter((p) => !p.ready).map((p) => p.name);
  if (waiting.length === 0) return { text: translate('lobby.statusAllReady'), kind: 'starting' };
  if (waiting.length === 1) return { text: translate('lobby.statusWaitingOne', { name: waiting[0] }), kind: 'waiting' };
  if (waiting.length === 2) return { text: translate('lobby.statusWaitingTwo', { first: waiting[0], second: waiting[1] }), kind: 'waiting' };
  return { text: translate('lobby.statusWaitingMany', { count: waiting.length }), kind: 'waiting' };
}

/** Where the runner stands relative to the start cell check. */
export function startCheckMessage(testMode: boolean, atStart: boolean, metersToStart: number | null): string {
  if (testMode) return translate('lobby.checkDisabled');
  if (atStart) return translate('lobby.atStart');
  if (metersToStart !== null) return translate('lobby.goToStart', { meters: Math.round(metersToStart), radius: START_RADIUS_METERS });
  return translate('lobby.waitingForLocation');
}

export function formatDuration(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function playersByTeam(players: PlayerResponse[]) {
  return {
    runner: players.filter((p) => p.team === 'runner'),
    hunter: players.filter((p) => p.team === 'hunter'),
    spectator: players.filter((p) => p.team === 'spectator'),
  };
}

export const TEAM_LABELS = { runner: 'team.runners', hunter: 'team.hunters', spectator: 'team.spectators' } as const;

/** Share just the selected invitation, never other codes, game IDs or credentials. */
export function joinInvitationMessage(codes: JoinCodes, team: keyof JoinCodes): string {
  return translate('joinCodes.invitation', { team: translate(TEAM_LABELS[team]), code: codes[team] });
}

/** Existing hunter team names, in the order their first member joined. */
export function hunterTeams(players: PlayerResponse[]): string[] {
  return [...new Set(players.flatMap((p) => (p.hunterTeam ? [p.hunterTeam] : [])))];
}

/** The hunters by hunter team, teams in the order their first member joined; hunters without one last (team null). */
export function hunterGroups(players: PlayerResponse[]): { team: string | null; members: PlayerResponse[] }[] {
  const hunters = players.filter((p) => p.team === 'hunter');
  const groups = hunterTeams(hunters).map((team) => ({ team: team as string | null, members: hunters.filter((p) => p.hunterTeam === team) }));
  const loose = hunters.filter((p) => !p.hunterTeam);
  return loose.length > 0 ? [...groups, { team: null, members: loose }] : groups;
}

export const MARKER_COLORS = { me: game.me, teammate: game.teammate, revealed: game.revealed, joker: game.joker, shownHunter: game.shownHunter, caught: game.caught };

export const SPECTATOR_COLORS = { runner: game.runner, hunter: game.hunter };

/** Symbols a pin can carry instead of a number, one per kind of joker result (Ionicons names). */
export type MarkerIcon = 'eye' | 'eye-off' | 'checkmark' | 'close';

export type PlayerMarker = {
  id: string;
  coordinate: { latitude: number; longitude: number };
  title: string;
  description: string;
  color: string;
  label?: string;
  /** A live position, drawn as a dot like the map's own location dot; snapshots (reveals, outcomes) stay pins. */
  dot?: boolean;
  /** A symbol in the pin's head telling the kind of joker result apart, instead of a number. */
  icon?: MarkerIcon;
};

/** Only the authenticated spectator feed, never reconstructed from reveals or jokers. */
export function spectatorMarkers(state: GameStateResponse): PlayerMarker[] {
  if (!isSpectator(state) || state.status !== 'running') return [];
  return [
    ...state.players.flatMap((player) => {
      if (player.team === 'spectator' || !player.position || player.runner?.status === 'caught') return [];
      const { latitude, longitude, accuracyMeters, recordedAt } = player.position;
      const finished = player.runner?.status === 'finished';
      const name = player.playerId === state.playerId ? translate('common.you', { name: player.name }) : player.name;
      return [{
        id: player.playerId,
        coordinate: { latitude, longitude },
        title: translate(finished ? 'spectator.finishedMarker' : player.team === 'runner' ? 'spectator.runnerMarker' : 'spectator.hunterMarker', { name }),
        description: [
          translate(finished ? 'spectator.frozenReport' : 'spectator.latestReport'),
          player.hunterTeam ? translate('lobby.hunterTeam', { name: player.hunterTeam }) : '',
          translate('marker.accuracy', { meters: Math.round(accuracyMeters), time: clockTime(recordedAt, true) }),
        ].filter(Boolean).join(' · '),
        color: SPECTATOR_COLORS[player.team],
        // A finished runner's position is frozen: a pin, not a live dot.
        ...(finished ? { label: '✓' } : { dot: true }),
      }];
    }),
    ...caughtMarkers(state),
  ];
}

/** Map markers for every live position the server allowed this player to see. */
export function playerMarkers(state: GameStateResponse): PlayerMarker[] {
  return state.players.flatMap((p) => {
    if (!p.position || !isActivePlayer(p)) return [];
    const { latitude, longitude, accuracyMeters, recordedAt } = p.position;
    const me = p.playerId === state.playerId;
    return [{
      id: p.playerId,
      coordinate: { latitude, longitude },
      title: me ? translate('common.you', { name: p.name }) : p.name,
      description: translate('marker.accuracy', { meters: Math.round(accuracyMeters), time: clockTime(recordedAt) }),
      color: me ? MARKER_COLORS.me : MARKER_COLORS.teammate,
      dot: true,
    }];
  });
}

/** The last real report at capture, visible to everyone, including the caught runner. */
export function caughtMarkers(state: GameStateResponse): (PlayerMarker & { label: string })[] {
  return state.players.flatMap((player) => player.runner?.status === 'caught' && player.runner.endedAt && player.runner.caughtPosition ? [{
    id: `caught-${player.playerId}`,
    coordinate: { latitude: player.runner.caughtPosition.latitude, longitude: player.runner.caughtPosition.longitude },
    title: translate('catch.marker', { name: player.name }),
    description: translate('catch.markerTime', { time: clockTime(player.runner.endedAt, true) })
      + (isSpectator(state) ? ` · ${translate('marker.accuracy', { meters: Math.round(player.runner.caughtPosition.accuracyMeters), time: clockTime(player.runner.caughtPosition.recordedAt, true) })}` : ''),
    color: MARKER_COLORS.caught,
    label: '×',
  }] : []);
}

/**
 * Markers for every reveal the server sent (hunters only), numbered per runner from 1 (the oldest)
 * up to the newest, which the server sends last. A zone reveal sits in the middle of its cell;
 * one outside the playground has no marker but keeps its number.
 */
export function revealMarkers(state: GameStateResponse): (PlayerMarker & { label: string })[] {
  return state.players.flatMap((p) => (isActivePlayer(p) ? p.reveals ?? [] : []).flatMap((reveal, index) => {
    const coordinate = revealCoordinate(state.playground, reveal);
    if (!coordinate) return [];
    const time = clockTime(reveal.revealedAt, true);
    return [{
      id: `reveal-${p.playerId}-${reveal.revealedAt}`,
      coordinate,
      title: p.name,
      description: reveal.kind === 'zone' ? translate('marker.zoneRevealedAt', { cell: reveal.cell, time }) : translate('marker.revealedAt', { time }),
      color: MARKER_COLORS.revealed,
      label: String(index + 1),
    }];
  }));
}

/** Where a reveal's marker goes: at the position, in the middle of the zone, or nowhere. */
function revealCoordinate(playground: Playground, reveal: RevealResponse): { latitude: number; longitude: number } | null {
  switch (reveal.kind) {
    case 'position':
      return { latitude: reveal.position.latitude, longitude: reveal.position.longitude };
    case 'zone':
      return cellCenter(playground, reveal.cell);
    default:
      return null;
  }
}

/** The cells of zone reveals (runner joker), where hunters saw only the cell and not the position. */
export function revealZones(state: GameStateResponse): { cell: string; title: string; color: string }[] {
  return state.players.flatMap((p) => (isActivePlayer(p) ? p.reveals ?? [] : []).flatMap((reveal) => reveal.kind === 'zone'
    ? [{ cell: reveal.cell, title: p.name, color: ZONE_COLORS.revealed }]
    : []));
}

/** Markers for what the team's used jokers showed: each runner where they were at every use, and every queried zone with its answer. */
export function jokerMarkers(state: GameStateHunterResponse): PlayerMarker[] {
  return [
    ...jokerUses(state.jokers, 'showRunners').flatMap((use, index) => use.positions.filter((position) =>
      isActivePlayer(state.players.find((player) => player.playerId === position.playerId))).map((position) => ({
      id: `joker-showRunners-${index}-${position.playerId}`,
      coordinate: { latitude: position.latitude, longitude: position.longitude },
      title: state.players.find((p) => p.playerId === position.playerId)?.name ?? '',
      description: translate('joker.marker', { time: clockTime(use.usedAt, true) }),
      color: MARKER_COLORS.joker,
      icon: 'eye' as const,
    }))),
    ...jokerUses(state.jokers, 'queryZone').map((use, index) => {
      const { cell, title, color, icon } = queriedZone(use);
      return {
        id: `joker-queryZone-${index}`,
        coordinate: cellCenter(state.playground, cell),
        title,
        description: translate('joker.marker', { time: clockTime(use.usedAt, true) }),
        color,
        icon,
      };
    }),
  ];
}

/** The cells the team queried, colored by the answer: green with a runner inside, red without. */
export function jokerZones(state: GameStateHunterResponse): { cell: string; title: string; color: string }[] {
  return jokerUses(state.jokers, 'queryZone').map(queriedZone);
}

function queriedZone(use: JokerUse<'queryZone'>) {
  return {
    cell: use.cell,
    title: translate(use.found ? 'joker.zoneFound' : 'joker.zoneEmpty', { cell: use.cell }),
    color: use.found ? ZONE_COLORS.found : ZONE_COLORS.empty,
    icon: (use.found ? 'checkmark' : 'close') as MarkerIcon,
  };
}

type Joker = GameStateResponse['jokers'][number];

export type JokerUse<K extends Joker['kind']> = Extract<Joker, { kind: K }>['uses'][number];

/** Every use of one joker kind the player may see, oldest first. */
function jokerUses<K extends Joker['kind']>(jokers: Joker[], kind: K): JokerUse<K>[] {
  return jokers.flatMap((joker) => (joker.kind === kind ? joker.uses as JokerUse<K>[] : []));
}

/** Uses left of one joker: the game's allowance minus the uses the player's team (or the player, for personal jokers) spent. */
export function remainingUses(state: GameStateResponse, joker: Joker): number {
  return Math.max(0, state.jokerSettings[joker.kind].allowance - joker.uses.length);
}

/** The runner jokers that act on the user's next reveal; a runner can have only one of them pending. */
export const REVEAL_JOKER_KINDS: readonly Joker['kind'][] = ['zoneOnly', 'fakePosition'];

/**
 * When the player's own reveal joker (zoneOnly or fakePosition) acts, if it has not yet: it acts at the next reveal
 * when used since the last one. Until then the server refuses the other reveal joker; null when none is pending.
 */
export function pendingRevealJokerAt(state: GameStateResponse): string | null {
  if (!state.nextRevealAt) return null;
  const lastReveal = Date.parse(state.nextRevealAt) - state.revealIntervalMinutes * 60_000;
  const pending = state.jokers.some((joker) => REVEAL_JOKER_KINDS.includes(joker.kind)
    && joker.uses.some((use) => 'usedBy' in use && use.usedBy === state.playerId && Date.parse(use.usedAt) >= lastReveal));
  return pending ? state.nextRevealAt : null;
}

export const ZONE_COLORS = { found: game.zoneFound, empty: game.zoneEmpty, revealed: game.zoneRevealed };

export const SKETCH_COLOR = game.sketch;

/** At most `max` points (at least 2), evenly spread over the line and always keeping its first and last point. */
export function thinPoints<T>(points: T[], max: number): T[] {
  if (points.length <= max) return points;
  return Array.from({ length: max }, (_, i) => points[Math.round((i * (points.length - 1)) / (max - 1))]);
}

/** The lines the player's hunter team, or the runners, drew; the server sends them only to that team. */
export function sketchLines(sketches: GameStateHunterResponse['sketches']): { id: string; coordinates: { latitude: number; longitude: number }[]; color: string }[] {
  return sketches.map((sketch) => ({ id: sketch.sketchId, coordinates: sketch.points, color: SKETCH_COLOR }));
}

/** Arrowhead barbs: their angle to the shaft and their length as a share of it. */
const ARROWHEAD_DEGREES = 25;
const ARROWHEAD_SHARE = 0.25;

/**
 * The compass joker's arrows: one per direction the server sent, from where the hunter stood, all one cell
 * long so they say nothing about the distance. Drawn as one line: the shaft to the tip, then both barbs.
 */
export function compassLines(state: GameStateHunterResponse): { id: string; coordinates: { latitude: number; longitude: number }[]; color: string }[] {
  const length = state.playground.cellSizeMeters;
  return jokerUses(state.jokers, 'compass').flatMap(({ origin, bearings }, use) => bearings.map((bearing, index) => (
    { id: `joker-compass-${use}-${index}`, coordinates: compassArrow(origin, bearing, length), color: MARKER_COLORS.joker }
  )));
}

/** One compass arrow from origin: the shaft to the tip, then both barbs, as one line. */
export function compassArrow(origin: Coordinates, bearing: number, length: number): Coordinates[] {
  const tip = offsetPoint(origin, bearing, length);
  const barb = (side: number) => offsetPoint(tip, bearing + 180 + side * ARROWHEAD_DEGREES, length * ARROWHEAD_SHARE);
  return [origin, tip, barb(-1), tip, barb(1)];
}

/** Where the hunter stood at each compass use, the start of that use's arrows: a dot, never a pin, so it does not read as a sighting. */
export function compassMarkers(state: GameStateHunterResponse): PlayerMarker[] {
  return jokerUses(state.jokers, 'compass').map((use, index) => ({
    id: `joker-compass-${index}`,
    coordinate: use.origin,
    title: translate('joker.compass.title'),
    description: translate('joker.marker', { time: clockTime(use.usedAt, true) }),
    color: MARKER_COLORS.joker,
    dot: true,
  }));
}

/** How close a runner must come to trigger a trap; the server uses the same radius. */
export const TRAP_RADIUS_METERS = 100;

export const TRAP_COLORS = { waiting: game.trapWaiting, active: game.trapActive, triggered: game.trapTriggered };

export type TrapStatus = keyof typeof TRAP_COLORS;

/** Whether a placed trap still waits for its activation, is active, or was triggered, at the server time serverNow (ms). */
export function trapStatus(trap: JokerUse<'trap'>, serverNow: number): TrapStatus {
  if (trap.triggeredAt) return 'triggered';
  return Date.parse(trap.activeAt) <= serverNow ? 'active' : 'waiting';
}

/**
 * Every trap the viewer may see as a circle of the trigger radius, colored by its status: hunters see their team's,
 * spectators every hunter team's (only while running), runners none.
 */
export function trapCircles(state: GameStateResponse, serverNow: number): { id: string; center: { latitude: number; longitude: number }; radius: number; color: string }[] {
  const traps = isGameStateSpectatorResponse(state) ? state.traps : jokerUses(state.jokers, 'trap');
  return traps.map((trap, index) => ({
    id: `joker-trap-${index}`,
    center: trap.point,
    radius: TRAP_RADIUS_METERS,
    color: TRAP_COLORS[trapStatus(trap, serverNow)],
  }));
}

export const TRAP_STATUS_KEYS = { waiting: 'joker.trap.waiting', active: 'joker.trap.active', triggered: 'joker.trap.triggered' } as const;

/**
 * A marker at the middle of every trap circle (the same traps as trapCircles), since the map cannot tap a circle:
 * a tap shows the trap's status and since when, in the status's color.
 */
export function trapMarkers(state: GameStateResponse, serverNow: number): PlayerMarker[] {
  const traps = isGameStateSpectatorResponse(state) ? state.traps : jokerUses(state.jokers, 'trap');
  return traps.map((trap, index) => {
    const status = trapStatus(trap, serverNow);
    return {
      id: `joker-trap-marker-${index}`,
      coordinate: trap.point,
      title: translate('joker.trap.title'),
      description: translate(TRAP_STATUS_KEYS[status], { time: clockTime(status === 'triggered' && trap.triggeredAt ? trap.triggeredAt : trap.activeAt) }),
      color: TRAP_COLORS[status],
      label: '!',
      dot: true,
    };
  });
}

/** The server's clock now: its time in the response plus the time elapsed locally since it arrived. */
export function serverNow(state: GameStateResponse, receivedAt: number, now: number): number {
  return Date.parse(state.serverTime) + (now - receivedAt);
}

/** Colors of the start (southern) and destination (northern) edge rows while choosing a route. */
export const ROUTE_COLORS = { start: game.routeStart, target: game.routeTarget };

/** One color for the start and destination pins, used by no other marker. */
export const ROUTE_PIN_COLOR = game.routePin;

/** The route's start and stop names, falling back to the generic labels. */
export function routeTitles(route: GameRoute): { start: string; stop: string } {
  return { start: route.start.title || translate('lobby.start'), stop: route.stop.title || translate('lobby.target') };
}

/** Why the runners cannot regenerate the route now (the server checks the same), or null if they can. */
export function routeChangeBlocker(state: GameStateRunnerResponse): 'notLobby' | 'noneLeft' | 'runnerReady' | null {
  if (state.status !== 'lobby') return 'notLobby';
  if (state.routeRegenerationsLeft <= 0) return 'noneLeft';
  if (state.players.some((p) => p.team === 'runner' && p.ready)) return 'runnerReady';
  return null;
}

/** Map markers for the route's start and stop. */
export function routeMarkers(route: GameRoute): PlayerMarker[] {
  const titles = routeTitles(route);
  return [
    { id: 'route-start', coordinate: route.start.coordinates, title: titles.start, description: translate('lobby.start'), color: ROUTE_PIN_COLOR },
    { id: 'route-stop', coordinate: route.stop.coordinates, title: titles.stop, description: translate('lobby.target'), color: ROUTE_PIN_COLOR },
  ];
}

/** The requesting runner's own fakePosition points, one per use. */
export function fakePositionMarkers(state: GameStateRunnerResponse): PlayerMarker[] {
  return jokerUses(state.jokers, 'fakePosition').flatMap((use, index) => {
    const runner = state.players.find((player) => player.playerId === use.usedBy);
    return isActivePlayer(runner) ? [{
      id: `joker-fakePosition-${index}`,
      coordinate: use.point,
      title: translate('joker.fakePosition.marker', { name: runner?.name ?? '' }),
      description: translate('joker.marker', { time: clockTime(use.usedAt, true) }),
      color: MARKER_COLORS.joker,
      icon: 'eye-off' as const,
    }] : [];
  });
}

export function shownHunterMarkers(state: GameStateRunnerResponse): PlayerMarker[] {
  return jokerUses(state.jokers, 'showHunters').flatMap((use, index) => use.positions.map((position) => ({
    id: `joker-showHunters-${index}-${position.playerId}`,
    coordinate: { latitude: position.latitude, longitude: position.longitude },
    title: state.players.find((p) => p.playerId === position.playerId)?.name ?? '',
    description: translate('joker.showHunters.marker', { time: clockTime(use.usedAt, true) }),
    color: MARKER_COLORS.shownHunter,
    icon: 'eye' as const,
  })));
}

/** How long an alert stays in the game screen's top card, and is still notified. */
export const ALERT_SECONDS = 5 * 60;

/**
 * Something runners are told about hunters (a zone alert, a hunter team's showRunners use), hunters about their trap,
 * or everyone about a caught runner.
 */
export type GameAlert = { id: string; kind: 'zoneAlert' | 'located' | 'trap' | 'catch'; at: string; text: string };

const ALERT_TITLE_KEYS = { zoneAlert: 'joker.zoneAlert.title', located: 'joker.located.title', trap: 'joker.trap.alertTitle', catch: 'catch.alertTitle' } as const;

/** The requesting runner's zone alerts, oldest first; the hunter's name and team come from the players list. */
export function zoneAlertEntries(state: GameStateResponse): GameAlert[] {
  if (!isGameStateRunnerResponse(state)) return [];
  return state.zoneAlerts.map((alert) => {
    const hunter = state.players.find((p) => p.playerId === alert.hunterId);
    const text = translate('joker.zoneAlert.entry', { name: hunter?.name ?? '', team: hunter?.hunterTeam ?? '', cell: alert.cell, time: clockTime(alert.at) });
    return { id: `zone-alert-${state.sessionId}-${alert.hunterId}`, kind: 'zoneAlert', at: alert.at, text };
  });
}

/** The showRunners uses that included the requesting runner, oldest first. */
export function locatedEntries(state: GameStateResponse): GameAlert[] {
  if (!isGameStateRunnerResponse(state)) return [];
  return state.locatedBy.map((located) => ({
    id: `located-${state.sessionId}-${located.hunterTeam}-${located.at}`,
    kind: 'located',
    at: located.at,
    text: translate('joker.located.entry', { team: located.hunterTeam, time: clockTime(located.at) }),
  }));
}

/** The hunter team's triggered traps, oldest placement first; the cell, never the point. */
export function trapEntries(state: GameStateResponse): GameAlert[] {
  if (!isGameStateHunterResponse(state)) return [];
  return jokerUses(state.jokers, 'trap').flatMap((trap) => trap.triggeredAt ? [{
    id: `trap-${state.sessionId}-${trap.usedAt}`,
    kind: 'trap' as const,
    at: trap.triggeredAt,
    text: translate('joker.trap.alert', { cell: cellAt(state.playground, trap.point) ?? '', time: clockTime(trap.triggeredAt) }),
  }] : []);
}

/** Every caught runner but the player themselves (they marked it), oldest first: everyone in the game is told, by name. */
export function catchEntries(state: GameStateResponse): GameAlert[] {
  return state.players
    .flatMap((player) => player.runner?.status === 'caught' && player.runner.endedAt && player.playerId !== state.playerId ? [{
      id: `catch-${state.sessionId}-${player.playerId}`,
      kind: 'catch' as const,
      at: player.runner.endedAt,
      text: translate('catch.alert', { name: player.name }),
    }] : [])
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
}

const isRecent = (alert: GameAlert, serverNowMs: number) => serverNowMs - Date.parse(alert.at) <= ALERT_SECONDS * 1000;

/** For the top card: the newest alert of each kind while it is at most ALERT_SECONDS old by server time, newest first. */
export function recentAlerts(state: GameStateResponse, serverNowMs: number): string[] {
  return [zoneAlertEntries(state).at(-1), locatedEntries(state).at(-1), trapEntries(state).at(-1)]
    .filter((alert): alert is GameAlert => !!alert && isRecent(alert, serverNowMs))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .map((alert) => alert.text);
}

/**
 * Alerts to notify: recent ones (as for the top card) not notified yet in this app run.
 * The fixed identifier per alert makes a repeat after an app restart replace the earlier
 * notification instead of adding one. Never coordinates, only cells.
 */
export function alertNotifications(state: GameStateResponse, notified: ReadonlySet<string>, serverNowMs: number): { identifier: string; title: string; body: string }[] {
  return [...zoneAlertEntries(state), ...locatedEntries(state), ...trapEntries(state), ...catchEntries(state)]
    .filter((alert) => isRecent(alert, serverNowMs) && !notified.has(alert.id))
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .map((alert) => ({ identifier: alert.id, title: translate(ALERT_TITLE_KEYS[alert.kind]), body: alert.text }));
}

/** How long before a reveal active runners and hunters are warned. */
export const REVEAL_WARNING_SECONDS = 2 * 60;

/**
 * The warning before the next reveal for an active runner or hunter, due at fireAt on the device clock (ms), or null.
 * Like secondsUntil it measures from serverTime, so a wrong phone clock does not matter. Not for
 * intervals that leave no time between reveals, nor once the warning time has passed.
 */
export function revealWarning(state: GameStateResponse, receivedAt: number): { identifier: string; revealAt: string; fireAt: number; title: string; body: string } | null {
  if (!canShareGameLocation(state) || !state.nextRevealAt) return null;
  if (state.revealIntervalMinutes * 60 <= REVEAL_WARNING_SECONDS) return null;
  const fireAt = receivedAt + Date.parse(state.nextRevealAt) - Date.parse(state.serverTime) - REVEAL_WARNING_SECONDS * 1000;
  if (fireAt <= receivedAt) return null;
  return {
    identifier: `reveal-warning-${state.sessionId}`, revealAt: state.nextRevealAt, fireAt,
    title: translate('notification.revealTitle'), body: translate(isGameStateHunterResponse(state) ? 'notification.revealBodyHunter' : 'notification.revealBodyRunner', { minutes: REVEAL_WARNING_SECONDS / 60 }),
  };
}

/** Only runners and spectators receive the shared start and destination. */
export function visibleRoute(state: GameStateResponse): GameRoute | undefined {
  return state.team === 'hunter' ? undefined : state.route;
}

/** Queried zones and zone-only reveals for active hunters; the route is shown by pins only. */
export function gameHighlights(state: GameStateResponse) {
  if (isSpectator(state)) return [];
  if (isGameStateHunterResponse(state)) return [...jokerZones(state), ...revealZones(state)];
  return [];
}

/** Permitted markers, with catch pins last. The device supplies the active player's own live position. */
export function gameMarkers(state: GameStateResponse): PlayerMarker[] {
  if (isSpectator(state)) {
    const route = visibleRoute(state);
    return [...(route ? routeMarkers(route) : []), ...spectatorMarkers(state)];
  }
  return [
    ...(isGameStateRunnerResponse(state) ? [...routeMarkers(state.route), ...fakePositionMarkers(state), ...shownHunterMarkers(state)] : []),
    ...revealMarkers(state),
    ...(isGameStateHunterResponse(state) ? [...jokerMarkers(state), ...compassMarkers(state)] : []),
    ...playerMarkers(state).filter((marker) => marker.id !== state.playerId),
    ...caughtMarkers(state),
  ];
}

export function clockTime(iso: string, seconds = false): string {
  return new Date(iso).toLocaleTimeString(getLanguage(), { hour: '2-digit', minute: '2-digit', second: seconds ? '2-digit' : undefined });
}
