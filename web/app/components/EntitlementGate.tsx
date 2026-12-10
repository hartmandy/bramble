import { useEffect, useRef, useState } from "react";
import { Outlet, useNavigate } from "react-router";
import { useAuth } from "~/contexts/AuthContext";
import { useRevenueCat } from "~/contexts/RevenueCatContext";
import { LoadingState } from "~/components/ui/loading-state";

/**
 * Client-side access gate: RevenueCat entitlement (preferred) or Firestore mirror.
 */
export function EntitlementGate() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { isEntitled, confirmEntitlement } = useRevenueCat();
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [accessConfirmed, setAccessConfirmed] = useState(false);
  const checkStarted = useRef(false);

  useEffect(() => {
    if (authLoading || isEntitled || checkStarted.current) {
      return;
    }

    const appUserId = user?.id;
    if (!appUserId) {
      navigate("/login", { replace: true });
      return;
    }

    checkStarted.current = true;
    setCheckingAccess(true);

    let cancelled = false;

    confirmEntitlement(appUserId)
      .then((confirmed) => {
        if (cancelled) {
          return;
        }
        setCheckingAccess(false);
        if (confirmed) {
          setAccessConfirmed(true);
          return;
        }
        navigate("/subscribe", { replace: true });
      })
      .catch(() => {
        if (!cancelled) {
          setCheckingAccess(false);
          navigate("/subscribe", { replace: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authLoading, isEntitled, navigate, user?.id, confirmEntitlement]);

  if (authLoading || checkingAccess) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoadingState
          message={
            checkingAccess
              ? "Confirming your subscription…"
              : "Checking subscription…"
          }
        />
      </div>
    );
  }

  if (!isEntitled && !accessConfirmed) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <LoadingState message="Redirecting to subscribe…" />
      </div>
    );
  }

  return <Outlet />;
}
