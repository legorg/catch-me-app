# Catch me!

A minimal starting point for a hunter-versus-runner game: one Expo mobile app and one Go HTTP API.

## Structure

```text
app/                      Expo + React Native + TypeScript
  src/app/                Screens and layouts (Expo Router)
  src/api/                Backend requests and generated TypeScript client
  src/i18n/               App texts per language (en.json, de.json) and translate()
backend/                  Go standard-library HTTP + GORM + SQLite
  api/openapi.json        Generated API document (do not edit)
  cmd/server/             Server entry point
  api/                    Route registration, security headers, integration tests
  controller/             HTTP parsing, response models, error mapping
  service/                Game use cases and persistence interface
  game/                   Parsed domain values, lobby rules, playground geometry
  db/store.go             GORM table structs and SQLite store
docs/game-spec.md         Game rules, milestones, and API overview
website/                  Static website (GitHub Pages), plain HTML/CSS
```

The app lets you select a playground on a map in the Android/iOS app (Google Maps on Android, Apple Maps on iOS), preview a north-aligned **6 × 6 grid**, and create a game. Cells default to approximately **2 km × 2 km** (12 km × 12 km total). Before saving, adjust **Cell side length (km)** between **0.1 and 5 km**, in 0.1 km steps; comma and dot decimals are accepted. The map fits the selected/resized grid, but panning or zooming never changes its physical size. The Go backend stores the center, chosen cell size, and creation timestamp through GORM using the pure-Go `modernc.org/sqlite` driver. There is no separate database service; HTTP remains standard-library Go.

Creating a game returns distinct **runner, hunter and spectator join codes**. Creation and lobby screens display all three as selectable text, with a Share button for each invitation. Sharing includes only the selected code and affiliation, not the other codes, game ID or player credentials. Anyone joins from the start screen with a code and display name; the code decides whether they run, hunt or watch. Creators can also join as spectators directly after creation. Hunters join or create a **hunter team** by name; hunters of one team see each other's positions already in the lobby, while other hunter teams never do. There is no human gamemaster. When every playing participant is ready and both playing teams have at least one player, a 10-second countdown starts. Spectators do not ready up or affect the countdown. All joining remains restricted to lobby/countdown. See [docs/game-spec.md](docs/game-spec.md) for the full rules.

**Languages:** the app starts in the device language if it is supported (otherwise English), and a switch on the screen changes it until the app restarts. To add a language, copy `app/src/i18n/en.json` to `<code>.json`, translate every text (keep `{placeholders}`), and add it to `LANGUAGES` in `app/src/i18n/index.ts`; the typecheck and `npm run test:api` report missing texts. Backend error messages stay English.

**Spectators (converted runners implemented):** authenticated game-state responses include `role: player | spectator`, separate from original affiliation (`team`). A caught/finished runner automatically becomes a read-only spectator, derived from the persisted outcome. Only while the game is running, that viewer receives the latest real reports of all runners and all hunter teams, without reveal delays or fake/zone-only concealment. The game screen switches to a spectator map: **blue runners**, **red hunters**, **black × catches**, and **blue ✓ frozen finish reports**, including the viewer's own retired report. Tap a pin for the name, team/status, report time and accuracy; hunter pins also name their hunter team. Missing/expired reports have no marker. Direct spectators and converted runners see the same start/destination pins and highlighted cells as runners, including in the lobby; game Info also lists the landmarks and route distance. Hunters still never receive the route. The HUD shows the spectator role, own outcome and a legend; Info explains report age/frozen positions and fair play. Joker snapshots, reveals, zone overlays and sketches remain hidden. There are no gameplay controls, own-location dot/locate button or permission prompts; foreground/background sharing stays stopped, including on session restore. Active-player visibility is unchanged, especially finish-location privacy. Spectators use the existing automatic result navigation on game end. Timeline and full history remain unimplemented. Outcomes, end conditions and retention are unchanged.

**Direct spectator joining (backend/app implemented):** enter the separate six-digit spectator code and a name on the start screen, only before start (lobby/countdown). The code decides affiliation; the client cannot request a different role. Direct spectators have `team: spectator`, `role: spectator`, no runner state, hunter team or position reports, and no gameplay actions. They count toward the same 30-participant limit and name uniqueness, but not readiness or game end; joining/leaving before start preserves the countdown. The spectator lobby shows names and a spectator roster, but no player locations, own GPS dot/locate button, permission prompts or Ready/team/route controls. Pre-start leaving remains available. No location tracking/reporting starts; a leftover background task is also stopped when restoring a spectator session. At game start the existing spectator map opens automatically; at game end the existing result screen opens. Results list direct spectators separately without inventing an outcome or hunter team; caught/finished runners keep their original result entries. This pre-production schema requires all three codes (`games.spectator_code` is non-null and unique); there is no compatibility layer or backfill for earlier games. An incompatible local database may need an explicitly authorized reset. No database or volume is deleted automatically. Timeline and replay remain separate future work.

Implemented so far: playground setup, join codes, players, lobby, ready-up, countdown, start, runner routes (one shared route per game from a landmark on the southern edge row to one on the northern edge row, regenerable twice per game by any runner while no runner is ready, visible to all runners), and foreground location sharing. Runners must stand within 50 m of the start landmark to get ready; while running, teammates see each other and hunters see the runners' positions every 30 seconds. Fairness-based self-capture and explicit finish confirmation are implemented. An eligible runner sees a flag icon for "Target reached" (shared Ready/finish location check: 50 m, report at most 30 seconds old). After confirmation, sharing stops and the runner can keep watching without revealing the finish location to hunters. **Automatic game end and a basic result screen are implemented:** the last runner's catch/finish atomically records `endedAt` and changes the game state to `ended`; the server then rejects all further position reports and gameplay actions. When the app learns of the end, it stops sharing for everyone, including hunters, and replaces gameplay (including an open joker modal) with the result screen. The same result is accessible by full game ID from the start screen or a direct link, without joining or player credentials; it includes the players' tracks, which the result screen plays back as a replay on the map (grid, start/destination, runners blue, one color per hunter team with a legend, 30-minute tails, play/pause, scrubber, 10×/60×/300×). Positions are shared in the foreground before the start; while running, players who allow "Always" access keep sharing in the background (installed app builds only, not Expo Go; it stops when leaving the game screen or closing the app). Joining returns a secret player token that authenticates later requests; it is mirrored to native secure storage to resume the session. Restoring an ended session opens its result and clears the completed game's token. A session ID is not a player credential or a join code, but is a **confidential result access key**: anyone knowing it can view names and outcomes after the game ends. Games currently remain until the database is explicitly removed.

