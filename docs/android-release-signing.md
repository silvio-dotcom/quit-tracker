# Android release signing (AAB)

## Overview
Quit Tracker’s Android app uses Capacitor. Debug builds use the checked-in debug keystore for personal sideloads. **Play Store** builds need a release keystore.

## Local release AAB
1. Create a release keystore (once):  
   `keytool -genkey -v -keystore quit-tracker-release.keystore -alias quit-tracker -keyalg RSA -keysize 2048 -validity 10000`
2. Set environment variables before Gradle:
   - `ANDROID_KEYSTORE_PATH` — path to `.keystore`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`
3. Sync web assets: `npm run cap:sync`
4. Build: `cd android && ./gradlew bundleRelease`
5. Output: `android/app/build/outputs/bundle/release/app-release.aab`

## GitHub Actions
Workflow **Android release AAB** (`android-release-aab.yml`) runs on **manual dispatch** only.

Required repository secrets (skip gracefully if missing):
- `ANDROID_KEYSTORE_BASE64` — base64 of the `.keystore` file
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

The workflow decodes the keystore to a temp file, sets signing env vars, and runs `bundleRelease`.

## Versioning
`android/app/build.gradle` sets `versionCode` and `versionName` (e.g. `34` / `1.0.0`). Bump these with each store release.