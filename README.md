# اسأل مهندس GIS | Ask GIS Engineer

Expo (React Native + TypeScript) Android app. Firebase Auth / Firestore / Storage / Cloud Functions. OpenAI is called ONLY from a Cloud Function (the key never ships in the app). Maps: OpenStreetMap (Leaflet in a WebView, no API key).
Flutter is not installed in the build environment, so the spec's React Native fallback was used.

## What is verified vs not
Verified here: TypeScript type-check (app + functions), unit tests for the GIS math (`npm test`), and a full Android JS bundle export.
NOT verified (needs your Firebase project/device): login, Firestore/Storage rules deployment, the AI function against OpenAI, GPS on a phone, APK build, RTL look on a real device. Nothing external is connected until you do the setup below.

## Structure
```
App.tsx                    providers + fonts
src/config/                env + Firebase init (reads .env; app still runs with bundled content if missing)
src/i18n/                  Arabic/English strings, RTL switching (restarts app on change)
src/theme/                 light/dark palette (navy, green, white, gray)
src/data/seed.ts           bundled offline content: 4 categories, 5 courses, 37 lessons, 6 projects
src/context/               Auth (guest, claims) and Data (content, bookmarks, progress, offline cache)
src/services/chat.ts       conversations, messages, image upload, call to Cloud Function
src/utils/geo.ts           area (feddan/qirat/sahm), Haversine, DMS, WGS84 UTM (+ geo.test.ts)
src/screens/               Home, Learn/Course/Lesson/Projects, Chats/Chat, Tools(Area, Distance, Coord, GPS, Map), Account/Settings/Subscription/Legal, Auth, Admin*
functions/src/index.ts     askGisEngineer: auth, ownership check, daily rate limit, image fetch, OpenAI call
functions/scripts/setAdmin.js   grant admin custom claim
firebase/                  firestore.rules, firestore.indexes.json, storage.rules
docs/SCHEMA.md             database schema
```

## Setup
1. `npm install`
2. Firebase console: create project, enable Authentication (Email/Password + Anonymous), Firestore, Storage, and upgrade to Blaze (needed for Cloud Functions calling OpenAI).
3. Project settings > Your apps > add a Web app, copy the config into `.env` (copy `.env.example`).
4. `npm i -g firebase-tools && firebase login && firebase use <project-id>`
5. Deploy rules and indexes: `firebase deploy --only firestore,storage`
6. AI key: `firebase functions:secrets:set OPENAI_API_KEY` (paste key), then `cd functions && npm install && cd .. && firebase deploy --only functions`. Optional model override: set `OPENAI_MODEL` in functions env (default `gpt-4o-mini`, must support images). Set the same region in `EXPO_PUBLIC_FUNCTIONS_REGION` if you change it.
7. Admin: sign up in the app, copy your UID from Firebase Auth, then with a service-account JSON from Project settings:
   `cd functions && npm i && GOOGLE_APPLICATION_CREDENTIALS=../service-account.json node scripts/setAdmin.js <UID>` and sign out/in. The "Admin dashboard" row then appears in Account. Press "Import bundled content into Firestore" once to copy the seed content so you can edit it.
8. Run: `npx expo start` (needs a dev build because of native modules: `npx expo run:android`).

## Build an APK / AAB
Local: install Android Studio + JDK 17, then `npx expo prebuild --platform android && cd android && ./gradlew assembleRelease` (APK at `android/app/build/outputs/apk/release`). Sign with your own keystore for Play. Easier: `npm i -g eas-cli && eas login && eas build --platform android --profile preview` (APK) or `production` (AAB for Google Play).

## AI behavior and limits
System prompt is in `functions/src/index.ts` (ArcGIS Pro vs QGIS separation, asks for version/CRS/data type, no invented tools, datum transformation warning, screenshot analysis). Daily limits per user: guest 5, free 10, premium 200 (`LIMITS`), 3 s min gap, count refunded on failure. Screenshots are re-encoded to JPEG on device (strips EXIF/GPS), stored under `users/{uid}/uploads`, readable only by the owner; the last 2 images of a chat are sent to OpenAI.

## Security notes
Firestore/Storage rules enforce ownership; only the function can write assistant messages and rate-limit counters; admin = custom claim only; users cannot set their own plan. Reports store a copy of the question/answer so admins do not need to read private chats.

## Known limits (honest)
- Payments are NOT implemented. Plan switching is admin-only (Users screen). Add Google Play Billing/RevenueCat and a server check before charging.
- UTM converter supports WGS84 only by design; other datums are refused instead of guessed.
- Notification toggle is a local preference; push (FCM) is not wired.
- Admin "manage users" sets plan only; disabling users needs the Admin SDK/console.
- Lesson text is short original content; review it and add images/videos from the admin screen. No official docs are copied.
- Privacy policy/terms in the app are templates: have them reviewed before publishing.
- Lesson images: admin upload to Storage `content/`.

## APK without a local Android setup
- GitHub: push this folder to a GitHub repo, then Actions > "Build Android APK" > Run workflow. Download the APK from the run's artifacts. (Release APK is signed with the debug key by default; use your own keystore for Play.) Put your .env contents in a repo secret named APP_ENV first.
- Expo EAS: `npm i -g eas-cli && eas login && eas build -p android --profile preview` gives a download link for an APK.
