#!/usr/bin/env bash
# Runs the Maestro flows against an iOS simulator with a visible window. Builds and installs a
# Release build (embedded bundle, no Metro) and starts a backend of its own for the run: a fresh
# database, the per-game test clock on, and none of the development settings from .env (start
# position check on, no Places key). A backend from make run keeps running, untouched, on :8080.
# Expects the nix dev shell (go, maestro).
#
#   E2E_SIMULATOR  simulator name (default: iPhone 17)
#   E2E_API_PORT   port of the test backend (default: 8090); the app is built against it
#   E2E_BUILD_APP  0 skips building/installing the app, e.g. for reruns without app changes
#   E2E_FLOWS      flows to run, relative to app/ (default: .maestro/)
set -euo pipefail

repository_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
simulator="${E2E_SIMULATOR:-iPhone 17}"
port="${E2E_API_PORT:-8090}"
api_url="http://localhost:$port"

udid="$(xcrun simctl list devices available | grep -F "    $simulator (" | head -n1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')"
if [[ -z "$udid" ]]; then
  echo "No available simulator named \"$simulator\". Pick one from: xcrun simctl list devices available" >&2
  exit 1
fi
if curl -fsS "$api_url/health" > /dev/null 2>&1; then
  echo "Port $port is taken; stop that server or pick another E2E_API_PORT." >&2
  exit 1
fi

work="$(mktemp -d)"
backend_pid=""
cleanup() {
  if [[ -n "$backend_pid" ]]; then kill "$backend_pid" 2>/dev/null || true; fi
  rm -rf "$work"
}
trap cleanup EXIT

echo "==> Starting the test backend on $api_url"
(cd "$repository_root/backend" && go build -o "$work/server" ./cmd/server)
# Started outside backend/, so it does not read ../.env; every setting is explicit anyway.
(cd "$work" && exec ./server -addr "127.0.0.1:$port" -db "$work/e2e.sqlite" \
  -google-places-api-key="" -test-skip-start-position-check=false -test-clock) > "$work/backend.log" 2>&1 &
backend_pid=$!
for _ in $(seq 30); do
  if curl -fsS "$api_url/health" > /dev/null 2>&1; then break; fi
  if ! kill -0 "$backend_pid" 2>/dev/null; then cat "$work/backend.log" >&2; exit 1; fi
  sleep 1
done

echo "==> Booting $simulator ($udid)"
xcrun simctl boot "$udid" 2>/dev/null || true
open -a Simulator --args -CurrentDeviceUDID "$udid" ||
  echo "Simulator.app not found; running without a window (Xcode > Settings > Components installs it)." >&2
xcrun simctl bootstatus "$udid" -b > /dev/null

cd "$repository_root/app"

if [[ "${E2E_BUILD_APP:-1}" != 0 ]]; then
  echo "==> Building and installing the Release app against $api_url"
  EXPO_PUBLIC_API_URL="$api_url" node node_modules/expo/bin/cli run:ios \
    --configuration Release --device "$udid" --no-bundler
fi

# A folder of its own, so an Android run at the same time keeps its results.
results=maestro-results/ios
echo "==> Running Maestro (results: app/$results/)"
rm -rf "$results"
status=0
MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true \
  maestro --device "$udid" test ${E2E_FLOWS:-.maestro/} -e API_URL="$api_url" \
  --format junit --output "$results/report.xml" \
  --debug-output "$results/debug" --test-output-dir "$results/debug" --flatten-debug-output || status=$?
cp "$work/backend.log" "$results/backend.log"
# Overwrites only what this run took, so running a few flows keeps the other screenshots.
mkdir -p maestro-screenshots/ios
find "$results/debug" -path '*/takeScreenshot/ios/*' -name '*.png' -exec cp {} maestro-screenshots/ios/ \;
echo "Screenshots: app/maestro-screenshots/ios/"
exit "$status"
