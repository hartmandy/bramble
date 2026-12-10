import React, { useState } from "react";
import { Link, redirect, useFetcher } from "react-router";
import type { Route } from "./+types/accept-invitation";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { auth } from "../config/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import {
  createSessionCookie,
  createSessionCookieHeader,
} from "../utils/session.server";
import { getInvitationByCode, useInvitation, createUser } from "~/services/database.server";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Accept Invitation - Bramble" },
    { name: "description", content: "Join a center with your invitation code" },
  ];
}

type Step = "enter_code" | "confirm_invitation" | "create_account";

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "validate_code") {
    const code = formData.get("code") as string;

    if (!code?.trim()) {
      return { error: "Please enter an invitation code" };
    }

    try {
      const invitation = await getInvitationByCode(code.trim());

      if (!invitation) {
        return { error: "The invitation code you entered is not valid" };
      }

      if (invitation.used) {
        return { error: "This invitation code has already been used" };
      }

      if (new Date() > invitation.expiresAt) {
        return { error: "This invitation code has expired" };
      }

      return {
        success: true,
        invitation: {
          ...invitation,
          expiresAt: invitation.expiresAt instanceof Date
            ? invitation.expiresAt.toISOString()
            : invitation.expiresAt,
        },
      };
    } catch (error: any) {
      return { error: "Failed to validate invitation code" };
    }
  }

  if (intent === "create_account") {
    const idToken = formData.get("idToken") as string;
    const invitationId = formData.get("invitationId") as string;
    const centerId = formData.get("centerId") as string;
    const centerName = formData.get("centerName") as string;
    const role = formData.get("role") as "rehabber" | "volunteer";
    const name = formData.get("name") as string;
    const phoneNumber = formData.get("phoneNumber") as string;
    const email = formData.get("email") as string;

    try {
      const sessionCookie = await createSessionCookie(idToken);
      const { verifySessionCookie } = await import("../utils/session.server");
      const decodedClaims = await verifySessionCookie(sessionCookie);

      // Create user document with center association
      await createUser(decodedClaims.uid, {
        email,
        name,
        phoneNumber,
        title: [],
        role,
        subscriptionType: "center",
        subscriptionStatus: "active", // Covered by center subscription
        isPrimaryAccount: false,
        centerId,
        centerName,
        isAdmin: false,
        notificationSettings: {
          email: true,
          push: true,
          sms: false,
        },
      });

      // Mark invitation as used
      await useInvitation(invitationId, decodedClaims.uid);

      return redirect("/dashboard", {
        headers: { "Set-Cookie": createSessionCookieHeader(sessionCookie) },
      });
    } catch (error: any) {
      console.error("Error creating account:", error);
      return { error: error.message || "Failed to create account" };
    }
  }

  return { error: "Invalid intent" };
}

