/**
 * Apple credentials, exposed as Firebase Functions secrets.
 *
 * Set these via:
 *   firebase functions:secrets:set APPLE_ISSUER_ID
 *   firebase functions:secrets:set APPLE_KEY_ID
 *   firebase functions:secrets:set APPLE_PRIVATE_KEY
 *   firebase functions:secrets:set APPLE_BUNDLE_ID
 *
 * APPLE_PRIVATE_KEY is the full contents of the .p8 file from
 * App Store Connect → Users and Access → Integrations → In-App Purchase keys,
 * including the BEGIN/END PRIVATE KEY lines and newlines.
 *
 * Bundle ID is the iOS bundle identifier from app.json (e.g. com.bramble.app).
 */

import { defineSecret } from "firebase-functions/params";

export const APPLE_ISSUER_ID = defineSecret("APPLE_ISSUER_ID");
export const APPLE_KEY_ID = defineSecret("APPLE_KEY_ID");
export const APPLE_PRIVATE_KEY = defineSecret("APPLE_PRIVATE_KEY");
export const APPLE_BUNDLE_ID = defineSecret("APPLE_BUNDLE_ID");

export const APPLE_SECRETS = [
  APPLE_ISSUER_ID,
  APPLE_KEY_ID,
  APPLE_PRIVATE_KEY,
  APPLE_BUNDLE_ID,
];
