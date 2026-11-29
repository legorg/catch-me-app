# Catch me! frontend end-to-end test specification

Status legend: **[done]** implemented, **[next]** agreed as the next step, **[planned]** agreed, details still open, **[open]** not decided yet.

## Goal

Automated end-to-end tests that drive the installed app through real screens against a real backend and run in the GitHub Actions pipeline. They complement, not replace, the existing backend Go tests and the app's logic tests (`npm run test:api`).

## Current pipeline [done]

- `.github/workflows/ci.yml` (every push/PR): `gofmt`, `go test ./...`, `go vet ./...`, generated API freshness, app `typecheck`, `lint`, `test:api`, and `expo export` for Android and iOS (bundle check only), plus DevGuard scans.
- `.github/workflows/release.yml` (tags): `typecheck`, `lint`, `test:api`, then an EAS production build.
- No UI or end-to-end tests run anywhere. `app/tests/*.test.ts` test pure logic only; no screen is rendered. `test:lint-rules` and `knip` are not part of either pipeline.

## Framework decision

- **Maestro [next]:** black-box YAML flows against an installed build, automatic waiting, recommended by Expo. Needs no edits to the generated native directories. GPS can be set (`setLocation`, `travel`), and `runScript` can call HTTP endpoints.
- Not chosen: **Detox** (gray-box and fast, but complex native setup and often late support for new React Native versions), **Appium** (heavy and slower), **Playwright/Cypress** on Expo Web (no `react-native-web`; maps, location and background tracking are native, so they would test a different app).
- **React Native Testing Library [open]:** possible later complement for component tests without a device; not end-to-end.

## Test environment

- **Platform [done]:** Android emulator on a Linux GitHub Actions runner. **iOS [open]:** needs macOS runners (much more expensive); decide later.
- **Runner choice:** GitHub Actions rather than EAS Workflows, because the backend must be reachable from the device. On a GitHub runner the Go API runs next to the emulator, reachable at `http://10.0.2.2:8080`. EAS Workflows would need a publicly hosted backend, which does not exist yet (see the game spec's "Deployment and pipeline").
- **Separate job:** APK build (prebuild + Gradle) plus emulator take roughly 15-25 minutes, so E2E runs as its own workflow (`.github/workflows/e2e.yml`) and not inside the 15-minute `checks` job. It runs on pushes to `main` and manually; **open:** also on pull requests.
- **Database:** a fresh SQLite file per run; never a shared or persistent database.
- **Parallel build preparation [done, not yet verified in CI]:** after prebuild, the APK build, checksum-verified Maestro installation, and Go backend build/start run concurrently on one runner. All three workers are awaited and must succeed before emulator startup. Each has a separate log, printed in a workflow log group and uploaded on failure. The emulator and Maestro flows remain sequential to avoid competing with Gradle for resources or sharing one device concurrently; no extra runner is needed. Actual wall-clock savings still need measuring in GitHub Actions.
- **Emulator snapshot cache [done, not yet verified in CI]:** the workflow restores a clean API 35 / Google APIs / x86_64 / Pixel 6 AVD. On a cache miss it boots an empty emulator, explicitly saves `default_boot`, waits for shutdown, and uploads the cache before installing the app. Test runs load the snapshot without saving their state; app data and game sessions never enter the cache. The cache key includes the emulator and system-image package metadata; bump its `avd-v1` prefix when changing AVD settings. A cache miss takes extra setup time; the speedup on cache hits still needs measuring in GitHub Actions.

## Rules for tests

- **Real positions:** use Maestro's `setLocation`/`travel` to satisfy the start and finish position checks (50 m). Do not use `TEST_SKIP_START_POSITION_CHECK`; tracking and reporting stay real.
- **Several players [decided]:** one emulator plus API-driven players. The app under test controls one player. Other players (joining, Ready, position reports, catching) are driven through the backend API from the flow (`runScript`), using the generated API contract, not a separate fake game model. The app's role changes between flows (runner with API hunters, hunter with API runners, spectator), so every role's UI is tested against real opponents. Several emulators side by side were rejected for now: Maestro runs flows on several devices independently without synchronization points, two emulators strain the standard runner and add flakiness; reconsider only for single tests that need two real app UIs at once (e.g. teammates seeing each other).
- **Selectors:** add stable `testID`s to the elements the flows use. Do not rely on translated texts, which break with i18n changes.
- **Maps:** without a Google Maps key the map renders empty. Do not assert on map tiles. Avoid gestures such as turning the grid; use the default orientation.
- **Permissions:** grant location permissions at launch (`launchApp` permissions) instead of tapping system dialogs.
- **Privacy:** test data is synthetic; no real player positions in fixtures, logs or artifacts.

## Steps

Each step is delivered and reviewed on its own.

1. **Local Maestro setup [done]:** `app/.maestro/smoke.yml` (app starts, home screen visible) against a locally installed Android release build, the first `testID`s on the home screen (`home-join-code`, `home-join`, `home-create`) and README instructions. Passed locally on an API 37 emulator.
2. **Pipeline job [done, not yet run on GitHub]:** `.github/workflows/e2e.yml`, a separate job on pushes to `main` and manual runs: builds an x86_64 release APK, boots an API 35 emulator (Pixel 6 profile, 1080×2400: on the runner's tiny default screen the lobby's map and pinned footer hide the player list, so `lobby-me` never becomes visible), runs the Maestro flows and uploads the JUnit report, screenshots and logs on failure. Starting the Go backend with a fresh database moves to step 3, because the smoke flow does not need it.
3. **Backend for flows [next]:**
   - **Places key [done]:** the server starts without a Google Places key; then only routes chosen on the map work, generated routes fail with 503 without calling Google. E2E flows therefore always choose the route on the map and need no secret.
   - **Cleartext HTTP [done]:** `E2E_BUILD=true` makes `app/app.config.js` set `usesCleartextTraffic` on Android, so the E2E release APK can reach `http://10.0.2.2:8080`; other builds keep blocking cleartext HTTP. The E2E workflow sets it.
   - **Backend in CI [done, not yet run on GitHub]:** the E2E workflow builds the Go server, starts it in the background on port 8080 with a fresh SQLite file in the runner's temp directory and without a Places key, waits up to 30 s for `/health`, and uploads `backend.log` with the Maestro results on failure.
   - **API players and first real flow [done, locally]:** `app/.maestro/scripts/create-game.js` (game with a route chosen on the map, join codes in `output.game`) and `join-player.js` (`CODE`, `NAME`, token in `output.players[NAME]`); `join-lobby.yml`: an API hunter joins, the app joins as a runner by code and name, and the lobby shows the app's player (`lobby-me`) and the API hunter. `subflows/wait-accepting-location-accuracy.yml` waits for an element and meanwhile accepts Google Play services' "Location Accuracy" dialog, which high-accuracy tracking shows once per device (by resource ID, not text). Swipes start between the map and the lobby's pinned footer (75 % to 58 % of the screen height), since swiping on the map pans it and the footer does not scroll. Passed locally three times in a row; **in CI it needs the Maps key** (the lobby shows a map).
   - **Game start flow [done, locally]:** `game-start.yml`: an API hunter joins, gets a hunter team (`set-hunter-team.js`) and gets ready (`set-ready.js`); `setLocation` puts the emulator at the route's start, the app joins as a runner (shared `subflows/join-game.yml`), reports that position through its real tracking, waits until Ready is enabled (`lobby-ready`), taps it once, and reaches the running game (`game-catch`, the runner's catch button). The countdown (`lobby-countdown`) is checked only optionally, since on slow emulators the tap can outlast the 10 seconds. `launchApp` with `permissions: all: allow` also grants background location; no extra dialog appeared. Passed locally in five of six full runs on a software-rendered emulator; the remaining failure was the countdown timing, fixed as described.
   - **Found app crash [open]:** once, about 30 s after the game had started and with the app idle on the game screen, the release app crashed with `TypeError: Cannot read property 'find' of undefined` in `GameScreen` (all candidates read `state.players.find`, so a state without `players` reached the screen). The backend answered every request with 200 and a full state. Not reproduced in about 40 minutes of further runs (idle games, background/foreground cycles, repeated suites). Likely cause, unconfirmed: expo/fetch on Android sometimes resolves a fast response's body as an empty string ([expo/expo#53178](https://github.com/expo/expo/issues/53178), open for Expo 58.0.23); the generated client then returns `{}` as the game state. Investigation paused; no app change yet.
   - **Android Maps key [done, not yet run on GitHub]:** the "Generate Android project" step pulls the EAS `production` environment with `EXPO_TOKEN`, extracts only `GOOGLE_MAPS_KEY` (readable there, not secret), deletes the file, masks the key, unsets `EXPO_TOKEN` and passes the key to `expo prebuild` alone; a missing or secret key fails the step with a clear message. **Needs:** the key's Android restriction must also allow `de.loewenburg.catchme` with the CI debug SHA-1 `5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25` (set in Google Cloud Console).
