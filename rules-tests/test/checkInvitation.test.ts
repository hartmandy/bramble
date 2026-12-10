import { describe, expect, it } from "vitest";
import { checkInvitation, normalizeCode } from "../../mobile/functions/src/invitations/checkInvitation";

const now = new Date("2026-06-01T12:00:00Z");
const tomorrow = new Date("2026-06-02T12:00:00Z");
const yesterday = new Date("2026-05-31T12:00:00Z");

describe("checkInvitation", () => {
  it("accepts an unused, unexpired invitation", () => {
    expect(checkInvitation({ used: false, expiresAt: tomorrow }, now)).toBeNull();
  });

  it("rejects missing, used, and expired invitations", () => {
    expect(checkInvitation(undefined, now)).toBe("not-found");
    expect(checkInvitation({ used: true, expiresAt: tomorrow }, now)).toBe("used");
    expect(checkInvitation({ used: false, expiresAt: yesterday }, now)).toBe("expired");
  });

  it("reads Firestore timestamps", () => {
    expect(checkInvitation({ used: false, expiresAt: { toDate: () => yesterday } }, now)).toBe("expired");
  });

  it("requires the invited email when one was set, ignoring case and spaces", () => {
    const invite = { used: false, expiresAt: tomorrow, email: "Sam@Example.org" };
    expect(checkInvitation(invite, now, " sam@example.org ")).toBeNull();
    expect(checkInvitation(invite, now, "someone@else.org")).toBe("wrong-email");
    expect(checkInvitation(invite, now, null)).toBe("wrong-email");
    // Previews happen before sign-in, so no email is checked.
    expect(checkInvitation(invite, now)).toBeNull();
  });

  it("checks foster board invitations' invitedEmail too", () => {
    const invite = { used: false, expiresAt: tomorrow, invitedEmail: "foster@example.org" };
    expect(checkInvitation(invite, now, "other@example.org")).toBe("wrong-email");
  });
});

describe("normalizeCode", () => {
  it("uppercases and trims what people type", () => {
    expect(normalizeCode("  ab12cd34 ")).toBe("AB12CD34");
  });

  it("rejects empty, too short, too long, or non-string codes", () => {
    expect(normalizeCode("")).toBeNull();
    expect(normalizeCode("abc")).toBeNull();
    expect(normalizeCode("x".repeat(33))).toBeNull();
    expect(normalizeCode(12345678)).toBeNull();
  });
});
