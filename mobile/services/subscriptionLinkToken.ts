/**
 * Apple's `appAccountToken` requires a UUID. Firebase UIDs are not UUIDs,
 * so we mint a UUID v4 and pass it to Apple at purchase time. The same
 * token is stored on the user doc as `subscriptionLinkToken` so Apple's V2
 * webhooks can resolve the Firebase uid by reverse lookup.
 *
 * Two callers, two different timing situations:
 *
 *  - **During signup** the user doesn't have a Firestore doc yet (purchase
 *    happens BEFORE we create the auth user). The caller generates a token
 *    locally via `generateSubscriptionLinkToken()`, passes it to Apple, and
 *    later persists it on the user doc when that doc is created.
 *
 *  - **After signup**, when an existing user adds or re-validates a
 *    subscription, `ensureSubscriptionLinkToken()` reads from / writes to
 *    the existing user doc.
 */

import { v4 as uuidv4 } from "uuid";
import { db, doc, getDoc, updateDoc } from "../firebase.config";

export function generateSubscriptionLinkToken(): string {
  return uuidv4();
}

export async function ensureSubscriptionLinkToken(
  userId: string,
): Promise<string> {
  const ref = doc(db, "users", userId);
  const snap = await getDoc(ref);
  const existing = snap.exists() ? snap.data()?.subscriptionLinkToken : null;
  if (existing && typeof existing === "string") return existing;

  const token = generateSubscriptionLinkToken();
  await updateDoc(ref, { subscriptionLinkToken: token });
  return token;
}
