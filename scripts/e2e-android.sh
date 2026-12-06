#!/usr/bin/env bash
# Runs the Maestro flows against an Android emulator, like scripts/e2e-ios.sh on iOS: a backend of
# its own for the run (fresh database, the per-game test clock on, none of the development settings
# from .env), a release build against it (embedded bundle, no Metro), German as the device language.
# The Maps key comes from .env (GOOGLE_MAPS_KEY). Expects the nix dev shell (go, java, maestro) and
# an Android SDK with an emulator image.
#
#   E2E_AVD        emulator to start if none is running (default: the first of emulator -list-avds)
#   E2E_API_PORT   port of the test backend (default: 8090); the app is built against it
#   E2E_BUILD_APP  0 skips building/installing the app, e.g. for reruns without app changes
#   E2E_FLOWS      flows to run, relative to app/ (default: .maestro/)
set -euo pipefail

repository_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
port="${E2E_API_PORT:-8090}"
api_url="http://localhost:$port"
sdk="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
adb="$sdk/platform-tools/adb"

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
(cd "$work" && exec ./server -addr ":$port" -db "$work/e2e.sqlite" \
  -google-places-api-key="" -test-skip-start-position-check=false -test-clock) > "$work/backend.log" 2>&1 &
backend_pid=$!
for _ in $(seq 30); do
  if curl -fsS "$api_url/health" > /dev/null 2>&1; then break; fi
  if ! kill -0 "$backend_pid" 2>/dev/null; then cat "$work/backend.log" >&2; exit 1; fi
  sleep 1
done

if ! "$adb" devices | grep -q '^emulator-[0-9]*[[:space:]]*device$'; then
  avd="${E2E_AVD:-$("$sdk/emulator/emulator" -list-avds | head -n1)}"
  echo "==> Starting emulator $avd"
  "$sdk/emulator/emulator" -avd "$avd" -no-snapshot-save -no-boot-anim > "$work/emulator.log" 2>&1 &
fi
"$adb" wait-for-device
until [[ "$("$adb" shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]]; do sleep 1; done
serial="$("$adb" devices | awk '/^emulator-[0-9]+[[:space:]]+device$/ { print $1; exit }')"
# The flows pick German in the app itself (subflows/select-german.yml); the device language only
# changes system texts. Images with Google Play allow no root, so this is best effort.
if ! "$adb" -s "$serial" shell am get-config | grep -Eq '^config: ([^- ]+-)*de-rDE-'; then
  echo "==> Switching $serial to German"
  if "$adb" -s "$serial" root > /dev/null 2>&1 && "$adb" -s "$serial" wait-for-device &&
    "$adb" -s "$serial" shell setprop persist.sys.locale de-DE 2>/dev/null; then
    "$adb" -s "$serial" shell setprop ctl.restart zygote
    until "$adb" -s "$serial" shell am get-config 2>/dev/null | grep -Eq '^config: ([^- ]+-)*de-rDE-'; do sleep 1; done
  else
    echo "No root on this emulator image; its system texts stay in their language." >&2
  fi
fi

cd "$repository_root/app"

if [[ "${E2E_BUILD_APP:-1}" != 0 ]]; then
  echo "==> Building and installing the release app against 10.0.2.2:$port"
  # The emulator reaches this computer at 10.0.2.2; E2E_BUILD allows that plain-HTTP address in
  # the manifest, which run:android does not regenerate if android/ exists already.
  E2E_BUILD=true node --env-file-if-exists=../.env node_modules/expo/bin/cli prebuild --platform android --no-install
  E2E_BUILD=true EXPO_PUBLIC_API_URL="http://10.0.2.2:$port" node --env-file-if-exists=../.env \
    node_modules/expo/bin/cli run:android --variant release --device "$serial" --no-bundler
fi

# A folder of its own, so an iOS run at the same time keeps its results.
results=maestro-results/android
echo "==> Running Maestro (results: app/$results/)"
rm -rf "$results"
status=0
MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true \
  maestro --device "$serial" test ${E2E_FLOWS:-.maestro/} -e API_URL="$api_url" \
  --format junit --output "$results/report.xml" \
  --debug-output "$results/debug" --test-output-dir "$results/debug" --flatten-debug-output || status=$?
cp "$work/backend.log" "$results/backend.log"
# Overwrites only what this run took, so running a few flows keeps the other screenshots.
mkdir -p maestro-screenshots/android
find "$results/debug" -path '*/takeScreenshot/android/*' -name '*.png' -exec cp {} maestro-screenshots/android/ \;
echo "Screenshots: app/maestro-screenshots/android/"
exit "$status"
