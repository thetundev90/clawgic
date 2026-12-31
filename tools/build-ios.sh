#!/bin/bash
# Builds the iPhone app on a Mac with Xcode 27 or later. Usage: tools/build-ios.sh test | sign | testflight | public
#   test        only checks that the app builds; needs no Apple account
#   sign        also signs it, to check the Apple key, but sends nothing
#   testflight  signs it and sends it to Apple, for your own testers only
#   public      the same, but the build may go on the public App Store
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
mode=${1:?test, sign, testflight or public}
case $mode in test|sign|testflight|public) ;; *) echo "Unknown: $mode"; exit 1 ;; esac
work=$(mktemp -d); trap 'rm -rf "$work"' EXIT
team=
# Real ads only in builds for the App Store. Everything else shows Google's test ads, so testers can't harm the AdMob account.
if [ "$mode" = public ]; then node tools/use-ads.js; export ADS=real; fi
if [ "$mode" != test ]; then team=$(node tools/check-apple.js "$mode"); fi

npm ci --ignore-scripts
npm run sync
xcodebuild -version
sdk=$(xcrun --sdk iphoneos --show-sdk-version)
if [ "${sdk%%.*}" -lt 27 ]; then echo "This Mac has the iOS $sdk SDK. Apple requires 27 or later from April 2027."; exit 1; fi
mkdir -p build
# The build number is the date and time, because Apple needs it to rise.
# Signed ad hoc here; the real App Store signature is added at export.
if ! xcodebuild archive -project ios/App/App.xcodeproj -scheme App -configuration Release \
  -destination generic/platform=iOS -archivePath "$work/app.xcarchive" \
  CURRENT_PROJECT_VERSION="$(date -u +%Y%m%d%H%M)" CODE_SIGN_STYLE=Automatic \
  CODE_SIGN_IDENTITY=- AD_HOC_CODE_SIGNING_ALLOWED=YES DEVELOPMENT_TEAM="$team" > build/xcodebuild.log 2>&1; then
  grep -E 'error:' build/xcodebuild.log | sort -u | head -20 || true
  tail -40 build/xcodebuild.log; exit 1
fi
test -d "$work/app.xcarchive/Products/Applications/App.app"
echo "The app builds"
if [ "$mode" = test ]; then exit 0; fi

for n in APP_STORE_CONNECT_KEY_IDENTIFIER APP_STORE_CONNECT_ISSUER_ID; do export $n="$(printf %s "${!n}" | tr -d '[:space:]')"; done
printf '%s\n' "$APP_STORE_CONNECT_PRIVATE_KEY" > "$work/key.p8"
sed "s/TEAM_ID/$team/" ios/ExportOptions.plist > "$work/export.plist"
if [ "$mode" = public ]; then /usr/libexec/PlistBuddy -c 'Delete :testFlightInternalTestingOnly' "$work/export.plist"; fi
if [ "$mode" = sign ]; then sed -i '' 's/>upload</>export</' "$work/export.plist"; fi
xcodebuild -exportArchive -archivePath "$work/app.xcarchive" -exportPath "$work/out" \
  -exportOptionsPlist "$work/export.plist" -allowProvisioningUpdates \
  -authenticationKeyPath "$work/key.p8" -authenticationKeyID "$APP_STORE_CONNECT_KEY_IDENTIFIER" \
  -authenticationKeyIssuerID "$APP_STORE_CONNECT_ISSUER_ID"
if [ "$mode" = sign ]; then echo "Signed, not sent"; else echo "Sent to Apple"; fi
