import { useEffect, useRef, useState } from "react";
import { Link, redirect, useLoaderData } from "react-router";
import type { Route } from "./+types/subscribe";
import { getUserFromSession } from "~/utils/session.server";
import { getUser } from "~/services/database.server";
import { isEntitledFromFirestore } from "~/utils/entitlement";
import { useRevenueCat } from "~/contexts/RevenueCatContext";
import { LEGAL_URL } from "~/constants/revenueCat";
import { LoadingState } from "~/components/ui/loading-state";
import { isPostCheckoutPending } from "~/utils/postCheckout.client";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Subscribe - Bramble" },
    { name: "description", content: "Subscribe to Bramble" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (user && isEntitledFromFirestore(user)) {
    throw redirect("/dashboard");
  }

  return { userId: sessionUser.uid, email: sessionUser.email ?? "" };
}

export default function Subscribe() {
  const { userId, email } = useLoaderData<typeof loader>();
  const checkoutRef = useRef<HTMLDivElement>(null);
  const {
    isEntitled,
    configError,
    startCheckout,
    waitForEntitlement,
    confirmEntitlement,
    refreshCustomerInfo,
  } = useRevenueCat();
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [activating, setActivating] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);
  const entitlementCheckStarted = useRef(false);

  useEffect(() => {
    if (entitlementCheckStarted.current) {
      return;
    }
    entitlementCheckStarted.current = true;

    let cancelled = false;

    confirmEntitlement(userId)
      .then(async (entitled) => {
        if (cancelled) {
          return;
        }

        if (!entitled && isPostCheckoutPending()) {
          entitled = await waitForEntitlement(userId, {
            maxAttempts: 15,
            intervalMs: 2000,
          });
        }

        if (cancelled) {
          return;
        }

        setCheckingSubscription(false);
        if (entitled) {
          window.location.href = "/dashboard";
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCheckingSubscription(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userId, confirmEntitlement, waitForEntitlement]);

  useEffect(() => {
    if (isEntitled) {
      window.location.href = "/dashboard";
    }
  }, [isEntitled]);

  const redirectToDashboard = () => {
    window.location.href = "/dashboard";
  };

  const handleSubscribe = async () => {
    if (!checkoutRef.current || busy || activating) {
      return;
    }

    setBusy(true);
    setError(null);
    setCheckoutOpen(true);

    try {
      const entitled = await startCheckout(
        checkoutRef.current,
        userId,
        email || undefined
      );

      if (entitled) {
        redirectToDashboard();
        return;
      }

      const { isPostCheckoutPending } = await import(
        "~/utils/postCheckout.client"
      );
      if (!isPostCheckoutPending()) {
        setCheckoutOpen(false);
        setBusy(false);
        return;
      }

      // Payment completed; entitlement may still be propagating in RevenueCat
      setActivating(true);
      setBusy(false);

      const confirmed = await waitForEntitlement(userId);
      if (confirmed) {
        redirectToDashboard();
        return;
      }

      setActivating(false);
      setError(
        "Payment received — your subscription is still activating. This usually takes under a minute."
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Could not start checkout";
      setError(message);
      setCheckoutOpen(false);
      setActivating(false);
      setBusy(false);
    }
  };

  const displayError = error ?? configError;

  if (checkingSubscription || activating) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ backgroundColor: "#BCB6AD" }}
      >
        <div className="max-w-md w-full bg-white rounded-xl shadow-xl p-8 text-center">
          <LoadingState
            message={
              activating
                ? "Activating your subscription…"
                : "Checking your subscription…"
            }
          />
          {activating && (
            <p className="mt-4 text-sm text-gray-600">
              Payment successful. Setting up your account…
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "#BCB6AD" }}
    >
      <header className="px-6 py-5 text-center">
        <Link to="/" className="inline-flex items-center gap-2">
          <img src="/bramble.png" alt="Bramble" className="h-10 w-10" />
        </Link>
        <h1
          className="mt-4 text-2xl font-bold text-gray-800"
          style={{ fontFamily: "'Averia Serif Libre', serif" }}
        >
          Bramble Individual
        </h1>
        <p className="mt-1 text-gray-600">$4.99/month · Cancel anytime</p>
      </header>

      <main className="flex-1 px-4 pb-8 max-w-lg mx-auto w-full">
        <div className="bg-white rounded-xl shadow-lg p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-3">
            What&apos;s included
          </h2>
          <ul className="text-sm text-gray-700 space-y-2 mb-6">
            <li>Animals in care, schedule &amp; care logs</li>
            <li>Photos and export</li>
            <li>Same subscription on web, iOS, and Android</li>
          </ul>

          {!checkoutOpen && (
            <button
              type="button"
              onClick={handleSubscribe}
              disabled={busy}
              className="w-full rounded-lg py-3.5 text-lg font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: "#545A50" }}
            >
              {busy ? "Opening checkout…" : "Subscribe — $4.99/month"}
            </button>
          )}

          {busy && checkoutOpen && (
            <p className="mt-3 text-center text-sm text-gray-500">
              Complete payment in the form below
            </p>
          )}
        </div>

        {displayError && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg mb-4 text-sm">
            {displayError}
            <button
              type="button"
              className="block mt-3 underline font-medium"
              onClick={async () => {
                setError(null);
                setActivating(true);
                const confirmed = await waitForEntitlement(userId);
                if (confirmed) {
                  redirectToDashboard();
                } else {
                  await refreshCustomerInfo(userId);
                  setActivating(false);
                }
              }}
            >
              Check again
            </button>
          </div>
        )}

        <div
          ref={checkoutRef}
          className={checkoutOpen ? "min-h-[400px] w-full" : "hidden"}
          aria-hidden={!checkoutOpen}
        />

        <p className="mt-6 text-center text-xs text-gray-600">
          By subscribing you agree to our{" "}
          <a
            href={LEGAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Privacy Policy
          </a>{" "}
          and{" "}
          <a
            href={LEGAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Terms of Service
          </a>
          .
        </p>

        <p className="mt-4 text-center text-sm text-gray-600">
          Already subscribed?{" "}
          <button
            type="button"
            className="text-bramble-foreground font-semibold underline"
            onClick={async () => {
              setActivating(true);
              const confirmed = await waitForEntitlement(userId);
              if (confirmed) {
                redirectToDashboard();
              } else {
                await refreshCustomerInfo(userId);
                setActivating(false);
                window.location.reload();
              }
            }}
          >
            Refresh status
          </button>
        </p>
      </main>
    </div>
  );
}
