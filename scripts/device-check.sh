#!/bin/sh
# Runs one set of Maestro checks on a running emulator and saves pictures and reports in results/.
# The emulator image must allow `adb root`, so it can't be one with the Play Store.
#   sh scripts/device-check.sh path/to/app.apk flow|light|dark|large-text|small|tablet
set -eu
app=io.github.ayush0305.hazri
apk=$1
set=$2
report=results/maestro-$set.txt
mkdir -p results/screens

adb root && adb wait-for-device
adb shell settings put global auto_time 0
adb shell cmd alarm set-timezone Asia/Kolkata
# The emulator's own launcher can stall while it starts, and its dialog would cover the app. No check
# needs a home screen.
adb shell pm disable-user --user 0 com.google.android.apps.nexuslauncher
# A fixed Wednesday morning, so every run shows the same day: 23 December 2026, 11:20 in India.
adb shell "TZ=Asia/Kolkata date 122311202026.00"
adb install -r "$apk"

run() {
  # A pipe would hide Maestro's exit code, so write the report first and then show it.
  status=0
  maestro test "$@" >> "$report" 2>&1 || status=$?
  cat "$report"
  return $status
}

if [ "$set" = flow ]; then
  run maestro/main-flow.yaml
  exit
fi

# The other sets use demo data, written straight into the app's private folder. Starting the app once
# makes that folder.
adb shell am start -W -n $app/.MainActivity
sleep 8
adb shell am force-stop $app
node scripts/make-demo-db.mts results/demo.db 2026-12-23
folder=/data/data/$app/files/SQLite
adb shell "rm -f $folder/hazri.db*"
adb push results/demo.db $folder/hazri.db
rm results/demo.db
owner=$(adb shell stat -c %u /data/data/$app | tr -d '\r')
adb shell "chown -R $owner:$owner $folder && restorecon -R $folder"

case $set in
  dark) adb shell cmd uimode night yes ;;
  large-text) adb shell settings put system font_scale 2.0 ;;
  # 360 x 640 dp, a small low-cost phone.
  small) adb shell wm size 720x1280 && adb shell wm density 320 ;;
  # 800 x 1280 dp, a tablet.
  tablet) adb shell wm size 1600x2560 && adb shell wm density 320 ;;
esac

run -e SET="$set" maestro/tour.yaml
if [ "$set" = light ]; then
  # A hardware keyboard must show where the focus is.
  adb shell am force-stop $app
  adb shell am start -W -n $app/.MainActivity
  sleep 5
  for stop in 1 2 3 4 5 6 7 8 9 10 11 12; do
    adb shell input keyevent KEYCODE_TAB
    case $stop in
      3 | 6 | 9 | 12) sleep 1 && adb exec-out screencap -p > results/screens/light-focus-$stop.png ;;
    esac
  done
  run maestro/reminder.yaml
  adb shell dumpsys alarm | grep -A6 "$app" > results/alarms.txt

  # The demo day's last class ends at 16:00, so the reminder is due at 16:15. Android may hold it for up
  # to an hour, so jump past that and wait for it to arrive.
  adb shell input keyevent KEYCODE_HOME
  adb shell "TZ=Asia/Kolkata date 122317202026.00"
  tries=0
  until adb shell dumpsys notification --noredact | grep "Mark your attendance" > results/notification.txt; do
    tries=$((tries + 1))
    [ $tries -lt 30 ] || { echo "The reminder didn't arrive."; exit 1; }
    sleep 2
  done
  adb shell cmd statusbar expand-notifications
  sleep 2
  adb exec-out screencap -p > results/screens/light-notification.png
fi
