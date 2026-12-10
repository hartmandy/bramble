# Bramble

**Case management for wildlife rehabilitators, on iOS, Android, and the web.**

Bramble helps independent rehabbers and rehabilitation centers track the animals in their care: intake, treatment plans, daily care logs, schedules, fostering, and team communication. It was live on the App Store, Google Play, and the web from 2025 to 2026.

Designed and built by Mandy Hartman.

<!-- Screenshots: add images to docs/screenshots/ and uncomment.
| Animal list | Care log | Center admin |
| --- | --- | --- |
| ![](docs/screenshots/animals.png) | ![](docs/screenshots/care-log.png) | ![](docs/screenshots/admin.png) |
-->

## What it does

- **Animal records.** Intake, species, status, care plans, and archived outcomes for personal and center-owned animals.
- **Care logs.** Dated feeding, medication, and treatment entries per animal, exportable as a PDF.
- **Centers and teams.** Admins invite rehabbers and volunteers to a center by invitation link; each role sees a different app.
- **Scheduling.** Personal and center calendars with one-time and recurring events, plus local reminders on mobile.
- **Foster board.** Centers post animals that need a foster home; members comment and track each post's status.
- **Team chat** with @mentions that notify the people mentioned.
- **Shared documents** stored per center.
- **Subscriptions** through the App Store, Google Play, and Stripe on the web.

## Architecture

```
bramble/
├── mobile/      React Native + Expo (Expo Router), iOS and Android
│   └── functions/   Firebase Cloud Functions (TypeScript): purchase validation and webhooks
├── web/         React Router (Remix) app, server-rendered, Tailwind + Radix UI
├── rules-tests/ Security-rule tests run against the Firebase emulator
└── docs/
```

Both clients share one Firebase backend: Firebase Auth, Cloud Firestore, Cloud Storage, and Cloud Functions.

| Layer | Technology |
| --- | --- |
| Mobile | React Native, Expo, Expo Router, TypeScript, React Native Firebase, expo-notifications, expo-print |
| Web | React Router v7 (Remix), TypeScript, Tailwind CSS, Radix UI, Firebase Admin SDK on the server |
| Backend | Cloud Firestore, Firebase Auth, Cloud Storage, Cloud Functions |
| Payments | RevenueCat, App Store Server API (notifications V2), Google Play billing, Stripe Checkout and webhooks |

## Design notes

### Role-based access, enforced on the server

Bramble has four kinds of user: **individual** rehabbers working alone, and **admins**, **rehabbers**, and **volunteers** who belong to a center. Each role unlocks a different set of features (`mobile/services/permissions.ts`); volunteers, for example, can log care for center animals but cannot manage people or keep personal animals.

The UI hides what a role can't use, but the real enforcement is in the Firestore security rules (`mobile/firebase-rules/firestore.rules`). Every read and write is checked against the requesting user's role and center: a center admin can read the care logs of people in their own center and no other, and only members of a center can write that center's records.

### Joining a center happens on the server

A user's center, role, and foster board access decide everything they can see, so the app never writes them. Invitation codes are checked and redeemed by Cloud Functions (`mobile/functions/src/invitations`) inside a transaction, taking the center and role from the stored invitation, and the security rules reject any client attempt to set those fields. Only a center admin can change roles or remove people on their own team, and invitations are visible only to that center's admins.

### Care records you can trust

Care logs are the legal and medical record of an animal's treatment. Logs on center animals can be created and corrected by center members but **cannot be deleted** by anyone, so the history of what was done stays intact. An animal's full record, logs included, can be exported as a PDF.

### Subscriptions the client can't fake

Subscription status lives on the user's record, but clients are never allowed to write it: the security rules reject any create or update that touches the entitlement fields. Only Cloud Functions change them, after validating an Apple or Google receipt or receiving a signed Stripe webhook.

### Notifications

Mobile reminders are scheduled locally with `expo-notifications`, including recurring events expanded into individual reminders and cancelled when an event is removed. Chat @mentions are parsed, matched to center members, and written as notification records.

## Testing

The security rules have their own test suite in `rules-tests/`, run against the Firebase emulator on every change through GitHub Actions. It checks that center data stays inside its center, that care logs can't be deleted, that only center admins can delete animals or send invitations, that independent rehabbers' animals stay private, that nobody can grant themselves a role or center membership, and that clients can never grant themselves a subscription.

```bash
cd rules-tests
npm install
npm run test:emulator   # requires Java for the Firestore emulator
```

## Running locally

Each app reads its Firebase configuration from your own Firebase project; no credentials are committed.

**Web**

```bash
cd web
cp .env.example .env    # fill in your Firebase and Stripe values
npm install
npm run dev
```

**Mobile**

```bash
cd mobile
npm install
# add your own google-services.json (Android) and GoogleService-Info.plist (iOS)
npx expo run:ios        # or: npx expo run:android
```

**Security rules and functions**

```bash
cd mobile
firebase deploy --only firestore:rules
cd functions && npm install && npm run build
```

## Status

Bramble was built to go deep on cross-platform mobile development and was retired from the app stores in 2026. The code is published as a portfolio project.

## License

Copyright © 2025–2026 Mandy Hartman. All rights reserved. The code is public for viewing; please don't reuse it without permission.
