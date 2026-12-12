# VEDU AI

VEDU AI is a Node.js + Hono application with a browser-based chat UI, Firebase Authentication, Firestore sync, Gemini API integration, and a Capacitor Android wrapper.

## Requirements

- Node.js 22+
- A Firebase project with Authentication and Cloud Firestore enabled
- A Gemini API key
- A Render (or compatible Node hosting) service for the backend

## Local setup

1. Clone this repository.
2. Install dependencies: `npm install`.
3. Create a local `.env` file (never commit it) and configure:
   - `GEMINI_API_KEY` — Gemini API key (primary provider)
   - `OPENROUTER_API_KEY` — optional backup-provider key; enables automatic fallback when Gemini is rate-limited or unavailable
   - `OPENROUTER_MODEL` — optional OpenRouter model override; defaults to `openrouter/auto`
   - `FIREBASE_WEB_API_KEY` — Firebase Web API key used by the backend token lookup
   - `PORT` — optional; hosting providers normally set this
4. Start the server using the repository's Node entry point: `node index.js`.
5. Run checks: `npm test`.

The Firebase web configuration in the client is an application identifier/configuration, not a substitute for authentication. Restrict the Firebase API key to the required APIs and appropriate application restrictions in Google Cloud. Never put Gemini API keys, service-account JSON, signing keys, or passwords in client files or Git.

## Firebase setup

- Enable the sign-in providers used by the app (Google and Email/Password).
- Create the Cloud Firestore database.
- Publish the repository's `firestore.rules` rules using Firebase Console or Firebase CLI.
- Add the deployed web domain to Firebase Authentication's authorized domains.
- For Android Google sign-in, register the Android app ID `com.vedu.ai` and configure the SHA fingerprints for the signing certificate(s) used by the actual build. The debug certificate fingerprint is not the Play App Signing fingerprint.

The current Firestore rules restrict chat and profile documents to the authenticated user whose UID matches the path. Review any new collection path before adding client writes.

## Android build

The `.github/workflows/android-build.yml` workflow generates a Capacitor Android project and uploads build artifacts when run. Open GitHub Actions, choose **VEDU AI Android Build**, then **Run workflow**.

Current workflow output:
- Debug APK for local/device testing.
- Release AAB build output for further release preparation.

**Important:** The workflow's release AAB is not a Play Store-ready signed release. Production release signing, Play App Signing setup, final OAuth SHA-1/SHA-256 fingerprints, privacy policy, Data safety declaration, store listing, and real-device testing are still required. Do not publish a debug-signed or unsigned artifact.

Capacitor currently uses the hosted Render URL as its server URL. This means the Android shell loads the hosted web app; a working hosted site does not by itself prove offline functionality.

## Deployment notes

Configure secrets in the hosting provider's environment settings, not in GitHub source files. The backend needs `GEMINI_API_KEY`; configure `FIREBASE_WEB_API_KEY` as well. For automatic backup when Gemini quota is exhausted, add `OPENROUTER_API_KEY` in the hosting provider's environment settings. `OPENROUTER_MODEL` is optional and defaults to `openrouter/auto`. OpenRouter usage may be billable; review its model/provider pricing and add credits or limits before enabling it. Never paste secret values into issues, logs, screenshots, or chat.

## Verification limits

Passing the GitHub syntax tests proves only the checks defined by the workflow. It does not prove Firebase Console settings, Firestore production rules, Render environment variables, Google sign-in on a physical Android device, production signing, or Play Store approval.

## Hybrid AI routing

VEDU uses `ai-router.js` to classify the latest user request and select a response strategy:

- General conversation uses the fast chat model.
- Complex reasoning, study, and demanding coding tasks can use the reasoning model.
- Current-information requests or an explicit web-search request enable Gemini Google Search grounding and append available source links.
- Both `/api/chat` and `/api/stream` share the same router. If Gemini models fail or hit quota limits, the backend can automatically fall back to OpenRouter when `OPENROUTER_API_KEY` is configured. The fallback preserves the VEDU system instructions and text/image conversation content; Google Search grounding remains Gemini-only.

The router is a lightweight rule-based first stage, not an autonomous multi-agent system. Its model identifiers and Google Search availability must remain enabled for the deployed Gemini API project. Unit tests cover routing decisions; live provider behavior still requires deployment and end-to-end testing.
