setup:
pnpm install
cd ios && pod install

check everything builds and launches on both platforms (needs an android emulator running):
./scripts/verify-release.sh

release:
-put your upload keystore in android/app (its name and passwords are in android/gradle.properties). without it the build is signed with the debug key and play will reject it
-cd android && ./gradlew bundleRelease
-the bundle is in android/app/build/outputs/bundle/release