**Positions:** every reported position is a row in the `positions` table. A player's newest row is their current position; a runner's reveal for hunters is their last row before the reveal time. All rows together are the history for the post-game result. Positions are deleted when a player leaves. Whole games, with players, positions, jokers and sketches, are deleted automatically **7 days after their end** (or after their start/creation, if they never ended), at server startup and then hourly; orphaned rows are removed too.

The grid uses a local spherical approximation, not survey-grade geometry. Center latitudes are restricted to -80° through 80°, and playgrounds crossing the international date line are rejected. The frontend previews the geometry; the backend recomputes the authoritative bounds from center and cell size. No map imagery is stored. Confirm the whole area is safe and permitted for outdoor play.

## Backend layers and database

Request flow is **API → controller → service → database**:

- `api` registers endpoints and applies security headers. It contains no game validation or queries.
- `controller` decodes bounded JSON requests, parses them into domain values (applying the default cell size when omitted), invokes the service, maps domain errors to HTTP statuses, and maps domain values to public response models.
- `service` owns game creation, joining, ready-up, leaving, history cleanup, random IDs and tokens, and timestamps. It accepts only parsed domain values and depends on a `GameRepository` interface, not SQLite or GORM. Lobby changes go through `UpdateLobbyBy*`, which load a game with its players, apply a domain change, and save it in one transaction.
- `db` implements that interface with GORM. Loaded rows are parsed again, so invalid stored data becomes a server error. GORM types and errors stay inside this layer.
- `game` holds domain values and geometry with no HTTP/database dependencies. Values are parsed, not validated: `ParseSessionID`, `ParseCoordinates`, `ParseCellSize`, and `NewPlayground` are the only way to build them from raw input, and their fields are private. Optional values (route, position, reveal) are plain values whose zero value means "none". `cmd/server` wires the layers together; no dependency-injection framework or generic repository hierarchy is used.

The public API contract is separate from database rows. Changing a table must not accidentally change frontend responses.

### Tables

The schema is the table structs at the top of **`backend/db/store.go`** (`games`, `players`, `runners`, `positions`, `jokers`, `sketches`). There is no code generation. Startup runs GORM's `AutoMigrate`, which creates missing tables, columns, and indexes but never drops existing columns. Shared player data stays in `players`; only runners have a one-to-one `runners` row with a single `active`/`caught`/`finished` status and common `ended_at`. Players reference their game, and runner states and positions their player, with `ON DELETE CASCADE`. Positions are only inserted, never updated. The `players` table stores only a SHA-256 hash of each player token. Times are stored as UTC text in SQLite's sortable format. GORM's SQL logging is off, because it would contain player positions.

Joker uses are append-only rows with a non-unique `joker_scope` index (`game_id`, `team`, `kind`); the domain enforces the configured allowance inside the serialized lobby transaction. **Older development databases:** AutoMigrate does not remove the former `joker_once` unique index. Before testing multiple uses, explicitly remove only that obsolete index from the intended development database (`DROP INDEX IF EXISTS joker_once;`); no game data needs to be deleted. There is no automatic index-removal migration. The creation API requires explicit per-kind allowances (0–5); the create screen offers them per kind (default 1). Creation responses and all game-state variants include immutable `jokerSettings`. Each permitted team/personal joker has `available` and a `uses` list with every use and its result, oldest first; remaining uses are the allowance minus the number of uses. The joker sheet and map show all uses.

The runner-state refactoring targets fresh development databases: there is no migration from the old `players.caught_at` / `finished_at` fields. AutoMigrate does not transfer that data or remove old columns; existing games without `runners` rows are incompatible. Local databases are never reset automatically; obtain explicit authorization before deleting saved data. Each runner in the public API has `runner: {status, endedAt?, caughtPosition?}`; hunters have no `runner` object. Status is `active`, `caught`, or `finished`; only caught runners can expose a catch position, and neither active nor finished runners do. The old top-level `caughtAt`, `finishedAt`, and `caughtPosition` fields are removed. Backend and app must use the matching API/client version.

