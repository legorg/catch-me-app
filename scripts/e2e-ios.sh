#!/usr/bin/env bash
# Runs the Maestro flows against an iOS simulator with a visible window and the local backend
# (start it first with make run). Builds and installs a Release build (embedded bundle, no Metro).
# Expects the nix dev shell (maestro).
#
#   E2E_SIMULATOR  simulator name (default: iPhone 17)
#   E2E_API_URL    backend for the app and the flow scripts (default: http://localhost:8080)
#   E2E_BUILD_APP  0 skips building/installing the app, e.g. for reruns without app changes
#   E2E_FLOWS      flows to run, relative to app/ (default: .maestro/)
set -euo pipefail

repository_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
simulator="${E2E_SIMULATOR:-iPhone 17}"
api_url="${E2E_API_URL:-http://localhost:8080}"

if ! curl -fsS "$api_url/health" > /dev/null 2>&1; then
  echo "No backend at $api_url; start it with make run." >&2
  exit 1
fi

udid="$(xcrun simctl list devices available | grep -F "    $simulator (" | head -n1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')"
if [[ -z "$udid" ]]; then
  echo "No available simulator named \"$simulator\". Pick one from: xcrun simctl list devices available" >&2
  exit 1
fi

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

echo "==> Running Maestro (results: app/maestro-results/)"
rm -rf maestro-results
MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true \
  maestro --device "$udid" test ${E2E_FLOWS:-.maestro/} -e API_URL="$api_url" \
  --format junit --output maestro-results/report.xml \
  --debug-output maestro-results/debug --test-output-dir maestro-results/debug --flatten-debug-output
