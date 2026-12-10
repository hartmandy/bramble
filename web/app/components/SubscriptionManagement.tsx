import { useState } from "react";
import { Link } from "react-router";
import { Button } from "~/components/ui/button";
import { CreditCard, Crown } from "lucide-react";
import type { User } from "~/types/database";
import { useRevenueCat } from "~/contexts/RevenueCatContext";
import { isUserEntitled } from "~/utils/entitlement";

interface SubscriptionManagementProps {
  user: User;
}

export default function SubscriptionManagement({
  user,
}: SubscriptionManagementProps) {
  const { customerInfo, openManagementUrl, refreshCustomerInfo } =
    useRevenueCat();
  const [busy, setBusy] = useState<null | "manage" | "legacy-portal">(null);
  const [error, setError] = useState<string | null>(null);

  const isActive = isUserEntitled(user, customerInfo);
  const isPrimaryAccount = user.isPrimaryAccount !== false;

  if (!isPrimaryAccount && !isActive) {
    return null;
  }

  const handleManageSubscription = async () => {
    setError(null);
    setBusy("manage");

    try {
      const opened = await openManagementUrl();
      if (opened) {
        setBusy(null);
        return;
      }

      if (user.stripeCustomerId) {
        setBusy("legacy-portal");
        const res = await fetch("/api/billing-portal", { method: "POST" });
        const data = await res.json();
        if (!res.ok || !data.url) {
          throw new Error(data.error || "Could not open billing portal");
        }
        window.location.href = data.url;
        return;
      }

      throw new Error(
        "No subscription management link is available yet. Try again in a few minutes."
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(null);
    }
  };

  return (
    <div className="border rounded-lg p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Subscription
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Individual Plan</p>
        </div>
        {isActive && (
          <div className="flex items-center gap-2 px-3 py-1 bg-bramble-foreground/10 text-bramble-foreground rounded-full">
            <Crown className="h-4 w-4" />
            <span className="text-sm font-medium">Active</span>
          </div>
        )}
      </div>

      {isActive ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-t">
            <span className="text-sm text-muted-foreground">Status</span>
            <span className="text-sm font-medium">Active Subscription</span>
          </div>

          <p className="text-sm text-muted-foreground py-2">
            Update your payment method, download invoices, or cancel through
            your subscription management page.
          </p>

          <div className="pt-2 space-y-2">
            <Button
              variant="outline"
              className="w-full"
              onClick={handleManageSubscription}
              disabled={busy !== null}
            >
              <CreditCard className="h-4 w-4 mr-2" />
              {busy ? "Opening…" : "Manage or Cancel Subscription"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full text-sm"
              onClick={() => refreshCustomerInfo()}
            >
              Refresh subscription status
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-t">
            <span className="text-sm text-muted-foreground">Status</span>
            <span className="text-sm font-medium text-orange-600">
              Inactive
            </span>
          </div>

          <p className="text-sm text-muted-foreground py-2">
            Subscribe to access Bramble for $4.99/month.
          </p>

          <div className="pt-2">
            <Button
              asChild
              className="w-full bg-bramble-foreground hover:bg-bramble-foreground/90"
            >
              <Link to="/subscribe">
                <Crown className="h-4 w-4 mr-2" />
                Subscribe — $4.99/month
              </Link>
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
