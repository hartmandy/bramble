import React from "react";
import { Link, redirect, useFetcher } from "react-router";
import type { Route } from "./+types/signup";
import { auth } from "../config/firebase";
import { createUserWithEmailAndPassword } from "firebase/auth";
import {
  createSessionCookie,
  createSessionCookieHeader,
  verifySessionCookie,
} from "../utils/session.server";
import { createUser } from "../services/database.server";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Sign Up - Bramble" },
    { name: "description", content: "Create your Bramble account" },
  ];
}

// Create session cookie from Firebase ID token after signup
export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();

  // Handle client-side errors passed through
  const clientError = formData.get("error") as string;
  if (clientError) {
    return { error: clientError };
  }

  const idToken = formData.get("idToken") as string;
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;

  if (!idToken) {
    return { error: "No ID token provided" };
  }

  try {
    const sessionCookie = await createSessionCookie(idToken);
    const decodedClaims = await verifySessionCookie(sessionCookie);

    if (!decodedClaims) {
      return { error: "Failed to verify user session" };
    }

    // Create user document in Firestore (subscription fields are written by Cloud Functions only)
    await createUser(decodedClaims.uid, {
      email,
      name,
      phoneNumber: "",
      title: [],
      subscriptionType: "individual", // Default, will be updated based on plan selection
      subscriptionStatus: "inactive",
      isAdmin: false,
      notificationSettings: {
        chatMentions: true,
        fosterPosts: true,
        fosterMentions: true,
        careLogs: true,
        schedule: true,
      },
    });

    return redirect("/subscribe", {
      headers: {
        "Set-Cookie": createSessionCookieHeader(sessionCookie),
      },
    });
  } catch (error) {
    console.error("Failed to create session:", error);
    return { error: "Failed to create session" };
  }
}

export default function SignUp() {
  const fetcher = useFetcher<typeof action>();
  const isSubmitting = fetcher.state !== "idle";
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    // Prevent default form submission
    e.preventDefault();
    e.stopPropagation();

    const formData = new FormData(e.currentTarget);
    const name = formData.get("name") as string;
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    // Client-side validation
    if (password !== confirmPassword) {
      fetcher.submit(
        { error: "Passwords do not match" },
        { method: "POST" }
      );
      return;
    }

    if (password.length < 6) {
      fetcher.submit(
        { error: "Password must be at least 6 characters" },
        { method: "POST" }
      );
      return;
    }

    try {
      if (!auth) {
        throw new Error("Authentication service is not available");
      }

      // Create Firebase user
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      // Get the ID token and submit via fetcher to create session
      // User document is created server-side; checkout happens on /subscribe via RevenueCat
      const idToken = await userCredential.user.getIdToken();
      fetcher.submit({
        idToken,
        name,
        email
      }, { method: "POST" });
    } catch (err: any) {
      console.error("Signup: Error during account creation", err);
      // Submit with error to display via fetcher.data
      fetcher.submit(
        { error: err.message || "Failed to create account" },
        { method: "POST" }
      );
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12" style={{ backgroundColor: "#BCB6AD" }}>
      <div className="max-w-md w-full bg-white rounded-xl shadow-xl p-8">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <img src="/bramble.png" alt="Bramble" className="h-12 w-12" />
          </Link>
          <h1 className="text-3xl font-bold text-gray-800">Get Started</h1>
          <p className="text-gray-600 mt-2">Create your account</p>
        </div>

        {fetcher.data?.error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4">
            {fetcher.data.error}
          </div>
        )}

        <fetcher.Form onSubmit={handleSubmit} method="post" className="space-y-4">
          {/* Hidden field to prevent credentials in URL if form somehow submits */}
          <input type="hidden" name="noCredentials" value="true" />

          <div>
            <label
              htmlFor="name"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Full Name
            </label>
            <input
              id="name"
              name="name"
              type="text"
              required
              autoComplete="name"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bramble focus:border-transparent"
              placeholder="John Doe"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bramble focus:border-transparent"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bramble focus:border-transparent"
                placeholder="••••••••"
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
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-bramble focus:border-transparent"
                placeholder="••••••••"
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

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-bramble text-white py-3 rounded-lg font-semibold hover:bg-bramble-dark transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Creating account..." : "Create Account"}
          </button>
        </fetcher.Form>

        <div className="mt-6 space-y-4">
          <p className="text-center text-gray-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-bramble-foreground font-semibold hover:underline"
            >
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
