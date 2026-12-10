import type { User } from "~/types/database";

interface AccountInfoCardProps {
  user: User;
}

export function AccountInfoCard({ user }: AccountInfoCardProps) {
  const getRoleDisplayName = (role?: string) => {
    switch (role) {
      case "admin":
        return "Administrator";
      case "rehabber":
        return "Rehabber";
      case "volunteer":
        return "Volunteer";
      default:
        return "User";
    }
  };

  const getSubscriptionDisplayName = (type?: string) => {
    switch (type) {
      case "individual":
        return "Individual Account";
      case "center":
        return "Wildlife Center";
      default:
        return "Unknown";
    }
  };

  return (
    <div className="border rounded-lg p-6 space-y-4">
      <h2 className="text-xl font-semibold">Account Information</h2>

      <div className="space-y-3">
        <div className="flex items-center justify-between py-2 border-b">
          <span className="text-muted-foreground">Account Type:</span>
          <span className="font-medium">
            {getSubscriptionDisplayName(user.subscriptionType)}
          </span>
        </div>

        <div className="flex items-center justify-between py-2 border-b">
          <span className="text-muted-foreground">Subscription:</span>
          <span className="font-medium">
            {user.subscriptionStatus === "active" ||
            user.subscription?.status === "active" ||
            user.subscription?.status === "in_grace"
              ? user.isPrimaryAccount
                ? "Active (Paid)"
                : "Active (Team Member)"
              : "Inactive"}
          </span>
        </div>

        {/* Center & role display — hidden for individual-only launch; uncomment to re-enable */}
        {/*
        {user.subscriptionType === "center" && (
          <>
            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">Center:</span>
              <span className="font-medium">
                {user.centerName || "Unknown Center"}
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-b">
              <span className="text-muted-foreground">Role:</span>
              <span className="font-medium">
                {getRoleDisplayName(user.role)}
              </span>
            </div>
          </>
        )}
        */}

        <div className="flex items-center justify-between py-2">
          <span className="text-muted-foreground">Member Since:</span>
          <span className="font-medium">
            {user.createdAt
              ? new Date(user.createdAt).toLocaleDateString()
              : "Unknown"}
          </span>
        </div>
      </div>
    </div>
  );
}
