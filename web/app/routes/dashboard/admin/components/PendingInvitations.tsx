import { Button } from "~/components/ui/button";
import { Copy } from "lucide-react";

interface Invitation {
  id: string;
  centerId: string;
  centerName: string;
  role: "rehabber" | "volunteer";
  email?: string;
  code: string;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  used: boolean;
}

interface PendingInvitationsProps {
  invitations: Invitation[];
}

export function PendingInvitations({ invitations }: PendingInvitationsProps) {
  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
  };

  if (invitations.length === 0) {
    return null;
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">
        Pending Invitations ({invitations.length})
      </h2>
      <div className="space-y-2">
        {invitations.slice(0, 3).map((invitation) => (
          <div
            key={invitation.id}
            className="border rounded-lg p-4 flex items-center justify-between"
          >
            <div className="flex-1">
              <p className="font-medium">
                {invitation.email || "No email specified"}
              </p>
              <p className="text-sm text-muted-foreground">
                {invitation.role?.toUpperCase()} • Code: {invitation.code}
              </p>
              <p className="text-xs text-muted-foreground">
                Expires:{" "}
                {new Date(invitation.expiresAt).toLocaleDateString()}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleCopyCode(invitation.code)}
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        ))}
        {invitations.length > 3 && (
          <p className="text-sm text-muted-foreground text-center italic">
            +{invitations.length - 3} more invitations
          </p>
        )}
      </div>
    </div>
  );
}
