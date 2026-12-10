/**
 * Pure validation for invitation codes, shared by the callable functions.
 * Kept free of Firebase imports so it can be unit tested directly.
 */

export type InvitationProblem = "not-found" | "used" | "expired" | "wrong-email";

export interface InvitationLike {
  used?: boolean;
  expiresAt?: Date | { toDate(): Date } | null;
  /** Center invitations: the address the admin invited, if any. */
  email?: string | null;
  /** Foster board invitations: the address the admin invited, if any. */
  invitedEmail?: string | null;
}

export const INVITATION_MESSAGES: Record<InvitationProblem, string> = {
  "not-found": "That invitation code doesn't exist.",
  used: "This invitation code has already been used.",
  expired: "This invitation code has expired.",
  "wrong-email": "This invitation was sent to a different email address.",
};

const toDate = (value: InvitationLike["expiresAt"]): Date | null => {
  if (!value) return null;
  return value instanceof Date ? value : value.toDate();
};

/**
 * Returns the reason an invitation can't be redeemed, or null when it can.
 * `redeemerEmail` is only checked when given, so previews (before sign-in) skip it.
 */
export function checkInvitation(
  invitation: InvitationLike | undefined,
  now: Date,
  redeemerEmail?: string | null,
): InvitationProblem | null {
  if (!invitation) return "not-found";
  if (invitation.used) return "used";

  const expiresAt = toDate(invitation.expiresAt);
  if (expiresAt && expiresAt.getTime() < now.getTime()) return "expired";

  const invited = (invitation.email ?? invitation.invitedEmail ?? "").trim().toLowerCase();
  if (redeemerEmail !== undefined && invited) {
    if ((redeemerEmail ?? "").trim().toLowerCase() !== invited) return "wrong-email";
  }
  return null;
}

/** Invitation codes are typed by hand, so compare them case- and space-insensitively. */
export const normalizeCode = (code: unknown): string | null => {
  if (typeof code !== "string") return null;
  const trimmed = code.trim().toUpperCase();
  return trimmed.length >= 4 && trimmed.length <= 32 ? trimmed : null;
};
