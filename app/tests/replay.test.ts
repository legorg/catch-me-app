import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { GameResultResponse, ResultPlayerResponse } from '../src/api/types';
import { MARKER_COLORS, SPECTATOR_COLORS, TRAP_COLORS, ZONE_COLORS } from '../src/lobby';
import { cellAt, previewPlayground } from '../src/playground';
import { formatReplayTime, positionAt, replayLegend, replayPlayerMarkers, replayTracks, tailAt } from '../src/replay';
import { AFTERGLOW_MS, phaseAt, replayJokerOverlays, SNAPSHOT_MS } from '../src/replay-jokers';

const points = [
  { latitude: 52, longitude: 13, at: 10_000 },
  { latitude: 53, longitude: 14, at: 20_000 },
  { latitude: 53, longitude: 16, at: 60_000 },
];

test('the replay clock shows local hours, minutes and seconds at the selected game moment', () => {
  const start = new Date(2026, 10, 18, 23, 59, 30).toISOString();
  assert.equal(formatReplayTime(start, 0), '23:59:30');
  assert.equal(formatReplayTime(start, 15_000), '23:59:45');
  assert.equal(formatReplayTime(start, 30_000), '00:00:00');
  assert.equal(formatReplayTime(start, 90_000), '00:01:00');
  assert.equal(formatReplayTime(start, 0), '23:59:30', 'seeking back uses the selected time, not the current wall clock');
});

test('a player is hidden before the first point, interpolated between points and stays at the last one', () => {
  assert.equal(positionAt(points, 9_999), null);
  assert.deepEqual(positionAt(points, 10_000), { latitude: 52, longitude: 13 });
  assert.deepEqual(positionAt(points, 15_000), { latitude: 52.5, longitude: 13.5 });
  assert.deepEqual(positionAt(points, 40_000), { latitude: 53, longitude: 15 });
  assert.deepEqual(positionAt(points, 90_000), { latitude: 53, longitude: 16 });
  assert.equal(positionAt([], 0), null);
});

test('the tail covers only the given time before now and ends at the current position', () => {
  assert.deepEqual(tailAt(points, 5_000), []);
  // Whole track so far, since the tail reaches back before the first point.
  assert.deepEqual(tailAt(points, 15_000, 60_000), [{ latitude: 52, longitude: 13 }, { latitude: 52.5, longitude: 13.5 }]);
  // Starts mid-segment 25 s before now.
  assert.deepEqual(tailAt(points, 40_000, 25_000), [{ latitude: 52.5, longitude: 13.5 }, { latitude: 53, longitude: 14 }, { latitude: 53, longitude: 15 }]);
});

test('tracks of runners and hunters are timed from the start; spectators have none', () => {
  const result = {
    startsAt: '2026-11-18T12:00:00Z',
    players: [
      { playerId: 'a'.repeat(32), name: 'Ada', team: 'runner', runner: { status: 'caught', endedAt: '2026-11-18T12:30:00Z' }, track: [{ latitude: 52, longitude: 13, accuracyMeters: 5, recordedAt: '2026-11-18T12:00:05Z' }] },
      { playerId: 'b'.repeat(32), name: 'Bob', team: 'hunter', hunterTeam: 'Pack', track: [] },
      { playerId: 'c'.repeat(32), name: 'Viewer', team: 'spectator' },
    ],
  } as GameResultResponse;
  const [pack] = replayLegend(result).filter((entry) => entry.team === 'hunter');
  assert.deepEqual(replayTracks(result), [
    {
      playerId: 'a'.repeat(32), name: 'Ada', color: SPECTATOR_COLORS.runner, points: [{ latitude: 52, longitude: 13, at: 5_000 }],
      outcome: { status: 'caught', at: 30 * 60_000, endedAt: '2026-11-18T12:30:00Z' },
    },
    { playerId: 'b'.repeat(32), name: 'Bob', color: pack.color, points: [] },
  ]);
});

test('a runner is a dot while playing and a pin with × or ✓ from their catch or finish on', () => {
  const track = (status: 'caught' | 'finished') => ({
    playerId: status, name: 'ada', color: '#2f80ed', points, outcome: { status, at: 30_000, endedAt: '2026-11-18T12:00:30Z' },
  });
  const [playing] = replayPlayerMarkers([track('caught')], 29_999);
  assert.equal(playing.dot, true);
  assert.equal(playing.label, 'A');
  const [caught, finished] = replayPlayerMarkers([track('caught'), track('finished')], 30_000);
  assert.deepEqual([caught.label, caught.color, caught.dot], ['×', MARKER_COLORS.caught, undefined]);
  assert.deepEqual([finished.label, finished.color, finished.dot], ['✓', '#2f80ed', undefined]);
  assert.deepEqual(caught.coordinate, positionAt(points, 30_000));
  assert.deepEqual(replayPlayerMarkers([track('caught')], 5_000), [], 'hidden before the first report');
});

