#!/usr/bin/env bash
# Copies the end-to-end tests' screenshots (app/maestro-screenshots/<platform>/, from make e2e and
# make e2e-android) into the website as JPEGs 1080 px wide, under the names index.html uses.
# Needs macOS (sips). Platforms without screenshots are left as they are.
set -euo pipefail

repository_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"

# Website name, then the test screenshot it comes from.
shots=(
  home:01-home
  create:02-create
  lobby:03-lobby
  runner:16-big-game-runner
  hunter:14-big-game-hunter
  joker-show-runners:15-big-game-show-runners
  joker-query-zone:07-joker-query-zone
  joker-trap:09-joker-trap
  joker-show-hunters:10-joker-show-hunters
  joker-fake-position:12-joker-fake-position
  result:17-big-game-result
)

for platform in ios android; do
  from="$repository_root/app/maestro-screenshots/$platform"
  to="$repository_root/website/assets/screenshots/$platform"
  if [[ ! -d "$from" ]]; then
    target=e2e
    [[ "$platform" == android ]] && target=e2e-android
    echo "No $platform screenshots in $from; run make $target first." >&2
    continue
  fi
  mkdir -p "$to"
  for shot in "${shots[@]}"; do
    name="${shot%%:*}"
    source="$from/${shot#*:}.png"
    if [[ ! -f "$source" ]]; then
      echo "Missing $source; keeping the website's $platform/$name.jpg" >&2
      continue
    fi
    sips --resampleWidth 1080 -s format jpeg -s formatOptions 82 "$source" --out "$to/$name.jpg" > /dev/null
    if [[ "$platform" == android ]]; then
      # Without the navigation bar's 63 px: the website's Android frame is 1080 × 2337 (see styles.css).
      sips --cropToHeightWidth 2337 1080 --cropOffset 0 0 "$to/$name.jpg" > /dev/null
    fi
  done
  echo "Updated $to"
done
