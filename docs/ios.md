# iOS (Capacitor)

## Requirements
- **macOS** with **Xcode** (current stable)
- **Apple Developer** account (for device testing and App Store)
- Node.js 20+ and `npm ci` in this repo

## Project layout
The `ios/` folder is a Capacitor iOS project generated with `npx cap add ios`. Bundle ID placeholder: `com.silviodotcom.quittracker` (Android uses `io.github.silviodotcom.quittracker` in Gradle — change in Xcode if you want both stores to match).

## Plugins configured
- **Local Notifications** — smart reminders (permission prompt on first use)
- **Share** — progress cards and buddy updates
- **App**, **Status Bar** — shell behavior

## Build steps (on a Mac)
1. `npm ci && npm run cap:sync` (syncs `www/` into native projects)
2. `npx cap open ios`
3. In Xcode: select your Team, fix Signing, choose a device or simulator
4. Product → Archive for TestFlight/App Store

Icons and splash are generated from `/icons` via existing npm icon scripts; re-run `npm run icons` before sync if assets change.

## Not supported in this Linux CI agent
iOS binaries cannot be built on Linux. This repo commits the `ios/` project so a Mac owner can open and ship without re-scaffolding.

## Android workflow unchanged
iOS does not alter `android-apk.yml` or `android-release-aab.yml`; `npm run cap:sync` updates both platforms when run locally.