test('each hunter team gets its own color in join order, runners stay blue', () => {
  const hunter = (id: string, hunterTeam?: string): ResultPlayerResponse => ({ playerId: id.repeat(32), name: id, team: 'hunter', ...(hunterTeam ? { hunterTeam } : {}), track: [] });
  const players: ResultPlayerResponse[] = [hunter('b', 'Wolves'), { playerId: 'a'.repeat(32), name: 'Ada', team: 'runner', track: [] }, hunter('c', 'Pack'), hunter('d', 'Wolves'), hunter('e')];
  const result = { startsAt: '2026-11-18T12:00:00Z', players } as GameResultResponse;
  const legend = replayLegend(result);
  assert.deepEqual(legend.map(({ key, team, hunterTeam }) => ({ key, team, hunterTeam })), [
    { key: 'runner', team: 'runner', hunterTeam: undefined },
    { key: 'hunter:Wolves', team: 'hunter', hunterTeam: 'Wolves' },
    { key: 'hunter:Pack', team: 'hunter', hunterTeam: 'Pack' },
    { key: 'hunter:', team: 'hunter', hunterTeam: undefined },
  ]);
  assert.equal(legend[0].color, SPECTATOR_COLORS.runner);
  assert.equal(new Set(legend.map((entry) => entry.color)).size, legend.length);
  const colors = replayTracks(result).map((track) => track.color);
  assert.equal(colors[0], colors[3], 'members of one team share its color');
  assert.notEqual(colors[0], colors[2]);
});

test('a result is visible from its start, fully until its end, then pale for the afterglow', () => {
  assert.equal(phaseAt(999, 1_000, 2_000), 'hidden');
  assert.equal(phaseAt(1_000, 1_000, 2_000), 'active');
  assert.equal(phaseAt(2_000, 1_000, 2_000), 'faded');
  assert.equal(phaseAt(2_000 + AFTERGLOW_MS - 1, 1_000, 2_000), 'faded');
  assert.equal(phaseAt(2_000 + AFTERGLOW_MS, 1_000, 2_000), 'hidden');
  assert.equal(phaseAt(10 * AFTERGLOW_MS, 1_000), 'active', 'open-ended until the game end');
});

const MINUTE = 60_000;
const startsAt = '2026-11-18T12:00:00Z';
const iso = (minutes: number) => new Date(Date.parse(startsAt) + minutes * MINUTE).toISOString().replace('.000Z', 'Z');
const playground = previewPlayground({ latitude: 52.52, longitude: 13.405 });
const ada = 'a'.repeat(32);
// Halfway between Ada's two reports, computed like the replay does.
const adaAt30 = { latitude: 52.52 + (52.53 - 52.52) * 0.5, longitude: 13.405 };
const jokerResult = (jokers: GameResultResponse['jokers']) => {
  const result = {
    startsAt, endedAt: iso(120), playground, jokers,
    players: [
      { playerId: ada, name: 'Ada', team: 'runner', runner: { status: 'caught', endedAt: iso(100) }, track: [
        { latitude: 52.52, longitude: 13.405, accuracyMeters: 5, recordedAt: iso(0) },
        { latitude: 52.53, longitude: 13.405, accuracyMeters: 5, recordedAt: iso(60) },
      ] },
      { playerId: 'b'.repeat(32), name: 'Bob', team: 'hunter', hunterTeam: 'Pack', track: [] },
    ],
  } as GameResultResponse;
  const legend = replayLegend(result);
  return (minutes: number) => replayJokerOverlays({ result, start: Date.parse(startsAt), legend, tracks: replayTracks(result) }, minutes * MINUTE);
};

