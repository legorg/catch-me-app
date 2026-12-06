// Plays every player of a flow except the app's own, through the public API, from the computer
// running Maestro (so the backend is at 127.0.0.1, not the emulator's 10.0.2.2). ACTION picks
// the step; tokens are kept in output.players[NAME].
//
//   create    creates a game (POST /api/games) into output.game: sessionId, runnerCode,
//             hunterCode, spectatorCode, route.start/stop, center. REVEAL_MINUTES (default 30).
//   join      NAME joins as TEAM (runner, hunter or spectator).
//   crowd     RUNNERS runners and HUNTERS hunters in TEAMS hunter teams join; their names are
//             added to output.crowd.
//   ready-crowd  the crowd gets ready at the route's start. Only once the app's player is in the
//             lobby: with everybody ready the countdown starts, and the app would join late.
//   spread    moves the crowd to places across the playground. Only once the game runs: before,
//             a ready runner who leaves the start becomes not ready.
//   simulate  plays the crowd through MINUTES of the running game (default 45) on the game's test
//             clock, one report every TICK seconds (default 30): runners walk from the start to the
//             stop and finish there; hunters, each at their own pace, roam the playground, head for
//             each new reveal of their team and catch a runner within 60 m. The app's own player is
//             left alone. Every crowd runner is done by the end.
//   team      NAME joins hunter team TEAM.
//   position  NAME reports LATITUDE/LONGITUDE, or AT=start|stop: the route's start or stop.
//   ready     NAME gets ready; runners report from the route's start first, as the start check needs,
//             or from LATITUDE/LONGITUDE if given (within 50 m of the start).
//   joker     NAME uses JOKER, a request body like {"kind":"showRunners"}.
//   caught    NAME marks themselves caught.
//   finish    NAME reports from the route's stop and finishes.
//   expect    fails unless the JavaScript expression EXPECT is true for NAME's game state `state`.
//   clock     moves the game's time SECONDS forward through NAME (the backend's -test-clock).
const api = typeof API_URL !== 'undefined' ? API_URL : 'http://127.0.0.1:8080';
const env = (name, fallback) => {
  const value = globalThis[name];
  if (value !== undefined && value !== '') return value;
  if (fallback !== undefined) return fallback;
  throw new Error(ACTION + ' needs ' + name);
};

// Synthetic playground around Bonn's center: a 6x6 grid of 2000 m cells, from 50.683 to 50.791.
const CENTER = { latitude: 50.7374, longitude: 7.0982 };
// Diagonally from F1 to A6: the start must be in the southern edge row, the stop in the northern one.
const ROUTE = { start: { latitude: 50.6924, longitude: 7.0272 }, stop: { latitude: 50.7824, longitude: 7.1692 } };
// Hunters in meters per second: a jog or a bike when they chase, faster than any runner walks.
const CHASE_SPEED = 3.5;
const PATROL_SPEED = 2.2;
// ASCII, so flows can type them: Maestro's inputText cannot type umlauts on Android.
const TEAM_NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'];
const NAMES = ['Jonas', 'Lea', 'Mia', 'Noah', 'Emma', 'Ben', 'Hanna', 'Paul', 'Lina', 'Finn', 'Clara', 'Elias',
  'Ida', 'Luis', 'Marie', 'Felix', 'Sophie', 'Anton', 'Nele', 'Oskar', 'Greta', 'Theo', 'Frieda', 'Karl'];

function call(method, path, token, body) {
  const options = { headers: { 'Content-Type': 'application/json' } };
  if (token) options.headers.Authorization = 'Bearer ' + token;
  // Maestro's HTTP client refuses a POST without a body, even where the API reads none, and a GET with one.
  if (method !== 'GET') options.body = body === undefined ? '' : JSON.stringify(body);
  // Not http.request: maestro-runner takes its arguments in another order than Maestro.
  const send = { GET: http.get, POST: http.post, PUT: http.put }[method];
  const response = send(api + path, options);
  if (!response.ok) throw new Error(method + ' ' + path + ' failed: ' + response.status + ' ' + response.body);
  return response.body ? json(response.body) : null;
}

function token(name) {
  const value = (output.players || {})[name];
  if (!value) throw new Error('no player ' + name + ' joined in this flow');
  return value;
}

function join(name, team) {
  const codes = { runner: output.game.runnerCode, hunter: output.game.hunterCode, spectator: output.game.spectatorCode };
  if (!codes[team]) throw new Error('team must be runner, hunter or spectator, not ' + team);
  output.players = output.players || {};
  output.players[name] = call('POST', '/api/players', null, { code: codes[team], name }).playerToken;
}

function report(name, at) {
  call('PUT', '/api/me/position', token(name), { latitude: at.latitude, longitude: at.longitude, accuracyMeters: 5 });
}

function ready(name, team, at) {
  if (team === 'runner') report(name, at || output.game.route.start);
  call('PUT', '/api/me/ready', token(name), { ready: true });
}

