import { useState, useEffect } from "react";
import { redirect, useFetcher, useRevalidator } from "react-router";
import type { Route } from "./+types/admin.foster-invitations";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "~/components/ui/dialog";
import {
  Heart,
  Plus,
  Share2,
  Trash2,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";
import { getUserFromSession } from "~/utils/session.server";
import {
  getUser,
  getFosterBoardInvitations,
  createFosterBoardInvitation,
  deleteFosterBoardInvitation,
} from "~/services/database.server";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Animals in Need Board Invitations - Bramble" },
    {
      name: "description",
      content: "Manage animals in need board invitations",
    },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (!user || user.role !== "admin" || !user.centerId) {
    throw redirect("/dashboard");
  }

  // Note: Cleanup requires composite index - skipping for now
  // await cleanupExpiredInvitations();

  const invitations = await getFosterBoardInvitations(user.centerId);

  // Serialize dates for client
  const serializedInvitations = invitations.map((inv) => ({
    ...inv,
    createdAt:
      inv.createdAt instanceof Date
        ? inv.createdAt.toISOString()
        : inv.createdAt,
    expiresAt:
      inv.expiresAt instanceof Date
        ? inv.expiresAt.toISOString()
        : inv.expiresAt,
  }));

  return {
    invitations: serializedInvitations,
    user: {
      id: user.id,
      centerId: user.centerId,
      centerName: user.centerName,
    },
  };
}

export async function action({ request }: Route.ActionArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    return { error: "Not authenticated" };
  }

  const user = await getUser(sessionUser.uid);
  if (!user || user.role !== "admin" || !user.centerId) {
    return { error: "Access denied" };
  }

  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "create") {
    const email = (formData.get("email") as string)?.trim() || undefined;

    try {
      await createFosterBoardInvitation(
        user.centerId,
        user.centerName || "",
        user.id,
        email,
      );
      return { success: true };
    } catch (error: any) {
      return { error: error.message || "Failed to create invitation" };
    }
  }

  if (intent === "delete") {
    const invitationId = formData.get("invitationId") as string;

    try {
      await deleteFosterBoardInvitation(invitationId);
      return { success: true };
    } catch (error: any) {
      return { error: error.message || "Failed to delete invitation" };
    }
  }

  return { error: "Invalid intent" };
}

export default function FosterBoardInvitations({
  loaderData,
}: Route.ComponentProps) {
  const { invitations, user } = loaderData;
  const fetcher = useFetcher();
  const revalidator = useRevalidator();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [emailInput, setEmailInput] = useState("");

  const creating =
    fetcher.state !== "idle" && fetcher.formData?.get("intent") === "create";

  // Revalidate data when fetcher completes successfully
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.success) {
      revalidator.revalidate();
    }
  }, [fetcher.state, fetcher.data, revalidator]);

  const handleCreateInvitation = () => {
    console.log("Creating invitation with email:", emailInput.trim());
    fetcher.submit(
      {
        intent: "create",
        email: emailInput.trim(),
      },
      { method: "post" },
    );
    setShowCreateModal(false);
    setEmailInput("");
  };

  const handleShareInvitation = async (invitation: (typeof invitations)[0]) => {
    const baseUrl = window.location.origin;
    const inviteUrl = `${baseUrl}/foster-invite/${invitation.code}`;

    const message = `You're invited to access ${invitation.centerName}'s Animals in Need Board on Bramble!

This invitation allows you to view and respond to foster requests from ${invitation.centerName} while keeping your own individual account.

Invitation Code: ${invitation.code}
Link: ${inviteUrl}

This invitation expires on ${formatDate(new Date(invitation.expiresAt))}.`;

    try {
      await navigator.clipboard.writeText(message);
      alert("Invitation details copied to clipboard!");
    } catch (error) {
      console.error("Error copying invitation:", error);
    }
  };

  const handleDeleteInvitation = (invitation: (typeof invitations)[0]) => {
    if (
      window.confirm("Are you sure you want to delete this board invitation?")
    ) {
      fetcher.submit(
        {
          intent: "delete",
          invitationId: invitation.id,
        },
        { method: "post" },
      );
    }
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  };

  const isExpired = (dateStr: string) => {
    return new Date() > new Date(dateStr);
  };

  return (
    <div className="space-y-6 max-w-7xl pb-20">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Board Invitations</h1>
          <p className="text-muted-foreground mt-2">
            Give individual rehabbers access to your animals in need board
          </p>
        </div>
        <Button onClick={() => setShowCreateModal(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Invitation
        </Button>
      </div>

      {invitations.length > 0 && (
        <div className="bg-bramble/10 border border-bramble-foreground/20 rounded-lg p-4">
          <p className="text-sm">
            Animals in Need Board invitations allow individual rehabbers to
            access your posts while keeping their own separate accounts. These
            invitations expire in 30 days.
          </p>
        </div>
      )}

      {invitations.length === 0 ? (
        <div className="text-center py-12 border rounded-lg">
          <Heart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">
            No animals in need board invitations yet
          </h2>
          <p className="text-muted-foreground mb-4">
            Create invitations to give individual rehabbers access to your
            animals in need board
          </p>
          <Button onClick={() => setShowCreateModal(true)}>
            Create Board Invitation
          </Button>
        </div>
      ) : (
        <div className="grid gap-4">
          {invitations.map((invitation: any) => (
            <div key={invitation.id} className="border rounded-lg p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold">Board Access</h3>
                  <p className="text-sm text-muted-foreground font-mono">
                    Code: {invitation.code}
                  </p>
                  {invitation.invitedEmail && (
                    <p className="text-sm text-muted-foreground">
                      {invitation.invitedEmail}
                    </p>
                  )}
                </div>

                <div>
                  {invitation.used ? (
                    <div className="flex items-center gap-2 px-3 py-1 bg-green-100 text-green-700 rounded-full">
                      <CheckCircle className="h-4 w-4" />
                      <span className="text-sm font-medium">Used</span>
                    </div>
                  ) : isExpired(invitation.expiresAt) ? (
                    <div className="flex items-center gap-2 px-3 py-1 bg-red-100 text-red-700 rounded-full">
                      <XCircle className="h-4 w-4" />
                      <span className="text-sm font-medium">Expired</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 px-3 py-1 bg-bramble/10 text-bramble-foreground rounded-full">
                      <Clock className="h-4 w-4" />
                      <span className="text-sm font-medium">Active</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1 mb-4 text-sm text-muted-foreground">
                <p>Created: {formatDate(new Date(invitation.createdAt))}</p>
                <p>Expires: {formatDate(new Date(invitation.expiresAt))}</p>
              </div>

              <div className="flex gap-2">
                {!invitation.used && !isExpired(invitation.expiresAt) && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleShareInvitation(invitation)}
                  >
                    <Share2 className="h-4 w-4 mr-2" />
                    Copy
                  </Button>
                )}
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDeleteInvitation(invitation)}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Board Invitation Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Board Invitation</DialogTitle>
            <DialogDescription>
              Give an individual rehabber access to your animals in need board.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address (Optional)</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter email address..."
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
            </div>

            <p className="text-sm text-muted-foreground">
              This invitation will give an individual rehabber access to view
              and respond to your animals in need posts while keeping their own
              account separate. The invitation will expire in 30 days and can be
              used once.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateInvitation} disabled={creating}>
              {creating ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
