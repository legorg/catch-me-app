
run::
	(cd backend && go run ./cmd/server)
generate::
	(cd backend && go generate ./cmd/server) && (cd app && npm run api:generate)

android::
	nix develop --command npm --prefix app run android

ios::
	nix develop --command npm --prefix app run ios

# Release builds against the production API, with the JavaScript bundled in so they run without Metro.
# An exported EXPO_PUBLIC_API_URL wins over .env; override with make android-prod PROD_API_URL=https://….
PROD_API_URL ?= https://xyz.l3montree.cloud

android-prod::
	EXPO_PUBLIC_API_URL=$(PROD_API_URL) nix develop --command npm --prefix app run android:prod

ios-prod::
	EXPO_PUBLIC_API_URL=$(PROD_API_URL) nix develop --command npm --prefix app run ios:prod


release: android-release ios-release

# Store builds on this machine instead of the EAS servers, so they don't use up the build quota.
# Submitted to closed testing: the Play "alpha" track and TestFlight (see app/eas.json).
# The API URL and Maps key come from the "production" environment on EAS, not PROD_API_URL.
android-release::
	nix develop --command bash -c 'cd app && npx eas build -p android --profile production --local --output build/catch-me.aab'
	nix develop --command bash -c 'cd app && npx eas submit -p android --profile production --path build/catch-me.aab'

ios-release::
	nix develop --command bash -c 'cd app && npx eas build -p ios --profile production --local --output build/catch-me.ipa'
	nix develop --command bash -c 'cd app && npx eas submit -p ios --profile production --path build/catch-me.ipa'

# Maestro flows on a visible iOS simulator. Reruns without app changes: make e2e E2E_BUILD_APP=0.
e2e::
	nix develop --command bash scripts/e2e-ios.sh

# The same flows on an Android emulator: make e2e-android (E2E_BUILD_APP=0 likewise).
e2e-android::
	nix develop --command bash scripts/e2e-android.sh

clean::
	nix develop --command npm --prefix app run clean

setup::
	cp .env.example .env

# Advisory dead-code report; not wired into anything else.
deadcode::
	cd backend && go run honnef.co/go/tools/cmd/staticcheck@2026.1 -checks U1000 ./...
	cd backend && go run honnef.co/go/tools/cmd/staticcheck@2026.1 -checks U1000 -tests=false ./...
	cd backend && go run golang.org/x/tools/cmd/deadcode@v0.38.0 ./cmd/server ./cmd/openapi
	cd backend && go mod tidy -diff
