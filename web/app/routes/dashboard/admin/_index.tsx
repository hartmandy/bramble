import React, { useState, useEffect } from "react";
import { redirect, Link, useFetcher } from "react-router";
import type { Route } from "./+types/_index";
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
import { UserPlus, Heart, Info } from "lucide-react";
import { getUserFromSession } from "~/utils/session.server";
import {
  getUser,
  getCenterUsers,
  getInvitations,
  getUserAnimalCounts,
  createInvitation,
  fixExistingCompletedPostDeletionDates,
} from "~/services/database.server";
import { StatsOverview } from "./components/StatsOverview";
import { PendingInvitations } from "./components/PendingInvitations";
import { UserTable } from "./components/UserTable";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Admin Dashboard - Bramble" },
    { name: "description", content: "Admin dashboard for managing center" },
  ];
}

interface UserWithStats {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  role?: string;
  title?: string[];
  animalCounts: {
    personal: number;
    center: number;
    total: number;
  };
}

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (!user) {
    throw redirect("/login");
  }

  // Check admin permissions - redirect non-admins
  if (user.role !== "admin" || !user.centerId) {
    throw redirect("/dashboard");
  }

  // One-time fix for foster post deletion dates (runs on admin page load)
  try {
    await fixExistingCompletedPostDeletionDates();
  } catch (error) {
    console.error("Failed to fix foster post deletion dates:", error);
  }

  // Load center users and invitations
  const [centerUsers, centerInvitations] = await Promise.all([
    getCenterUsers(user.centerId),
    getInvitations(user.centerId),
  ]);

  // Load animal counts for each user
  const usersWithStats: UserWithStats[] = await Promise.all(
    centerUsers.map(async (u) => {
      let animalCounts = { personal: 0, center: 0 };
      try {
        animalCounts = await getUserAnimalCounts(u.id);
      } catch (error) {
        // Use default counts on error
      }

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phoneNumber: u.phoneNumber,
        role: u.role,
        title: u.title,
        animalCounts: {
          personal: animalCounts.personal,
          center: animalCounts.center,
          total: animalCounts.personal + animalCounts.center,
        },
      };
    }),
  );

  // Sort by role then name
  usersWithStats.sort((a, b) => {
    const roleOrder: Record<string, number> = {
      admin: 0,
      rehabber: 1,
      volunteer: 2,
    };
    const aRole = roleOrder[a.role || "volunteer"];
    const bRole = roleOrder[b.role || "volunteer"];

    if (aRole !== bRole) return aRole - bRole;
    return a.name.localeCompare(b.name);
  });

  // Filter to unused invitations and serialize dates
  const pendingInvitations = centerInvitations
    .filter((inv) => !inv.used)
    .map((inv) => ({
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

  const totalAnimals = usersWithStats.reduce(
    (sum, user) => sum + user.animalCounts.total,
    0,
  );
  const adminCount = usersWithStats.filter((u) => u.role === "admin").length;

  return {
    users: usersWithStats,
    invitations: pendingInvitations,
    totalAnimals,
    adminCount,
    centerInfo: {
      id: user.centerId,
      name: user.centerName,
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

  if (intent === "create-invitation") {
    const email = formData.get("email") as string;
    const role = formData.get("role") as "rehabber" | "volunteer";

    if (!email?.trim()) {
      return { error: "Email is required" };
    }

    try {
      const invitationId = await createInvitation(
        user.centerId,
        user.centerName || "",
        role || "volunteer",
        user.id,
        email.trim(),
      );

      // Get the created invitation to return the code
      const invitations = await getInvitations(user.centerId);
      const invitation = invitations.find((inv) => inv.id === invitationId);

      return {
        success: true,
        invitationCode: invitation?.code,
        email: email.trim(),
      };
    } catch (error: any) {
      return { error: error.message || "Failed to create invitation" };
    }
  }

  return { error: "Invalid intent" };
}

export default function Admin({ loaderData }: Route.ComponentProps) {
  const { users, invitations, totalAnimals, adminCount, centerInfo } =
    loaderData;
  const fetcher = useFetcher<typeof action>();
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [emailInput, setEmailInput] = useState("");

  const creating =
    fetcher.state !== "idle" &&
    fetcher.formData?.get("intent") === "create-invitation";

  // Handle successful invitation creation
  useEffect(() => {
    if (fetcher.data?.success && fetcher.data.invitationCode) {
      const message = `You're invited to join ${centerInfo.name} on Bramble!

This invitation will add you as a rehabber team member at ${centerInfo.name}.

Invitation Code: ${fetcher.data.invitationCode}
Signup Link: https://bramblewild.app/signup

This invitation expires in 7 days.`;

      navigator.clipboard
        .writeText(message)
        .then(() => {
          alert("Invitation details copied to clipboard!");
        })
        .catch(() => {
          alert(
            `Invitation created!\n\nCode: ${fetcher.data?.invitationCode || ""}\n\nShare this code with ${fetcher.data?.email || ""}`,
          );
        });

      setShowInviteModal(false);
      setEmailInput("");
    }
  }, [fetcher.data, centerInfo.name]);

  const handleCreateInvitation = () => {
    fetcher.submit(
      {
        intent: "create-invitation",
        email: emailInput.trim(),
        role: "rehabber",
      },
      { method: "post" },
    );
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4 sm:space-y-0 sm:flex sm:items-center sm:justify-between">
        <h1 className="text-2xl sm:text-3xl font-bold">Center Team</h1>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="sm:size-default"
            asChild
          >
            <Link to="/dashboard/admin/foster-invitations">
              <Heart className="h-4 w-4 sm:mr-2" />
              <span className="hidden sm:inline">Foster Invites</span>
            </Link>
          </Button>
          <Button
            size="sm"
            className="sm:size-default"
            onClick={() => setShowInviteModal(true)}
          >
            <UserPlus className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Invite User</span>
          </Button>
        </div>
      </div>

      <StatsOverview
        totalUsers={users.length}
        totalAnimals={totalAnimals}
        adminCount={adminCount}
      />

      <PendingInvitations invitations={invitations} />

      <UserTable users={users} />

      {/* Invite User Modal */}
      <Dialog open={showInviteModal} onOpenChange={setShowInviteModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>
              Send an invitation for someone to join your center as a rehabber.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div>
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter email address..."
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                required
              />
            </div>

            <div className="flex gap-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
              <p className="text-sm text-gray-700">
                The invited user will receive an invitation code that they can
                use to join your center. They will need to create a Bramble
                account or log in to their existing account to accept the
                invitation.
              </p>
            </div>

            {fetcher.data?.error && (
              <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
                {fetcher.data.error}
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowInviteModal(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateInvitation}
              disabled={creating || !emailInput.trim()}
            >
              {creating ? "Creating..." : "Send Invitation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
