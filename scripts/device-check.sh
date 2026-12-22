#!/bin/sh
# Runs the Maestro flows on a running emulator and saves screenshots and reports under results/.
# The emulator image must allow `adb root`, so it can't be one with the Play Store.
#   sh scripts/device-check.sh path/to/app.apk
set -eu
app=io.github.ayush0305.hazri
apk=$1
mkdir -p results/screens

adb root && adb wait-for-device
adb shell settings put global auto_time 0
adb shell cmd alarm set-timezone Asia/Kolkata || adb shell setprop persist.sys.timezone Asia/Kolkata
# A fixed Wednesday morning, so every run shows the same day: 23 December 2026, 11:20 in India.
adb shell "TZ=Asia/Kolkata date 122311202026.00"
adb install -r "$apk"

maestro test maestro/main-flow.yaml 2>&1 | tee results/maestro.txt

# The tour runs on demo data, written straight into the app's private folder.
adb shell am force-stop $app
rm -f results/demo.db
node scripts/make-demo-db.mts results/demo.db 2026-12-23
folder=/data/data/$app/files/SQLite
adb shell "rm -f $folder/hazri.db*"
adb push results/demo.db $folder/hazri.db
owner=$(adb shell stat -c %u /data/data/$app | tr -d '\r')
adb shell "chown -R $owner:$owner $folder && restorecon -R $folder"
rm results/demo.db

tour() { maestro test -e SET="$1" maestro/tour.yaml 2>&1 | tee -a results/maestro.txt; }
tour light
maestro test maestro/reminder.yaml 2>&1 | tee -a results/maestro.txt
adb shell dumpsys alarm | grep -B1 -A6 "$app" > results/alarms.txt || true

adb shell cmd uimode night yes
tour dark
adb shell cmd uimode night no

adb shell settings put system font_scale 2.0
tour large-text
adb shell settings put system font_scale 1.0

# 360 x 640 dp, a small low-cost phone. Then 800 x 1280 dp, a tablet.
adb shell wm size 720x1280 && adb shell wm density 320
tour small
adb shell wm size 1600x2560 && adb shell wm density 320
tour tablet
adb shell wm size reset && adb shell wm density reset

if grep -q 'FAILED' results/maestro.txt; then exit 1; fi
