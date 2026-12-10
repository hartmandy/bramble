import { useEffect, useState } from "react";
import { redirect, useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/checkout-success";
import { getUserFromSession } from "~/utils/session.server";
import { useRevenueCat } from "~/contexts/RevenueCatContext";
import { isEntitledFromFirestore } from "~/utils/entitlement";
import { getUser } from "~/services/database.server";

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (!user) {
    throw redirect("/login");
  }

  if (isEntitledFromFirestore(user)) {
    throw redirect("/dashboard");
  }

  return { userId: user.id };
}

export default function CheckoutSuccess() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refreshCustomerInfo, isEntitled } = useRevenueCat();
  const [pollCount, setPollCount] = useState(0);
  const sessionId = searchParams.get("session_id");

  useEffect(() => {
    if (isEntitled) {
      window.location.href = "/dashboard";
    }
  }, [isEntitled]);

  useEffect(() => {
    const checkAccess = async () => {
      await refreshCustomerInfo();
    };

    checkAccess();

    const pollInterval = setInterval(() => {
      setPollCount((prev) => {
        const newCount = prev + 1;

        if (newCount >= 15) {
          clearInterval(pollInterval);
          navigate(
            sessionId ? "/?error=subscription_timeout" : "/subscribe"
          );
          return newCount;
        }

        checkAccess();
        return newCount;
      });
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [refreshCustomerInfo, navigate, sessionId]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-card rounded-xl shadow-xl p-8 text-center">
        <div className="mb-6">
          <div className="w-16 h-16 bg-bramble-foreground/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-bramble-foreground"></div>
          </div>
          <h1 className="text-2xl font-bold mb-2">Processing Your Subscription</h1>
          <p className="text-muted-foreground">
            Please wait while we confirm your subscription…
          </p>
        </div>
        <p className="text-sm text-muted-foreground">
          This usually takes just a few seconds.
        </p>
      </div>
    </div>
  );
}