// Meters east/north of a point; fine for the few kilometers of a playground.
const PER_DEGREE = 111320;
function offset(point, east, north) {
  return {
    latitude: point.latitude + north / PER_DEGREE,
    longitude: point.longitude + east / (PER_DEGREE * Math.cos(point.latitude * Math.PI / 180)),
  };
}

function distance(a, b) {
  const north = (b.latitude - a.latitude) * PER_DEGREE;
  const east = (b.longitude - a.longitude) * PER_DEGREE * Math.cos(a.latitude * Math.PI / 180);
  return Math.hypot(north, east);
}

// The point at progress (0 to 1) along the route, meters to its right as walked (negative: left).
function besideRoute(route, progress, meters) {
  const { start, stop } = route;
  const onRoute = {
    latitude: start.latitude + (stop.latitude - start.latitude) * progress,
    longitude: start.longitude + (stop.longitude - start.longitude) * progress,
  };
  const north = (stop.latitude - start.latitude) * PER_DEGREE;
  const east = (stop.longitude - start.longitude) * PER_DEGREE * Math.cos(start.latitude * Math.PI / 180);
  const length = Math.hypot(north, east);
  return offset(onRoute, meters * north / length, -meters * east / length);
}

// At most meters from a toward b.
function toward(a, b, meters) {
  const d = distance(a, b);
  if (d <= meters) return b;
  const f = meters / d;
  return { latitude: a.latitude + (b.latitude - a.latitude) * f, longitude: a.longitude + (b.longitude - a.longitude) * f };
}