test('a trap waits, becomes active, triggers with a line to its runner, then fades and disappears', () => {
  const point = { latitude: 52.52, longitude: 13.405 };
  const at = jokerResult([{
    kind: 'trap', usedAt: iso(1), hunterTeam: 'Pack', point, activeAt: iso(21), triggeredAt: iso(30), triggeredBy: { playerId: ada, name: 'Ada' },
  }]);
  assert.deepEqual(at(0.5).circles, []);
  assert.deepEqual(at(2).circles.map((c) => [c.color, c.faded]), [[TRAP_COLORS.waiting, false]]);
  assert.deepEqual(at(25).circles.map((c) => [c.color, c.faded]), [[TRAP_COLORS.active, false]]);
  assert.deepEqual(at(25).lines, [], 'no trigger line before the trigger');
  const triggered = at(30);
  assert.deepEqual(triggered.circles.map((c) => [c.color, c.faded]), [[TRAP_COLORS.triggered, false]]);
  assert.equal(triggered.lines.length, 1);
  assert.equal(triggered.lines[0].dashed, true);
  assert.deepEqual(triggered.lines[0].coordinates[1], adaAt30, "Ada's position at the trigger");
  assert.match(triggered.markers[0].description, /Ada/);
  assert.equal(at(30 + SNAPSHOT_MS / MINUTE).circles[0].faded, true);
  assert.deepEqual(at(30 + (SNAPSHOT_MS + AFTERGLOW_MS) / MINUTE).circles, []);
  const untriggered = jokerResult([{ kind: 'trap', usedAt: iso(1), hunterTeam: 'Pack', point, activeAt: iso(21) }]);
  assert.deepEqual(untriggered(119).circles.map((c) => [c.color, c.faded]), [[TRAP_COLORS.active, false]], 'an untriggered trap stays until the end');
});

test('a fake position waits at its point, then links what hunters saw with the real position', () => {
  const point = { latitude: 52.5, longitude: 13.4 };
  const at = jokerResult([
    { kind: 'fakePosition', usedAt: iso(5), usedBy: { playerId: ada, name: 'Ada' }, point, revealAt: iso(30) },
    // Never acted, so nothing to show for it.
    { kind: 'zoneOnly', usedAt: iso(50), usedBy: { playerId: ada, name: 'Ada' } },
  ]);
  assert.deepEqual(at(4).markers, []);
  const pending = at(10);
  assert.deepEqual(pending.markers.map((m) => [m.coordinate, m.icon]), [[point, 'eye-off']]);
  assert.deepEqual(pending.lines, []);
  const acted = at(30);
  assert.deepEqual(acted.lines.map((l) => [l.coordinates, l.dashed]), [[[point, adaAt30], true]]);
  assert.deepEqual(at(60).markers, [], 'gone after the reveal plus afterglow');
});

test('jokers that show a moment stay in their team color, cells get the answer, compass arrows name their runner', () => {
  const at = jokerResult([
    { kind: 'showRunners', usedAt: iso(10), hunterTeam: 'Pack', positions: [{ playerId: ada, latitude: 52.52, longitude: 13.405, accuracyMeters: 5, recordedAt: iso(10) }] },
    { kind: 'queryZone', usedAt: iso(10), hunterTeam: 'Pack', cell: 'C3', found: true },
    { kind: 'compass', usedAt: iso(10), hunterTeam: 'Pack', origin: { latitude: 52.51, longitude: 13.405 }, bearings: [{ degrees: 0, playerId: ada }, { degrees: 90 }] },
    { kind: 'zoneOnly', usedAt: iso(20), usedBy: { playerId: ada, name: 'Ada' }, revealAt: iso(30) },
  ]);
  const pack = replayLegend({ players: [{ playerId: 'b'.repeat(32), name: 'Bob', team: 'hunter', hunterTeam: 'Pack' }] } as GameResultResponse)[0].color;
  const shown = at(10);
  assert.ok(shown.markers.every((m) => m.color === pack && !m.faded));
  assert.deepEqual(shown.highlights, [{ cell: 'C3', title: shown.highlights[0].title, color: ZONE_COLORS.found, faded: false }]);
  assert.equal(shown.lines.length, 2, 'one arrow per bearing');
  assert.deepEqual(shown.markers.filter((m) => m.label === 'A').map((m) => m.title), ['Ada'], 'only the matched bearing names its runner');
  assert.ok(at(10 + SNAPSHOT_MS / MINUTE).markers.every((m) => m.faded));
  const zone = at(30).highlights;
  assert.deepEqual(zone.map((h) => [h.cell, h.color]), [[cellAt(playground, adaAt30), ZONE_COLORS.revealed]], 'the cell Ada was in at the reveal');
  assert.deepEqual(at(10 + (SNAPSHOT_MS + AFTERGLOW_MS) / MINUTE).markers, []);
});
