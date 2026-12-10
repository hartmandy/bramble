/**
 * Client side of the invitation Cloud Functions (functions/src/invitations).
 *
 * Joining a center or foster board is done on the server: the Firestore rules
 * don't let the app write a user's role, center, or foster board access.
 */
import { functionsInstance, httpsCallable } from "../firebase.config";

export type InvitationKind = "center" | "foster";

export interface InvitationPreview {
  /** The code as entered, used later to redeem it. */
  code: string;
  centerName: string | null;
  role: "rehabber" | "volunteer" | null;
  email: string | null;
  expiresAt: Date | null;
}

export class InvitationError extends Error {}

const call = async <T>(name: string, data: Record<string, unknown>): Promise<T> => {
  try {
    const result = await httpsCallable(functionsInstance, name)(data);
    return result.data as T;
  } catch (error: any) {
    // The functions return user-facing messages for expected failures
    // (unknown, used, or expired code; wrong email).
    throw new InvitationError(error?.message || "Something went wrong. Please try again.");
  }
};

export const previewInvitation = async (
  code: string,
  kind: InvitationKind = "center",
): Promise<InvitationPreview> => {
  const normalized = code.trim().toUpperCase();
  const data = await call<Omit<InvitationPreview, "code" | "expiresAt"> & { expiresAt: string | null }>(
    "previewInvitation",
    { code: normalized, kind },
  );
  return {
    ...data,
    code: normalized,
    expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
  };
};

export const redeemCenterInvitation = (code: string) =>
  call<{ centerId: string; centerName: string | null; role: string }>(
    "redeemCenterInvitation",
    { code: code.trim().toUpperCase() },
  );

export const redeemFosterBoardInvitation = (code: string) =>
  call<{ centerId: string }>("redeemFosterBoardInvitation", {
    code: code.trim().toUpperCase(),
  });