// Reproducible randomness (mulberry32), so a flow plays the same game on every run.
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const actions = {
  create() {
    const allowance = { allowance: 1 };
    const created = call('POST', '/api/games', null, {
      latitude: CENTER.latitude, longitude: CENTER.longitude, cellSizeMeters: 2000, gridSize: 6, rotationDegrees: 0,
      revealIntervalMinutes: Number(env('REVEAL_MINUTES', 30)),
      jokers: {
        showRunners: allowance, queryZone: allowance, compass: allowance, trap: allowance,
        showHunters: allowance, zoneOnly: allowance, fakePosition: allowance, zoneAlert: { enabled: false },
      },
      route: ROUTE,
    });
    output.game = {
      sessionId: created.game.sessionId, runnerCode: created.joinCodes.runner, hunterCode: created.joinCodes.hunter,
      spectatorCode: created.joinCodes.spectator, route: ROUTE, center: CENTER,
    };
    output.players = {};
    output.crowd = { runners: [], hunters: [] };
  },
  join() { join(env('NAME'), env('TEAM')); },
  crowd() {
    const runners = Number(env('RUNNERS', 0));
    const hunters = Number(env('HUNTERS', 0));
    const teams = Math.min(Number(env('TEAMS', 1)), TEAM_NAMES.length, Math.max(hunters, 1));
    const taken = Object.keys(output.players || {});
    const free = NAMES.filter((name) => !taken.includes(name));
    if (runners + hunters > free.length) throw new Error('a crowd has at most ' + free.length + ' players');
    for (let i = 0; i < runners + hunters; i++) {
      const name = free[i];
      const team = i < runners ? 'runner' : 'hunter';
      join(name, team);
      if (team === 'hunter') call('PUT', '/api/me/hunter-team', token(name), { name: TEAM_NAMES[(i - runners) % teams] });
      output.crowd[team === 'runner' ? 'runners' : 'hunters'].push(name);
    }
    output.crowd.teams = teams;
  },
  'ready-crowd'() {
    output.crowd.runners.forEach((name) => ready(name, 'runner'));
    output.crowd.hunters.forEach((name) => ready(name, 'hunter'));
  },
  spread() {
    const { runners, hunters, teams } = output.crowd;
    // Runners along the route, alternately on either side of it; each hunter team in its own corner.
    runners.forEach((name, i) => {
      report(name, besideRoute(output.game.route, (i + 1) / (runners.length + 1), (i % 2 ? 1 : -1) * 700));
    });
    hunters.forEach((name, i) => {
      const team = i % teams;
      const angle = 2 * Math.PI * team / teams;
      const base = offset(output.game.center, 3000 * Math.sin(angle), 3000 * Math.cos(angle));
      report(name, offset(base, ((i * 37) % 400) - 200, ((i * 53) % 400) - 200));
    });
  },
  simulate() {
    const minutes = Number(env('MINUTES', 45));
    const tick = Number(env('TICK', 30));
    const { runners, hunters, teams } = output.crowd;
    const { start, stop } = output.game.route;
    const random = seeded(7);
    // Each runner takes a few detours on the way and arrives before the end, unless caught.
    const walkers = runners.map((name) => {
      const waypoints = [0.25, 0.5, 0.75].map((progress) => besideRoute(
        output.game.route, progress, (random() * 2 - 1) * 1500)).concat([stop]);
      const length = waypoints.reduce((sum, point, i) => sum + distance(i === 0 ? start : waypoints[i - 1], point), 0);
      return { name, at: start, waypoints, speed: length / (minutes * 60 * (0.6 + random() * 0.3)), done: false };
    });
    // Somewhere on the 12 km playground, clear of its edge.
    const anywhere = () => offset(output.game.center, (random() * 2 - 1) * 5000, (random() * 2 - 1) * 5000);
    const chasers = hunters.map((name, i) => {
      const angle = 2 * Math.PI * (i % teams) / teams;
      const base = offset(output.game.center, 3000 * Math.sin(angle), 3000 * Math.cos(angle));
      return {
        name, team: i % teams, at: offset(base, (random() * 2 - 1) * 300, (random() * 2 - 1) * 300),
        pace: 0.7 + random() * 0.6, roam: anywhere(), goal: null, revealedAt: null,
      };
    });
    // One hunter per team asks what the team has learned from reveals.
    const lookouts = Array.from({ length: teams }, (_, team) => chasers.find((c) => c.team === team).name);
    const targets = [];
    for (let t = tick; t <= minutes * 60; t += tick) {
      call('POST', '/api/test/clock', token(chasers[0].name), { seconds: tick });
      walkers.filter((w) => !w.done).forEach((w) => {
        w.at = toward(w.at, w.waypoints[0], w.speed * tick);
        if (distance(w.at, w.waypoints[0]) < 1 && w.waypoints.length > 1) w.waypoints.shift();
        report(w.name, w.at);
      });
      lookouts.forEach((name, team) => {
        const state = call('GET', '/api/me/game', token(name));
        const latest = state.players
          .filter((p) => output.crowd.runners.includes(p.name) && p.runner && p.runner.status === 'active')
          .map((p) => (p.reveals || []).filter((r) => r.kind === 'position').pop())
          .filter(Boolean)
          .sort((a, b) => b.revealedAt.localeCompare(a.revealedAt))[0];
        // Only a new reveal sends the team off again.
        if (latest && (!targets[team] || targets[team].revealedAt !== latest.revealedAt)) {
          targets[team] = { point: latest.position, revealedAt: latest.revealedAt };
        }
      });
      chasers.forEach((c) => {
        // A new reveal sends every hunter of the team there; an empty spot sends them roaming again.
        const target = targets[c.team];
        if (target && target.revealedAt !== c.revealedAt) {
          c.goal = target.point;
          c.revealedAt = target.revealedAt;
        }
        if (c.goal) {
          c.at = toward(c.at, c.goal, CHASE_SPEED * c.pace * tick);
          if (distance(c.at, c.goal) < 50) c.goal = null;
        } else {
          c.at = toward(c.at, c.roam, PATROL_SPEED * c.pace * tick);
          if (distance(c.at, c.roam) < 50) c.roam = anywhere();
        }
        report(c.name, c.at);
      });
      walkers.filter((w) => !w.done).forEach((w) => {
        if (chasers.some((c) => distance(c.at, w.at) <= 60)) {
          call('POST', '/api/me/caught', token(w.name));
          w.done = true;
        } else if (distance(w.at, stop) < 30) {
          call('POST', '/api/me/finish', token(w.name));
          w.done = true;
        }
      });
    }
    const late = walkers.filter((w) => !w.done).map((w) => w.name);
    if (late.length > 0) throw new Error('still running after ' + minutes + ' minutes: ' + late.join(', '));
  },
  team() { call('PUT', '/api/me/hunter-team', token(env('NAME')), { name: env('TEAM') }); },
  position() {
    const at = env('AT', '');
    report(env('NAME'), at ? output.game.route[at] : { latitude: Number(env('LATITUDE')), longitude: Number(env('LONGITUDE')) });
  },
  ready() {
    const name = env('NAME');
    const state = call('GET', '/api/me/game', token(name));
    const latitude = env('LATITUDE', '');
    ready(name, state.team, latitude ? { latitude: Number(latitude), longitude: Number(env('LONGITUDE')) } : undefined);
  },
  joker() { call('POST', '/api/me/jokers', token(env('NAME')), JSON.parse(env('JOKER'))); },
  caught() { call('POST', '/api/me/caught', token(env('NAME'))); },
  finish() {
    report(env('NAME'), output.game.route.stop);
    call('POST', '/api/me/finish', token(env('NAME')));
  },
  expect() {
    const state = call('GET', '/api/me/game', token(env('NAME')));
    const expression = env('EXPECT');
    if (!new Function('state', 'return (' + expression + ');')(state)) {
      throw new Error(env('NAME') + ': expected ' + expression + ', state: ' + JSON.stringify(state).slice(0, 2000));
    }
  },
  clock() { call('POST', '/api/test/clock', token(env('NAME')), { seconds: Number(env('SECONDS')) }); },
};

if (!actions[ACTION]) throw new Error('unknown ACTION ' + ACTION + '; one of ' + Object.keys(actions).join(', '));
actions[ACTION]();
