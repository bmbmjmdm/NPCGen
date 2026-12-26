#!/bin/bash
cd "$(dirname "$0")/.." || exit 1

LOGS="build-logs"
APK="android/app/build/outputs/apk/release/app-release.apk"
AAB="android/app/build/outputs/bundle/release/app-release.aab"
PACKAGE=$(sed -n 's/.*applicationId "\(.*\)"/\1/p' android/app/build.gradle)
NAMESPACE=$(sed -n 's/.*namespace "\(.*\)"/\1/p' android/app/build.gradle)
PROJECT=$(basename ios/*.xcodeproj .xcodeproj)
BUNDLE_ID=$(sed -n 's/.*PRODUCT_BUNDLE_IDENTIFIER = "*\(com[^;"]*\)"*;.*/\1/p' "ios/$PROJECT.xcodeproj/project.pbxproj" | head -1)

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
STUDIO_JDK="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
if [ -z "$JAVA_HOME" ] && [ -d "$STUDIO_JDK" ]; then
  export JAVA_HOME="$STUDIO_JDK"
fi

rm -rf "$LOGS"
mkdir -p "$LOGS"
SUMMARY="$LOGS/summary.txt"

step() {
  local name="$1"
  shift
  printf '%-24s' "$name"
  if "$@" >"$LOGS/$name.log" 2>&1; then
    echo "ok"
    echo "ok    $name" >>"$SUMMARY"
  else
    echo "FAILED (see $LOGS/$name.log)"
    echo "FAIL  $name" >>"$SUMMARY"
    return 1
  fi
}

environment() {
  sw_vers
  node --version
  "${JAVA_HOME:+$JAVA_HOME/bin/}java" -version
  xcodebuild -version
  pod --version
  ls "$ANDROID_HOME/platforms" "$ANDROID_HOME/build-tools" "$ANDROID_HOME/ndk"
}

install_packages() {
  [ -f node_modules/.package-lock.json ] && rm -rf node_modules
  pnpm install --no-frozen-lockfile
}

android_build() {
  rm -rf android/build/generated/autolinking
  (cd android && ./gradlew bundleRelease assembleRelease --console=plain)
}

build_tool() {
  local tool
  tool=$(ls -d "$ANDROID_HOME"/build-tools/*/"$1" | sort -V | tail -1)
  shift
  "$tool" "$@"
}

target_sdk() {
  build_tool aapt2 dump badging "$APK" | grep -E 'package:|targetSdkVersion' &&
    build_tool aapt2 dump badging "$APK" | grep -Eq "targetSdkVersion:'(3[6-9]|[4-9][0-9])'"
}

page_size() {
  node scripts/check-page-size.js "$APK" && build_tool zipalign -c -P 16 4 "$APK"
}

emulator() {
  "$ANDROID_HOME/platform-tools/adb" devices | awk '/^emulator-.*device$/ {print $1; exit}'
}

android_launch() {
  local adb=("$ANDROID_HOME/platform-tools/adb" -s "$(emulator)")
  local pid
  for _ in $(seq 60); do
    [ "$("${adb[@]}" shell getprop sys.boot_completed | tr -d '\r')" = "1" ] && break
    sleep 2
  done
  echo "page size: $("${adb[@]}" shell getconf PAGE_SIZE)"
  "${adb[@]}" install -r "$APK" || return 1
  "${adb[@]}" logcat -c
  "${adb[@]}" shell am start -W -n "$PACKAGE/$NAMESPACE.MainActivity"
  sleep 15
  "${adb[@]}" exec-out screencap -p >"$LOGS/android.png"
  "${adb[@]}" logcat -b crash -d
  pid=$("${adb[@]}" shell pidof "$PACKAGE" | tr -d '\r')
  if [ -z "$pid" ]; then
    echo "$PACKAGE is not running"
    "${adb[@]}" logcat -d | grep -E "$PACKAGE|AndroidRuntime|ActivityManager|ActivityTaskManager"
    return 1
  fi
  "${adb[@]}" logcat -d --pid="$pid"
}

ios_pods() {
  (cd ios && { bundle check || bundle install; } && bundle exec pod install) ||
    (cd ios && pod install)
}

ios_build() {
  set -o pipefail
  xcodebuild -workspace "ios/$PROJECT.xcworkspace" -scheme "$PROJECT" \
    -configuration Release -sdk iphonesimulator \
    -destination 'generic/platform=iOS Simulator' \
    -derivedDataPath ios/build CODE_SIGNING_ALLOWED=NO build
}

ios_launch() {
  local device
  device=$(xcrun simctl list devices available | grep iPhone | grep -Eo '[0-9A-F-]{36}' | tail -1)
  xcrun simctl boot "$device"
  xcrun simctl bootstatus "$device"
  xcrun simctl install "$device" "$(ls -d ios/build/Build/Products/Release-iphonesimulator/*.app | head -1)" || return 1
  xcrun simctl launch "$device" "$BUNDLE_ID" || return 1
  sleep 10
  xcrun simctl io "$device" screenshot "$LOGS/ios.png"
  xcrun simctl spawn "$device" launchctl list | grep "$BUNDLE_ID"
}

echo "Verifying $PROJECT"
step environment environment

if step install install_packages; then
  [ -f tsconfig.json ] && step types node_modules/.bin/tsc --noEmit
  step lint node_modules/.bin/eslint . --quiet
  step tests node_modules/.bin/jest

  if step android-build android_build; then
    step android-target-sdk target_sdk
    step android-page-size page_size
    if [ -n "$(emulator)" ]; then
      step android-launch android_launch
    else
      echo "skip  android-launch (start an emulator to include it)" | tee -a "$SUMMARY"
    fi
  fi

  if step ios-pods ios_pods && step ios-build ios_build; then
    step ios-launch ios_launch
  fi
fi

echo
cat "$SUMMARY"
[ -f "$AAB" ] && echo "Play bundle: $AAB"
! grep -q '^FAIL' "$SUMMARY"