4. **Game flows [planned]:** extend step by step:
   - create game (playground, settings, codes),
   - join by code and name, hunter team selection,
   - lobby, Ready and countdown,
   - running game (positions, reveals, jokers),
   - catch and finish, spectator view,
   - automatic end and result screen.
5. **Store screenshots [in progress]:** German phone screenshots are captured with `takeScreenshot` during the regular Android E2E flows, avoiding a second CI suite and duplicate game setup. `smoke.yml` captures home and checks/captures the create screen, `join-lobby.yml` captures the regular two-player lobby before scrolling, and `game-start.yml` captures the running runner screen. `subflows/select-german.yml` picks German after each clean launch; the language is only kept while the app runs and can currently be changed only on the home screen. CI collects explicit PNGs from `maestro-results/debug/**/takeScreenshot/de/`, checks all four expected images, and uploads `store-screenshots` (`de/`, kept 30 days). **Integration [done, not yet verified on an emulator or in CI]:** the separate store invocation is removed from CI; time savings still need measuring. English images are deferred/optional with fewer screens for now: the existing manual `app/.maestro/store/en.yml` still captures home, create and the separately staged larger lobby; `de.yml` also remains available manually. No extra runtime language switch or duplicate scenarios are added to the app. Upload to Play Console stays manual. Current emulator: Pixel 6, 1080×2400; Android demo mode and 1080×1920 remain planned. Test data is synthetic and maps need the Maps key. The home screen's development hint and server address are shown only in development builds (`__DEV__`). **Next, separately reviewable:** hunter gameplay, runner/hunter jokers, catch/finish and spectator transitions, automatic end and result/replay, with screenshots added to their E2E scenarios rather than a parallel fixture suite. **Open:** automatic Play upload.
6. **iOS [open]:** same flows on an iOS simulator once cost and runner are decided.
