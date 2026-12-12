# VEDU AI — Repository Audit Report

**Review date:** 2026-12-12 (follow-up review)  
**Repository:** `swyamsoni5-droid/vedu-ai-new`  
**Scope:** Static code/configuration review of the current default-branch files `index.html`, `index.js`, `vedu-ext.js`, `package.json`, `firebase.json`, and `firestore.rules`.  
**Not performed:** Live browser/device tests, authenticated API tests, Render deployment/log inspection, Firebase console configuration review, dependency vulnerability scan, or a full Android build. A feature present in code is not proof that its full user flow works.

## Executive summary

The repository already contains substantial chat, settings, authentication, Firestore, voice, document, and AI functionality. The immediate priority is reliability and production hardening—not a visual redesign.

**Overall status: PARTIALLY AUDITED — NOT YET RELEASE-READY.**

## Findings (prioritised)

### High — H1. Streaming path has no model fallback
- **Evidence:** `index.js`, `/api/chat` tries a preferred model and a fallback; `/api/stream` selects one model and errors the stream if generation fails.
- **Impact:** The main streaming chat can fail even when the alternate model could answer. This is especially relevant because the UI primarily uses `/api/stream`.
- **Recommendation:** Add a controlled fallback in the stream path, preserving the current response format and avoiding duplicate partial output. Verify model IDs against the provider's currently supported model list before changing them.
- **Status:** Partially resolved: standard streaming now retries the alternate configured chat model if the primary stream fails before output. It deliberately does not switch after partial output, to avoid duplicated/corrupted replies. Provider model availability and live behavior still require deployment testing.

### High — H2. Dependency and test automation are not configured
- **Evidence:** `package.json` has `"test": "echo \"Error: no test specified\" && exit 1"`; no conventional CI workflow was found at the checked paths `.github/workflows/deploy.yml` or `.github/workflows/ci.yml`.
- **Impact:** There is no reliable automated check to catch syntax, regression, or build failures before deployment.
- **Recommendation:** Add a real syntax/smoke test for server and client scripts, a clean install check, and a GitHub Actions workflow. Run `npm audit` and review actionable dependency advisories before release.
- **Status:** Partially resolved: added Node syntax tests for the backend and frontend extension plus a GitHub Actions workflow. Full endpoint/integration tests and dependency vulnerability review remain open.

### High — H3. Firebase Web API key has a source-code fallback
- **Evidence:** `index.js` defines `FIREBASE_WEB_API_KEY` using an environment variable with a literal fallback.
- **Impact:** Firebase web API keys are commonly client-visible identifiers, not authentication secrets; however, embedding a fallback makes environment separation and key restriction harder to manage.
- **Recommendation:** Configure the key through deployment environment variables, remove the fallback, and restrict the key in Google Cloud to the required Firebase APIs and appropriate application domains where supported. Keep Firebase Auth ID-token verification and Firestore rules as separate access controls.
- **Status:** Open. The server still has a source fallback. It was intentionally not removed during this pass because doing so without first confirming the Render environment variable would risk breaking the working live app. Configure `FIREBASE_WEB_API_KEY` in Render, verify the deployed app, then remove the fallback in a separate change. The Firebase web key is not a Gemini/service-account secret; apply API and application restrictions.

### Medium — M1. Rate limiting is process-local
- **Evidence:** `index.js` uses an in-memory `Map` for per-user request windows.
- **Impact:** Counters reset on restart and are not shared across multiple server instances. This is not a durable production-wide limit.
- **Recommendation:** Use a shared rate-limit store if multiple instances or stronger abuse protection are required; add endpoint-specific limits for expensive image and live-token operations.
- **Status:** Improvement recommended.

### Medium — M2. Health endpoint checks only process availability
- **Evidence:** `/api/health` returns `{ app: 'VEDU AI', status: 'online' }` without checking Gemini/Firebase connectivity.
- **Impact:** A green health response does not prove AI generation or authentication services are usable.
- **Recommendation:** Keep a lightweight liveness endpoint and add a separate protected/readiness diagnostic that reports dependency status without exposing secrets.
- **Status:** Improvement recommended.

### Medium — M3. Android build/release checks remain unverified
- **Evidence:** `package.json` includes Capacitor Android scripts/dependencies, but this audit did not verify native Android project files, signing, permissions, release build, or Play Console readiness.
- **Impact:** A working mobile web UI is not proof of a production-ready Android app.
- **Recommendation:** Verify the Android project, application ID, signing setup, network/security configuration, permissions, offline/error states, and release build on a physical device.
- **Status:** Partially verified. The repository has an Android GitHub Actions workflow that generates a Capacitor project and builds a debug APK plus a release AAB artifact. The AAB is not production-signed and is not Play Store ready. Physical-device testing, production signing, Play App Signing fingerprints, and Play Console checks remain open.

### Low — L1. Project metadata and documentation are sparse
- **Evidence:** `package.json` has an empty description and generic metadata; a root `README.md` was not found.
- **Impact:** Setup, environment variables, architecture, deployment, and recovery steps are not documented in the repository.
- **Recommendation:** Add a README with safe setup instructions, required environment-variable NAMES (never values), deploy process, test commands, and known limitations.
- **Status:** Partially resolved: added `README.md` with setup, Firebase, Android, deployment, and release caveats, plus `.gitignore` for local secrets and generated build output.

## Existing implementation confirmed in code

- Hono/Node backend and Gemini integration.
- Auth middleware verifies Firebase ID tokens for `/api/*` except `/api/health`.
- Request body size check and per-user process-local rate limiting.
- Chat and streaming endpoints; chat endpoint has a model fallback.
- Live voice token and image-generation endpoints.
- Image/document payload handling in Gemini conversation history.
- Web search grounding metadata/source extraction.
- Firestore rules scope user chat/profile access to the authenticated matching UID.
- Frontend contains chat UI, Markdown rendering, composer auto-resize, auto-scroll, settings/preferences and memory-related UI.

These are **code-presence findings**, not claims that each feature has passed end-to-end tests.

## Verification plan (next)

1. Syntax checks and CI workflow are now present; extend automated smoke tests without changing UI behaviour.
2. Test sign-in, chat, streaming, fallback, history sync, file upload, voice, and image flows on the deployed app.
3. Verify Firestore rules against the actual collection paths used by the client.
4. Inspect Render environment variable names and deployment logs; never print secret values.
5. Build and install the Android app on a real device; verify permissions and release configuration.
6. Re-run the audit and mark each finding Resolved / Partially resolved / Open with evidence. The Android workflow now also triggers when the UI, Firebase rules/config, README, or ignore rules change.

## Change safety

No application source files were modified during this audit. This report is the only intended repository addition.
