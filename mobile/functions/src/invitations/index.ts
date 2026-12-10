/**
 * Invitation callables.
 *
 * Joining a center (or a center's foster board) changes what a user can read and
 * write, so it happens here with the Admin SDK instead of from the client. The
 * Firestore rules refuse any client write to `role`, `centerId`, or
 * `associatedCenterIds`; these functions are the only way in.
 *
 *   previewInvitation          { code, kind }  -> what the code grants (no sign-in needed)
 *   redeemCenterInvitation     { code }        -> joins the caller to the center
 *   redeemFosterBoardInvitation { code }       -> gives the caller foster board access
 */

import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import { HttpsError, onCall } from "firebase-functions/v2/https";
import {
  checkInvitation,
  INVITATION_MESSAGES,
  normalizeCode,
  type InvitationLike,
  type InvitationProblem,
} from "./checkInvitation";

const REGION = "us-central1";

type Kind = "center" | "foster";

const COLLECTION: Record<Kind, string> = {
  center: "invitations",
  foster: "fosterBoardInvitations",
};

interface StoredInvitation extends InvitationLike {
  centerId: string;
  centerName?: string;
  role?: "rehabber" | "volunteer";
  expiresAt?: Timestamp | null;
}

const fail = (problem: InvitationProblem): never => {
  const code = problem === "not-found" ? "not-found" : "failed-precondition";
  throw new HttpsError(code, INVITATION_MESSAGES[problem], { reason: problem });
};

const requireCode = (data: unknown): string => {
  const code = normalizeCode((data as { code?: unknown } | null)?.code);
  if (!code) throw new HttpsError("invalid-argument", "An invitation code is required.");
  return code;
};

const findByCode = async (kind: Kind, code: string) => {
  const snap = await getFirestore()
    .collection(COLLECTION[kind])
    .where("code", "==", code)
    .limit(1)
    .get();
  return snap.empty ? null : snap.docs[0];
};

/**
 * Shows what a code grants before the user has an account, so the sign-up screen
 * can say "You're joining Blue Ridge Wildlife as a volunteer." Returns only what
 * that screen needs, never other invitations.
 */
export const previewInvitation = onCall({ region: REGION }, async (request) => {
  const code = requireCode(request.data);
  const kind: Kind = request.data?.kind === "foster" ? "foster" : "center";

  const doc = await findByCode(kind, code);
  const invitation = doc?.data() as StoredInvitation | undefined;
  const problem = checkInvitation(invitation, new Date());
  if (problem) fail(problem);

  return {
    centerName: invitation!.centerName ?? null,
    role: invitation!.role ?? null,
    email: invitation!.email ?? invitation!.invitedEmail ?? null,
    expiresAt: invitation!.expiresAt?.toDate().toISOString() ?? null,
  };
});

/** Adds the signed-in user to the invitation's center with the invited role. */
export const redeemCenterInvitation = onCall({ region: REGION }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign-in required.");
  const code = requireCode(request.data);
  const email = request.auth?.token.email ?? null;

  const found = await findByCode("center", code);
  if (!found) return fail("not-found");

  const db = getFirestore();
  const userRef = db.collection("users").doc(uid);

  const result = await db.runTransaction(async (tx) => {
    // Re-read inside the transaction so two people can't redeem one code at once.
    const [inviteSnap, userSnap] = await Promise.all([tx.get(found.ref), tx.get(userRef)]);
    const invitation = inviteSnap.data() as StoredInvitation | undefined;

    const problem = checkInvitation(invitation, new Date(), email);
    if (problem) fail(problem);
    if (!userSnap.exists) {
      throw new HttpsError("failed-precondition", "Finish creating your profile first.");
    }
    const current = userSnap.data() ?? {};
    if (current.centerId && current.centerId !== invitation!.centerId) {
      throw new HttpsError("failed-precondition", "Leave your current center before joining another.");
    }

    tx.update(userRef, {
      centerId: invitation!.centerId,
      centerName: invitation!.centerName ?? null,
      role: invitation!.role ?? "volunteer",
      subscriptionType: "center",
      isPrimaryAccount: false,
      isAdmin: false,
    });
    tx.update(found.ref, { used: true, usedBy: uid, usedAt: FieldValue.serverTimestamp() });

    return {
      centerId: invitation!.centerId,
      centerName: invitation!.centerName ?? null,
      role: invitation!.role ?? "volunteer",
    };
  });

  logger.info("Center invitation redeemed", { uid, centerId: result.centerId });
  return result;
});

/** Gives an independent rehabber read access to a center's foster board. */
export const redeemFosterBoardInvitation = onCall({ region: REGION }, async (request) => {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign-in required.");
  const code = requireCode(request.data);
  const email = request.auth?.token.email ?? null;

  const found = await findByCode("foster", code);
  if (!found) return fail("not-found");

  const db = getFirestore();
  const userRef = db.collection("users").doc(uid);

  const centerId = await db.runTransaction(async (tx) => {
    const [inviteSnap, userSnap] = await Promise.all([tx.get(found.ref), tx.get(userRef)]);
    const invitation = inviteSnap.data() as StoredInvitation | undefined;

    const problem = checkInvitation(invitation, new Date(), email);
    if (problem) fail(problem);
    if (!userSnap.exists) {
      throw new HttpsError("failed-precondition", "Finish creating your profile first.");
    }

    tx.update(userRef, { associatedCenterIds: FieldValue.arrayUnion(invitation!.centerId) });
    tx.update(found.ref, { used: true, usedBy: uid, usedAt: FieldValue.serverTimestamp() });
    return invitation!.centerId;
  });

  logger.info("Foster board invitation redeemed", { uid, centerId });
  return { centerId };
});