export default function AcceptInvitation() {
  const fetcher = useFetcher<typeof action>();
  const [step, setStep] = useState<Step>("enter_code");
  const [invitationCode, setInvitationCode] = useState("");
  const [invitation, setInvitation] = useState<any>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const isSubmitting = fetcher.state !== "idle";

  // Handle validation response
  React.useEffect(() => {
    if (fetcher.data?.success && fetcher.data.invitation) {
      setInvitation(fetcher.data.invitation);
      setStep("confirm_invitation");
      if (fetcher.data.invitation.email) {
        setEmail(fetcher.data.invitation.email);
      }
    }
  }, [fetcher.data]);

  const handleValidateCode = () => {
    fetcher.submit(
      { intent: "validate_code", code: invitationCode.trim() },
      { method: "post" }
    );
  };

  const handleProceedToSignup = () => {
    setStep("create_account");
  };

  const handleCreateAccount = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();

    // Validate form
    if (!name.trim() || !email.trim() || !password || !phoneNumber.trim()) {
      alert("Please fill in all required fields");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      alert("Password must be at least 6 characters");
      return;
    }

    try {
      if (!auth) {
        throw new Error("Authentication service is not available");
      }

      // Create the user account with Firebase
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      // Get the ID token
      const idToken = await userCredential.user.getIdToken();

      // Submit to create user document and mark invitation as used
      fetcher.submit(
        {
          intent: "create_account",
          idToken,
          invitationId: invitation.id,
          centerId: invitation.centerId,
          centerName: invitation.centerName,
          role: invitation.role,
          name: name.trim(),
          email: email.trim(),
          phoneNumber: phoneNumber.trim(),
        },
        { method: "post" }
      );
    } catch (err: any) {
      console.error("Error creating account:", err);
      let errorMessage = "Failed to create account. Please try again.";

      if (err.code === "auth/email-already-in-use") {
        errorMessage = "An account with this email already exists.";
      } else if (err.code === "auth/invalid-email") {
        errorMessage = "Please enter a valid email address.";
      } else if (err.code === "auth/weak-password") {
        errorMessage = "Password is too weak. Please choose a stronger password.";
      }

      alert(errorMessage);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(new Date(dateStr));
  };

  return (
    <div className="min-h-screen bg-linear-to-b from-bramble to-white flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-xl shadow-xl p-8">
        {/* Step 1: Enter Code */}
        {step === "enter_code" && (
          <>
            <div className="text-center mb-8">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto mb-4 text-bramble-foreground">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
              </svg>
              <h1 className="text-3xl font-bold text-gray-800">Join with Invitation</h1>
              <p className="text-gray-600 mt-2">Enter the invitation code shared with you to create your free account</p>
            </div>

            {fetcher.data?.error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                {fetcher.data.error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <Label htmlFor="code">Invitation Code</Label>
                <Input
                  id="code"
                  type="text"
                  placeholder="Enter 8-character code"
                  value={invitationCode}
                  onChange={(e) => setInvitationCode(e.target.value.toUpperCase())}
                  maxLength={8}
                  className="uppercase"
                  autoFocus
                />
              </div>

              <Button
                onClick={handleValidateCode}
                disabled={isSubmitting || !invitationCode.trim()}
                className="w-full"
              >
                {isSubmitting ? "Validating..." : "Validate Code"}
              </Button>

              <Link to="/signup" className="block text-center text-sm text-gray-600 hover:text-gray-800">
                ← Back to sign up
              </Link>
            </div>
          </>
        )}

        {/* Step 2: Confirm Invitation */}
        {step === "confirm_invitation" && invitation && (
          <>
            <div className="text-center mb-8">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto mb-4 text-green-600">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <h1 className="text-3xl font-bold text-gray-800">Invitation Valid!</h1>
              <p className="text-gray-600 mt-2">You've been invited to join as a team member</p>
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-6 space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Center:</span>
                <span className="text-sm font-semibold">{invitation.centerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Role:</span>
                <span className="text-sm font-semibold capitalize">{invitation.role}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Expires:</span>
                <span className="text-sm font-semibold">{formatDate(invitation.expiresAt)}</span>
              </div>
              {invitation.email && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Email:</span>
                  <span className="text-sm font-semibold">{invitation.email}</span>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <Button onClick={handleProceedToSignup} className="w-full">
                Create Account
              </Button>
              <Button
                variant="outline"
                onClick={() => setStep("enter_code")}
                className="w-full"
              >
                Use Different Code
              </Button>
            </div>
          </>
        )}

        {/* Step 3: Create Account */}
        {step === "create_account" && invitation && (
          <>
            <div className="text-center mb-8">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-16 h-16 mx-auto mb-4 text-bramble-foreground">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
              </svg>
              <h1 className="text-3xl font-bold text-gray-800">Create Your Account</h1>
              <p className="text-gray-600 mt-2">Set up your profile to join {invitation.centerName}</p>
            </div>

            {fetcher.data?.error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
                {fetcher.data.error}
              </div>
            )}

            <form onSubmit={handleCreateAccount} className="space-y-4">
              <input type="hidden" name="noCredentials" value="true" />

              <div>
                <Label htmlFor="name">Full Name *</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!!invitation.email}
                  required
                />
              </div>

              <div>
                <Label htmlFor="phoneNumber">Phone Number *</Label>
                <Input
                  id="phoneNumber"
                  type="tel"
                  placeholder="Enter your phone number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password (min 6 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div>
                <Label htmlFor="confirmPassword">Confirm Password *</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pr-12"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showConfirmPassword ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? "Creating account..." : "Create Account"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep("confirm_invitation")}
                  className="w-full"
                >
                  Back
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