The SQLite driver remains pure Go (`modernc.org/sqlite`, plugged into GORM's official SQLite dialect) and the API still builds with `CGO_ENABLED=0`. GORM's dialect also pulls in the cgo driver `mattn/go-sqlite3` as a dependency; it is never used.

This is a **local-development migration policy**, not a production migration workflow. Databases from the earlier Ent version are **not compatible**; delete them (`docker compose down -v` removes the `game_data` volume and all saved games). Before production, adopt reviewed, versioned migrations rather than automatically applying evolving schemas during server startup.

## Go-first API generation and frontend service

The **Go source is the source of truth**:

```text
Go request/response structs + operation table (backend/api/spec.go)
        ↓ swaggest/openapi-go (go generate ./cmd/server)
backend/api/openapi.json
        ↓ @hey-api/openapi-ts
app/src/api/generated/
```

Request and response fields come from structs in `backend/controller/` (`models.go`, `result.go`, and `timeline.go`) and their tags: `json` for names, `path` for URL parameters, and native JSON Schema tags (`minimum`, `maximum`, `multipleOf`, `minLength`, `maxLength`, `minItems`, `maxItems`, `pattern`, `enum`) for contract constraints, plus `example`. Fields are required unless they have `omitempty`; absent optional values are omitted rather than sent as null. These tags document the contract, not runtime validation: controllers parse input into domain values, and domain methods enforce the rules. There is no separate `validate` tag language or translation layer. Endpoint summaries, parameters and response codes are listed in the operation table in `backend/api/spec.go`, which also supplies the route registrations; Go's standard library cannot infer an HTTP contract from arbitrary code.

Both the API document and frontend client are autogenerated. **Do not edit either output by hand.** The document is OpenAPI **3.1** JSON (`"openapi": "3.1.0"`). `GameStateResponse` is a `oneOf` of the runner and hunter variants, discriminated by `team`.

The generator is a library (`swaggest/openapi-go`) and a small command (`backend/cmd/openapi`), so it is a normal dependency of `backend/go.mod` (the spec builder lives in the `api` package and is linked into the server, but only the generator command calls it). Generated client code uses fetch and is bundled into the app.

The operation `id` in `backend/api/spec.go` becomes `operationId` and determines each generated service function:

| Endpoint | Generated function | Purpose |
| --- | --- | --- |
| `GET /health` | `getHealth()` | Backend health check |
| `POST /api/games` | `createGame()` | Save a playground; return the game and both join codes |
| `GET /api/games/{sessionId}/result` | `getGameResult()` | Public result of an ended game, including player tracks, using the full game ID |
| `POST /api/players` | `joinGame()` | Join with `{code, name}`; return a player token and the game state |
| `GET /api/me/game` | `getGameState()` | Game state as seen by the authenticated player |
| `PUT /api/me/ready` | `setReady()` | Set `{ready}`; return the game state |
| `DELETE /api/me` | `leaveGame()` | Leave before the game starts |
| `POST /api/me/route` | `regenerateRoute()` | Give the game a new route (any runner, 2 times per game, while no runner is ready) |
| `PUT /api/me/position` | `updatePosition()` | Report the current position; the server applies the visibility rules |

The `/api/me` endpoints require `Authorization: Bearer <playerToken>`. The game state contains only what the requesting player may see, for example positions by team and visibility rules (both join codes are visible to every player). Errors: 400 invalid input, 401 missing/unknown token, 404 unknown game or code, 409 rule violation (already started, full, name taken).

**Results by confidential game ID:** `GET /api/games/{sessionId}/result` requires no token or joining. Use the complete 32-character lowercase hexadecimal game ID, not a six-digit join code. The response contains `sessionId`, `startsAt`, `endedAt`, `durationSeconds` (whole seconds, rounded down), `playground` (as in the game state), `route` (start and stop landmarks, public after the end), and `players` in join order. Each player has `playerId`, `name`, and `team`; hunters additionally have their chosen `hunterTeam`, runners have `runner: {status, endedAt}` (`caught` or `finished`). Runners and hunters also have `track`: their real reports from the game's start to its end, oldest first, each `{latitude, longitude, accuracyMeters, recordedAt}`, thinned to at least 5 seconds apart (the last report is always kept); it can be empty. Direct spectators have no `track`. No catch positions, joker results, reveals, sketches, join codes, tokens or hashes are returned. Unknown and unfinished games return the same `404`; invalid IDs return `400`. Results are not cached (`Cache-Control: no-store`) and are gzip-compressed when the client sends `Accept-Encoding: gzip` (the native apps do this automatically), since tracks of long games can reach several megabytes of JSON. About 7 days after the game's end, when the whole game is deleted, the result also returns `404`.

**In the app:** choose **View game result** on the start screen and paste the full ID, or open `/results/{sessionId}` (installed-app deep link: `catch-me://results/{sessionId}`). Whitespace and uppercase hex are normalized. The screen shows start/end, duration (minutes:seconds), a replay of all runner and hunter tracks on the map, runner outcomes/times and hunter teams, with loading/error/retry states and a return-to-start button. It requests neither joining nor location permission. Automatic game-end navigation opens this same screen, including after restoring a completed session, and clears that completed session so it is not resumed again. Save the selectable ID somewhere private if you want to reopen the result later. Knowing the ID grants access; it is not a public listing. The agreed later extensions are following a player, filtering, and jumping to timeline events in the replay. The app's development result-request log redacts IDs; backend/proxy access logs still need review before production.

```sh
curl http://localhost:8080/api/games/00112233445566778899aabbccddeeff/result
```

Replace the example ID with an actual ended game's `sessionId`.

The replay map has an expand button for fullscreen viewing. The fullscreen view keeps the team legend, scrubber, play/pause and speed controls below the map, with safe-area spacing and scrolling when space is tight. Opening/closing it preserves the replay time, speed and playing state; no result refetch is needed. Native fullscreen behavior still needs device testing.

Create a game by posting a JSON center and all settings to `/api/games`:

```json
{
  "latitude": 52.52,
  "longitude": 13.405,
  "cellSizeMeters": 2000,
  "gridSize": 6,
  "revealIntervalMinutes": 30,
  "jokers": {
    "showRunners": { "allowance": 1 },
    "queryZone": { "allowance": 1 },
    "compass": { "allowance": 1 },
    "trap": { "allowance": 1 },
    "zoneOnly": { "allowance": 1 },
    "fakePosition": { "allowance": 1 },
    "showHunters": { "allowance": 1 }
  }
}
```

The response is HTTP **201**, with `game` (`sessionId`, `createdAt`, `jokerSettings` echoing the supplied per-kind configuration, and a `playground` containing `center`, `bounds` (`north`, `south`, `east`, `west`), `rows`, `columns`, and `cellSizeMeters`) and `joinCodes` (`runner`, `hunter`, `spectator`).

All six top-level fields are required and must not be null. `cellSizeMeters` must be an integer from 100–5000 in steps of 100, `gridSize` from 3–12, and `revealIntervalMinutes` from 1–60. `jokers` must contain a non-null settings object for each of the seven kinds above, with a required integer `allowance` from 0–5; 0 disables the kind. Unknown fields, including future trap-radius/delay fields, are rejected until implemented. The app preselects 2000 m, 6 cells, 30 minutes and one use per joker (changeable per kind on the create screen), sending these values explicitly; the backend supplies no defaults. The backend rejects invalid settings and computes bounds from the requested center and size rather than trusting frontend geometry.

The handwritten `app/src/api/client.ts` wrapper supplies the API URL, timeouts (5 seconds; 15 seconds for creating a game and changing the route, which look up landmarks within a matching server budget: 3 s per Places call, 6 s per playground edge, 8 s per request, 12 s write timeout), readable errors, and a check that a game result belongs to the requested game ID. Backend and app are deployed together, so responses are not deeply validated at runtime. Its types and HTTP request functions come from generated code, not manually duplicated interfaces or URLs. Creation is not automatically retried: if the network drops after a save, an unreferenced session may remain in the database.

You can call the generated service directly too:

```ts
import { API_URL } from '@/api/client';
import { createGame } from '@/api/generated';

const { data } = await createGame({
  baseUrl: API_URL,
  body: {
    latitude: 52.52, longitude: 13.405, cellSizeMeters: 2000, gridSize: 6, revealIntervalMinutes: 30,
    jokers: {
      showRunners: { allowance: 1 }, queryZone: { allowance: 1 }, compass: { allowance: 1 },
      trap: { allowance: 1 }, zoneOnly: { allowance: 1 }, fakePosition: { allowance: 1 },
      showHunters: { allowance: 1 },
    },
  },
  throwOnError: true,
});
console.log(data.sessionId);
```

### Change or add an endpoint

1. Change the Go response/request structs, handler, and its entry in the operation table in `backend/api/spec.go`.
2. From `backend/`, run `go generate ./cmd/server`, then from `app/` run `npm run api:generate` (requires local Go and Node).
3. Run `npm run typecheck`, `npm run lint`, `npm run test:api`, and the Go tests.
4. Include both regenerated outputs with your changes.

| Command | What it does |
| --- | --- |
| `go generate ./cmd/server` (in `backend/`) | Generate the API document from Go |
| `npm run api:generate` (in `app/`) | Regenerate the frontend client from the document |

Frontend tests check JSON requests, bearer tokens, successful responses, errors with HTTP status, timeouts, the server-clock countdown, and grid geometry/labels. Backend tests cover the generated API document's routes, domain parsing, lobby rules (countdown start/cancel, joining limits, actions after start), isolated service behavior, real SQLite persistence including position history and its cleanup, HTTP create and lobby flows, authentication, invalid requests, storage errors, and grid geometry. Contract checks are smoke tests, **not full OpenAPI schema validation**.

Docker builds do not run tests or regenerate anything; CI (`.github/workflows/ci.yml`) runs the tests and fails on stale generated files. Update the generated files before rebuilding after an API change.

## Run with Docker (recommended)

Install and start **Docker Desktop** with Linux containers and Docker Compose v2. You do not need Go or Node installed on your computer for this workflow.

From the repository root:

```sh
docker compose up --build
```

- **API:** <http://localhost:8080/health>

The backend image compiles a static Go executable into a minimal image without a shell (it runs as root). Compose has no health check; it starts Expo once the backend container is running.

SQLite is stored at `/data/catch-me.sqlite` in the `game_data` Docker volume. Container restarts/recreation and `docker compose down` preserve saved games. **Do not use `docker compose down -v` unless you intend to delete all volume data.** For a plain file copy, stop the backend first to avoid an inconsistent copy; the [SQLite snapshot workflow below](#inspect-a-local-database-snapshot) also works while the backend is running. Direct `docker run` users must also mount a persistent volume at `/data`.

The app container is an **Expo development server**, not a production frontend or an Android/iOS emulator. It uses Node 24 and mounts source files for live reload without sharing Windows `node_modules` with Linux. The native app still runs in Expo Go or a development build on your device. Rebuild the app image after changing dependencies or other files not mounted in `compose.yaml`.

`tsconfig.json` stays writable inside the app image because Expo updates it during startup; it is deliberately not mounted as an individual file. Rebuild after changing the host's TypeScript configuration.

### Use a physical phone with Docker

Copy the **root** `.env.example` to `.env` (PowerShell):

```powershell
Copy-Item .env.example .env
```

Replace the values with your computer's LAN IP, for example:

```dotenv
EXPO_HOST=192.168.1.100
EXPO_PUBLIC_API_URL=http://192.168.1.100:8080
```

Restart with `docker compose up --build`. Open `exp://192.168.1.100:8081` in Expo Go, or scan the QR code shown in the Expo logs. Your phone and computer must share a network, and ports **8080 and 8081** must be allowed through the firewall on a trusted private network.

`EXPO_HOST` overrides the hostname Expo advertises, so the phone gets the computer's IP rather than the container's private IP. For an Android Studio emulator, use `EXPO_HOST=10.0.2.2` and `EXPO_PUBLIC_API_URL=http://10.0.2.2:8080`.

Some Expo Go environments require Expo CLI and Expo Go to be signed in to the same Expo account. Sign in inside the container with `docker compose exec app npx expo login`; its CLI state is kept in the `expo_state` volume. Do not bake credentials into images.

Compose takes its configuration from the **root `.env`** and passes the API URL to Expo; dotenv loading is disabled inside the container. The non-Docker workflow reads the same root `.env`.

### Inspect a local database snapshot

SQLite has no database server, network port, username, or password. To inspect data or try SQL changes in IntelliJ IDEA (with database support), DataGrip, or DB Browser for SQLite, open a **local snapshot**, not the live Docker volume.

After the backend has initialized the database and the app image has been built (`docker compose up -d --build`), run this in **PowerShell from the repository root**:

```powershell
$dbDir = Join-Path $env:TEMP ("catch-me-db-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
New-Item -ItemType Directory -Path $dbDir | Out-Null

docker run --rm --network none --read-only `
  --mount type=volume,source=catch-me_game_data,target=/data,readonly `
  --mount "type=bind,source=$dbDir,target=/export" `
  --entrypoint node catch-me-app `
  -e "const {DatabaseSync,backup}=require('node:sqlite'); const db=new DatabaseSync('/data/catch-me.sqlite',{readOnly:true}); backup(db,'/export/catch-me.sqlite').then(()=>db.close()).catch(e=>{console.error(e);process.exitCode=1});"

if ($LASTEXITCODE -ne 0) { throw 'SQLite snapshot failed.' }
Write-Output "$dbDir\catch-me.sqlite"
```

This uses Node's SQLite backup API in the existing app image to create a consistent snapshot while the backend can keep running. The source volume is mounted read-only; only the new local snapshot is written. No local Node or SQLite installation is needed. The names `catch-me_game_data` and `catch-me-app` assume the default Compose project name (`catch-me`); adjust them if you override it.

In IntelliJ IDEA / DataGrip:

1. Open **Database → + → Data Source → SQLite**.
2. Select the printed `catch-me.sqlite` file (download the SQLite driver if prompted).
3. Open a query console and run SQL, for example:

```sql
SELECT name, team, ready, position_recorded_at
FROM players
ORDER BY joined_at DESC;
```

In DB Browser for SQLite, use **Open Database** and select the same file.

- The snapshot does **not** update automatically. Repeat the export and open the new file to inspect newer data.
- SQL changes to the snapshot do **not** affect the running game. Do not copy an edited snapshot back over the live database.
- Snapshots can contain sensitive player, location, and game-access data. Keep them out of Git and public shares; delete local copies when no longer needed. Live database retention does not remove exported copies.

### Container commands

```sh
# Stop containers (keeps Expo login state).
docker compose down

# View logs.
docker compose logs -f

# Run frontend checks in the running container.
docker compose exec app npm run typecheck
docker compose exec app npm run lint
docker compose exec app npm run test:api

# Run backend checks via the build's test stage, without local Go.
docker build --target test ./backend
```

Backend source changes require `docker compose up --build` again. The Expo development server must not be exposed publicly; this Compose setup is for local development, not a production deployment.

## Requirements for running without Docker

- **Node.js 24 LTS**, version 24.3 or newer, and npm. Node 25 is not supported by this Expo SDK.
- **Go 1.26 or newer**, available on your PATH. Install a currently supported release from <https://go.dev/dl/>. Initial builds download the pinned SQLite driver and its transitive dependencies.
- Expo Go matching SDK 58 for testing on a phone, or a compatible development build.

## Run locally

### 1. Start the backend

In a terminal, from the repository root:

```sh
cd backend
go run ./cmd/server
```

The API listens on port **8080**, on all network interfaces so a phone on your network can reach it. Open <http://localhost:8080/health> to check it:

```json
{"status":"ok","service":"catch-me-backend"}
```

Optional flags:

```sh
go run ./cmd/server -addr :8080
```

This plain-HTTP starter is for trusted local development; use HTTPS and add authentication before deploying gameplay or location data.

The Google Places key (`GOOGLE_MAPS_KEY` in the root `.env`, or `-google-places-api-key`) is only needed for generated routes. Without it the server starts with a warning: games whose route is chosen on the map work, while creating a game with a generated route and regenerating a route fail with "could not look up landmarks, try again" (HTTP 503) without calling Google. The E2E tests rely on this.

The local database defaults to `backend/catch-me.sqlite` when run from `backend/` and is Git-ignored. Use `-db PATH` to select a different file; its parent directory must already exist.

### 2. Configure the app's API address

The app reads the **root `.env`** (its npm scripts load `../.env`). If you have none yet, from the repository root (PowerShell):

```powershell
Copy-Item .env.example .env
```

For macOS/Linux, use `cp .env.example .env` instead. Set `EXPO_PUBLIC_API_URL` in the root `.env` based on where the app runs:

| Device | API address |
| --- | --- |
| Android Studio emulator | `http://10.0.2.2:8080` |
| iOS simulator on the backend computer | `http://localhost:8080` |
| Physical phone | `http://YOUR_COMPUTER_LAN_IP:8080` |

On a physical phone, `localhost` refers to the phone, **not** your computer. Keep the phone and computer on the same Wi-Fi, and allow the backend's port through your firewall on a trusted private network. On Windows, use `ipconfig` to find your active adapter's IPv4 address. An Expo tunnel only tunnels the Expo development server, not this Go API.

`EXPO_PUBLIC_` values are embedded in the app: never put secrets there. Fully reload the app after changing the URL. Local HTTP may be blocked in standalone native builds; use an HTTPS API for those builds.

### 3. Start Expo

In the `app/` terminal:

```sh
npm ci
npm start
```

On iPhone, Expo Go is enough: iOS uses Apple Maps, which needs no API key. Android Google Maps with our own key requires a native build configured as described below. Pan/zoom the map, tap to choose a center, and press **Create game**. The app shows the runner and hunter join codes; enter your name and join a team yourself. Other players enter a code and their name on the home screen. In the lobby, runners allow location access and walk to the route's start; everyone then taps **Ready**. The game starts 10 seconds after the last player is ready if both teams have players.

iOS simulator development requires macOS; a native iPhone build can be produced using macOS or EAS, then connect to the development server running on Windows.

## Test without moving (development only)

Set `TEST_SKIP_START_POSITION_CHECK=true` in the root `.env`, then run `docker compose up -d --force-recreate --wait backend` and reload Expo Go. Without Docker, run the Go server with `-test-skip-start-position-check=true`. It defaults to `false`.

This server-side test override bypasses the runner's position requirements for both Ready and the finish endpoint (`POST /api/me/finish`), including missing or stale reports, and prevents movement from automatically canceling readiness/the countdown. It never bypasses authentication, role, or game-phase checks. **Real GPS tracking and position updates remain unchanged**; no coordinates are simulated, and finishing still requires an explicit request. After an accepted finish, further position reports are rejected and the app stops sharing when it receives the finished runner status. The server reports the override in `startPositionCheckDisabled`; the app shows a banner naming both disabled checks in the lobby and game screen, enables Ready independently of location, and offers the finish icon to active runners regardless of location. Location permission is still needed to share your real position, but not to start or finish a test run.

The override affects all games on that development server while enabled, is not persisted in SQLite, and must not be used for real games or production. Set it back to `false` and restart/recreate the backend after testing. Any old simulated positions are replaced by the next real report. The normal start-cell rules remain the default.

## Synthetic completed game (development only)

`backend/cmd/devfixture` inserts one completed, synthetic game into an **existing, initialized development SQLite database**. It is a standalone Go tool, not an API endpoint or part of the server runtime image.

For the Docker development setup, run from the repository root in Bash (Linux/macOS, WSL or Git Bash on Windows; no local Go or SQLite installation needed):

```sh
bash scripts/seed-game.sh --confirm-development
```

The script builds and runs the separate `devfixture` tool container against the same `game_data` volume and `/data/catch-me.sqlite` file as the backend, using the same container user. It neither restarts nor rebuilds the backend/app. The backend must have initialized the database at least once; it can remain running during import. The first build needs network access to download the Go image/modules and the runtime base image. The `tools` profile keeps this service out of normal `docker compose up`.

The equivalent cross-platform command is:

```sh
docker compose run --build --rm --no-deps devfixture -db /data/catch-me.sqlite -confirm-development
```

In Git Bash, prefer the script: it prevents MSYS from rewriting the container's `/data` path into a Windows host path.

For a non-Docker database, with Go 1.26+, run from `backend/`:

```sh
go run ./cmd/devfixture -db ./catch-me.sqlite -confirm-development
```

Use the path of the intended development database; the command refuses missing files and does not create or migrate tables. Never run it against production. It adds a new game in one transaction on every invocation, without updating or deleting existing games. An import error rolls back all new rows; SQLite's normal locking applies if the backend is accessing the same file.

The fixture has **4 runners and 16 hunters in 4 teams**, a 6 × 6 grid with 1000 m cells, and a four-hour game with reports every 5 seconds (**54,740 position rows**). Two runners are caught after 1:45 h and 2:45 h; two finish after 3:30 h and 4:00 h. Runner tracks stop at their outcome; hunters report until the game ends. Invented paths around Berlin include pauses, detours and nearby but distinct hunter teammates; they do not follow a street network or represent real player locations. Names and landmarks are prefixed with `TEST`. All six implemented joker kinds are used (18 uses total), with one sketch per hunter team and one recorded route regeneration. No planned gameplay features or direct spectators are fabricated, and no live GPS reporting is changed.

The command prints the **game ID** and `/results/{gameId}` path. Enter that ID under **View game result** in the app. Each generated game ends five minutes before invocation, so it remains available for roughly seven days under normal retention. This fixture exercises completed-game loading/replay, not live permissions or gameplay-rule enforcement.

## Maps setup

`react-native-maps` was installed using `npx expo install react-native-maps`, selecting the SDK 58-compatible version. Android uses `PROVIDER_GOOGLE`; iOS uses the default Apple Maps provider, which works in Expo Go and needs no API key. The grid is drawn with polygons and polylines. Manual selection requests no GPS permission and does not track the device.

For Android Google Maps with our own key, use a native build:

1. Create a Google Cloud project, configure billing, and enable **Maps SDK for Android**. Check current Google pricing and configure budget alerts.
2. Create a key restricted to package `com.catchme.app` plus the build's signing SHA-1, and to **Maps SDK for Android**. This is an initial app identifier; choose your final unique identifier before publishing and update key restrictions accordingly.
3. Set `GOOGLE_MAPS_KEY` in the root `.env`. `app/app.config.js` passes it to the maps config plugin. Never commit real keys. Native SDK keys are embedded in binaries and must be protected with application/API restrictions, not treated as secret server credentials.
4. Build locally with `npx expo run:android`. This generates the native project from Expo config; do not hand-edit generated native directories. Alternatively configure EAS and supply the key through its build environment (EAS credentials/project setup is not included in this milestone).
5. Rebuild the native binary after changing keys or native configuration. Metro reloads and JavaScript exports do not update native configuration.

Use the appropriate signing SHA-1 for each Android build (development and Play signing certificates can differ). Missing/restricted keys can produce a blank map; they cannot be validated by TypeScript tests or CI bundle exports. Use an HTTPS backend if the native build blocks local HTTP; certificate verification must remain enabled.

See the [SDK 58 maps setup documentation](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/) for provider and signing-key instructions.

## End-to-end tests (Maestro)

Maestro flows live in `app/.maestro/` and drive an installed Android release build through real screens (see `docs/e2e-test-spec.md`). The **E2E** GitHub Actions workflow runs them as well (see below).

1. Install Java 17+ and the [Maestro CLI](https://docs.maestro.dev/getting-started/installing-maestro). On Windows, download `maestro.zip` from the [Maestro releases](https://github.com/mobile-dev-inc/Maestro/releases), compare its SHA-256 with `checksums_sha256.txt`, extract it to `%USERPROFILE%\.maestro` and add `%USERPROFILE%\.maestro\bin` to the user `PATH`. Set `MAESTRO_CLI_NO_ANALYTICS=1` to turn off Maestro's anonymous analytics.
2. Start an Android emulator (or connect a device) and check it with `adb devices`. If the emulator window crashes with GPU errors, start it headless with software rendering as in CI: `emulator -avd <name> -no-window -gpu swiftshader_indirect -no-snapshot-save -noaudio` (slower, but stable).
3. Build and install a release build, which embeds the JavaScript bundle and needs no Metro server. `E2E_BUILD=true` lets this release build use the plain-HTTP backend address (`app/app.config.js` then sets `usesCleartextTraffic`); never set it for builds you distribute. From `app/` (the first Gradle build takes about 20 minutes):

```sh
export E2E_BUILD=true                              # PowerShell: $env:E2E_BUILD='true'
export EXPO_PUBLIC_API_URL=http://10.0.2.2:8080    # the emulator's address for this computer
npx expo prebuild --platform android --no-install
cd android
./gradlew assembleRelease -PreactNativeArchitectures=x86_64   # emulator ABI; omit for all ABIs
adb install -r app/build/outputs/apk/release/app-release.apk
```

   `npm run android:prod` also works but builds every ABI and does not set `E2E_BUILD`.

4. Start the backend on port 8080 (flows that create games need it). Use a separate, fresh database; without a Places key the server only accepts routes chosen on the map, which is what the flows use. `-test-clock` serves `POST /api/test/clock`, which moves one game's time forward (development only; see below). Pass `-test-skip-start-position-check=false` explicitly, because a `.env` with `TEST_SKIP_START_POSITION_CHECK=true` would otherwise give runners the finish flag instead of the catch button:

```sh
cd backend
go run ./cmd/server -db "$TMPDIR/catch-me-e2e.sqlite" -google-places-api-key="" -test-skip-start-position-check=false -test-clock
```

5. Run the flows from `app/`:

```sh
maestro test .maestro/
```

On iOS, `make e2e` does all of this in one go (macOS with Xcode and a simulator, `scripts/e2e-ios.sh`): it starts its own backend on port 8090 with a fresh database, the test clock and none of the `.env` development settings, builds and installs a Release build against it, runs the flows and stops the backend again; its log ends up in `app/maestro-results/backend.log`. A backend from `make run` on 8080 is left alone. `make e2e E2E_BUILD_APP=0` reuses the installed app, which must have been built for the same port.

Add `--format junit --output maestro-results/report.xml --debug-output maestro-results/debug --test-output-dir maestro-results/debug --flatten-debug-output` for the report, screenshots and logs that CI uploads; both output flags point to the same directory so logs and screenshots stay together. `app/maestro-results/` is Git-ignored.

Flows select elements by `testID` (Maestro `id:`); player names are test data and may be matched. The native language menu has no IDs, so its entries are matched by text. Android flows select German after each clean app launch. `launchApp` clears the app state and grants permissions; the shared location-accuracy subflow handles Google Play services' additional dialog if it appears. Joining waits first for the pinned lobby status, then scrolls to the own roster row if necessary (hunters are below runners and may be hidden by the footer). A visible lobby does not mean every player row is already on screen. Scrolling uses `subflows/swipe-until-visible.yml` with the named swipes of `subflows/swipe.yml`; such loops check `visible`, not `notVisible`, because Maestro's `notVisible` condition waits up to 7 s for a shown element to disappear. Joker confirm buttons are scrolled one swipe further (`subflows/scroll-to-joker-confirm.yml`): at the screen's bottom edge, a tap can hit the gesture navigation handle instead. Taps and swipes set `waitToSettleTimeoutMs: 500`: Maestro otherwise compares up to ten view-hierarchy dumps before and after each one, and on Android the order of the app and status-bar windows in consecutive dumps changes (the status bar's clock and signal text too), so the dumps rarely match and each tap waited about 2.5 s. Waits for animations before screenshots are capped at 2 s.

Every player except the app's own is played through the public API by `app/.maestro/scripts/players.js` (Maestro `runScript`; tokens in `output.players[NAME]`), with `ACTION` picking the step: `create` (a game with a route chosen on the map; join codes, route and center in `output.game`; `REVEAL_MINUTES`), `join` (`NAME`, `TEAM`), `crowd` (`RUNNERS`, `HUNTERS`, `TEAMS`: named players who join), `ready-crowd` (they get ready at the start; only once the app's player is in the lobby, since with everybody ready the countdown starts), `spread` (moves the crowd across the playground once the game runs; earlier, ready runners would leave the start and become not ready), `team`, `position` (`LATITUDE`/`LONGITUDE` or `AT=start|stop`), `ready` (runners report from the start first), `joker` (`JOKER`, a request body), `caught`, `finish`, `expect` (`EXPECT`, a JavaScript expression over the player's game state `state`) and `clock` (`SECONDS`, through the backend's per-game test clock). The test clock lets flows skip the countdown and reach reveals without waiting; since every game has its own clock, flows stay independent of each other. Reusable steps live in `app/.maestro/subflows/` (not run on their own). The scripts run on the computer running Maestro, so they reach the backend at `http://127.0.0.1:8080` (override with `-e API_URL=...`), while the app uses `10.0.2.2`. Screens with a map need the Android Maps key in the APK.

The CI APK is signed with the Expo template's debug keystore, so the Maps key's Android restriction must also allow package `de.loewenburg.catchme` with SHA-1 `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25`; otherwise maps stay blank in E2E runs. That keystore is public (shared by Expo projects), which weakens the restriction slightly; a separate test key is the stricter alternative.

### Store screenshots

The regular Android E2E flows capture German screenshots in place: home and create game in `smoke.yml`, lobby in `join-lobby.yml`, the running runner view plus used show-hunters joker in `game-start.yml`, and the running hunter view plus used show-runners/query-zone/compass/trap jokers in `hunter-start.yml`. The runner flow uses show hunters through the two-step confirmation against the API hunter's reported position, checks the named hunter result and remaining count (`1/1` to `0/1`), and reopens to check the result/count are retained. The hunter flow creates a team through the app and readies/starts against an API runner with a fresh start-position report; it checks hunter actions are present and runner catch/finish actions are absent. It then uses show runners through the two-step UI confirmation, checks the runner result and the remaining count (`1/1` to `0/1`), and reopens the joker to check the result/count are retained. Next, it selects E4 for a zone query containing the API runner, checks the positive answer and exhausted count, and reopens after the runner moves outside E4 to check the historical answer stays unchanged. The compass step uses the app-reported hunter origin, checks a nonempty direction-result history rather than an empty result or named position rows, and checks the exhausted count/result after reopening; exact map arrow directions are not checked yet. The trap step pans the embedded crosshair map, confirms a point inside the grid, and checks the waiting status and exhausted count, including after reopening. It does not wait for or shorten the 20-minute activation delay. These checks reuse the running game rather than adding another setup/countdown. The lobby uses the regular test's two players, not the larger, separately staged store fixture. With CI's `--test-output-dir maestro-results/debug`, the explicit PNGs are under that directory in `takeScreenshot/de/` folders. CI collects them into the `store-screenshots` artifact (`de/`, kept 30 days); no separate screenshot suite runs in CI.

The runner flow also activates zoneOnly (`subflows/runner-zone-only.yml`) and captures `de/11-joker-zone-only`: use history and exhausted count are checked after reopening, then fakePosition must show the existing wait notice and keep its `1/1` allowance instead of starting another reveal joker. This tests activation and the pending guard, not the zone-only reveal itself; CI does not wait out or shorten the 30-minute reveal interval, and GPS reporting stays active.

`runner-fake-position.yml` tests fake-position activation in a separate fresh game, since zoneOnly already blocks another reveal joker in the original runner game. The existing runner startup is shared in `subflows/start-runner-game.yml`. The app pans the crosshair map, records the confirmed cell, checks that the saved use keeps that cell and spends the personal allowance (`1/1` to `0/1`), and captures `de/12-joker-fake-position`. Real GPS reports are not replaced by the joker point. Actual fake reveals and personal allowance/privacy across multiple runners remain separate coverage; the reveal interval is unchanged.

The original runner game also covers catching and automatic end (`subflows/runner-catch-result.yml`): cancel once, then confirm the catch through the app; with its only runner caught, the result must open automatically. It checks the caught runner, hunter/team, catch/end timeline and correct game ID, captures `de/13-game-result`, and checks that returning home and relaunching without clearing app data do not resume the ended session. A continued spectator phase with other active runners, finish checks and replay controls remain separate scenarios.

The existing `app/.maestro/store/` flows (`de.yml`, `en.yml`, tag `store`) remain available for optional manual captures, especially English. They are not included by `maestro test .maestro/`, since Maestro does not include subdirectories. With the backend and the E2E APK as above, run from `app/`:

```sh
maestro test .maestro/store/ --test-output-dir store-screenshots
```

Each language's manual PNGs land in `store-screenshots/<timestamp>/<flow>/takeScreenshot/<language>/` (home, create game, lobby so far); do not add `--debug-output`, which moves them there instead. To capture only English, use `maestro test .maestro/store/en.yml --test-output-dir store-screenshots`. The app's language can currently be changed only through the home screen's menu, so later screens cannot simply be captured in both languages without navigating away or repeating the scenario. Play Console upload remains manual.

## GitHub Actions

`.github/workflows/ci.yml` runs a single **Project checks** job on pull requests, pushes to `main`, and manual runs from GitHub's Actions tab.

It checks Go formatting, backend tests and vet, generated API freshness, frontend TypeScript and lint, API client/generation tests, and Android/iOS JavaScript bundle exports. Checks do not regenerate committed files; stale generated output fails CI and must be regenerated (`go generate`, `npm run api:generate`) before pushing.

The workflow uses Node 24 and Go 1.26, caches npm downloads and Go modules/builds, and requires no custom secrets. Actions are pinned to commit hashes, the repository token is read-only, and superseded runs are canceled.

This is validation only: it does not deploy containers, publish images, produce signed native app binaries, or submit to app stores. GitHub-hosted execution starts after the workflow is committed and pushed to GitHub. To block merges on failures, configure a branch protection/ruleset requiring **Project checks** after its first run.

`.github/workflows/e2e.yml` runs the separate **Android E2E (Maestro)** job on pushes to `main` and manual runs (not on pull requests, because it takes roughly 30-40 minutes). It generates the Android project with the Maps key `GOOGLE_MAPS_KEY` pulled from the EAS `production` environment (with the `EXPO_TOKEN` secret, like the release workflow; only the prebuild step sees the key, and `EXPO_TOKEN` is removed before project code runs), builds an x86_64 release APK (`EXPO_PUBLIC_API_URL=http://10.0.2.2:8080`, `E2E_BUILD=true` to allow that plain-HTTP address), installs a pinned, checksum-verified Maestro, boots an API 35 emulator (Pixel 6 profile, 1080×2400; the default screen is too small for the lobby) with KVM and runs `app/.maestro/`. Before the emulator starts, it builds the Go server and runs it in the background with a fresh SQLite file in the runner's temp directory and without a Places key (the flows choose routes on the map). After every run (also successful ones) it uploads the JUnit report, screenshots, logs (including Maestro's `commands.json` with per-command timings) and `backend.log` as the `maestro-results` artifact (kept 7 days). The regular test flows also capture German screenshots; after successful tests, CI checks that all thirteen expected PNGs exist and uploads them as `store-screenshots` (`de/`, kept 30 days). English screenshots are optional manual captures, not another CI test run.

As a trial, a manual run can choose the test runner (`runner` input): `maestro` (default, also for pushes), or [maestro-runner](https://github.com/devicelab-dev/maestro-runner) (pinned, checksum-verified, telemetry off) with its open-source `uiautomator2` driver or its default `devicelab` driver (a free but closed-source on-device agent). maestro-runner runs the same flows without Maestro's fixed waits around each tap; it writes `report.json` (per-step timings), `junit-report.xml` and its log to `maestro-results/runner/`, and explicit screenshots next to the flow files (`app/.maestro/de/`), from where CI collects them. It has no Windows build (WSL only).

`.github/workflows/pages.yml` publishes `website/` (plain HTML/CSS, no build step) to GitHub Pages on pushes to `main` that change it, and on manual runs. One-time setup: in the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. To preview locally, open `website/index.html` in a browser.

## Checks

Run in `app/`:

```sh
npm run typecheck
npm run lint
npm run test:api
npx expo-doctor
```

Run in `backend/`:

```sh
go test ./...
go vet ./...
gofmt -l .
```

Use `npx expo install <package>` when adding app packages, so Expo selects compatible versions. Commit `app/package-lock.json` for reproducible installs. Do not use `npm audit fix --force` blindly: it can replace Expo with an incompatible SDK.
