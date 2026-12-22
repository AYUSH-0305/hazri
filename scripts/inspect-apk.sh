#!/bin/sh
# Prints the size and permissions of a built APK, and fails if it could use the internet.
#   sh scripts/inspect-apk.sh [path/to/app.apk]
apk=${1:-android/app/build/outputs/apk/release/app-release.apk}
aapt=$(ls -d "$ANDROID_HOME"/build-tools/*/ | sort -V | tail -1)aapt2
echo "size: $(wc -c < "$apk" | tr -d ' ') bytes"
"$aapt" dump badging "$apk" | grep -E '^(package|minSdkVersion|sdkVersion|targetSdkVersion|native-code)'
permissions=$("$aapt" dump permissions "$apk")
echo "$permissions"
if echo "$permissions" | grep -q 'android.permission.INTERNET'; then
  echo 'FAIL: this build can use the internet.' >&2
  exit 1
fi
echo 'OK: no internet permission.'
