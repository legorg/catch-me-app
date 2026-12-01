#!/usr/bin/env bash
# The API 35 Google APIs image supports su. Run after the emulator action's boot
# and unlock sequence: restarting zygote during that sequence breaks its input command.
set -eu
device=(adb -s emulator-5554)
"${device[@]}" shell su 0 setprop persist.sys.locale de-DE
"${device[@]}" shell su 0 setprop ctl.restart zygote

# sys.boot_completed can still be 1 during a framework restart. Wait for the new
# configuration and a working input service before saving the clean snapshot.
until "${device[@]}" shell am get-config | grep -Eq '^config: ([^- ]+-)*de-rDE-' &&
      "${device[@]}" shell input keyevent 82; do
  sleep 1
done
