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

// Synthetic playground around Berlin's center: a 6x6 grid of 2000 m cells, from 52.466 to 52.574.
const CENTER = { latitude: 52.52, longitude: 13.405 };
// Start in the southern edge row, stop in the northern edge row.
const ROUTE = { start: { latitude: 52.475, longitude: 13.405 }, stop: { latitude: 52.565, longitude: 13.405 } };
// ASCII, so flows can type them: Maestro's inputText cannot type umlauts on Android.
const TEAM_NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'];
const NAMES = ['Jonas', 'Lea', 'Mia', 'Noah', 'Emma', 'Ben', 'Hanna', 'Paul', 'Lina', 'Finn', 'Clara', 'Elias',
  'Ida', 'Luis', 'Marie', 'Felix', 'Sophie', 'Anton', 'Nele', 'Oskar', 'Greta', 'Theo', 'Frieda', 'Karl'];

function call(method, path, token, body) {
  const options = { headers: { 'Content-Type': 'application/json' } };
  if (token) options.headers.Authorization = 'Bearer ' + token;
  // Maestro's HTTP client refuses a POST without a body, even where the API reads none, and a GET with one.
  if (method !== 'GET') options.body = body === undefined ? '' : JSON.stringify(body);
  const response = http.request(api + path, Object.assign({ method }, options));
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
function offset(point, east, north) {
  const perDegree = 111320;
  return {
    latitude: point.latitude + north / perDegree,
    longitude: point.longitude + east / (perDegree * Math.cos(point.latitude * Math.PI / 180)),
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
    const { start, stop } = output.game.route;
    // Runners along the route, alternately east and west of it; each hunter team in its own corner.
    runners.forEach((name, i) => {
      const progress = (i + 1) / (runners.length + 1);
      const onRoute = { latitude: start.latitude + (stop.latitude - start.latitude) * progress, longitude: start.longitude };
      report(name, offset(onRoute, (i % 2 ? 1 : -1) * 700, 0));
    });
    hunters.forEach((name, i) => {
      const team = i % teams;
      const angle = 2 * Math.PI * team / teams;
      const base = offset(output.game.center, 3000 * Math.sin(angle), 3000 * Math.cos(angle));
      report(name, offset(base, ((i * 37) % 400) - 200, ((i * 53) % 400) - 200));
    });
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
