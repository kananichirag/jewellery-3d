# Android app (Phase 2, not built yet)

Planned per MASTER_PLAN §11: React Native (Expo) + TypeScript. The 3D view runs in a WebView using the **same viewer** (`apps/viewer`).

Already in place for it on the API side:
- `X-Client: mobile` on `/auth/*` returns a session token; send it as `Authorization: Bearer <token>`. Store it with `expo-secure-store`.
- `DELETE /me` for in-app account deletion; `/delete-account` web page for the Play Store link.
- Chunked uploads (`/uploads`) work from the phone's file picker.

Before starting: check the Play Console account type (personal accounts need a 12-tester, 14-day closed test).
