import { useState } from "react";
import { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { User, Mail, Shield, Edit2, Check, X } from "lucide-react";
import type { User as UserType } from "~/types/database";

interface UserInfoCardProps {
  user: UserType;
}

export function UserInfoCard({ user }: UserInfoCardProps) {
  const fetcher = useFetcher();
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState(user.name || "");

  const isSubmitting = fetcher.state !== "idle";

  const handleSaveName = () => {
    if (!newName.trim()) return;
    fetcher.submit(
      { intent: "updateName", name: newName.trim() },
      { method: "POST" }
    );
    setEditingName(false);
  };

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

  return (
    <div className="border rounded-lg p-6 space-y-6">
      <div className="flex flex-col items-center gap-4">
        <div className="w-16 h-16 rounded-full bg-bramble-foreground flex items-center justify-center shrink-0">
          <User className="h-8 w-8 text-white" />
        </div>
        <div className="w-full space-y-4">
          {/* Name */}
          <div>
            <Label htmlFor="name" className="flex items-center gap-2 mb-2">
              <User className="h-4 w-4" />
              <span>Name</span>
            </Label>
            {editingName ? (
              <div className="flex gap-2">
                <Input
                  id="name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Enter your name"
                  maxLength={50}
                  autoFocus
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingName(false);
                    setNewName(user.name || "");
                  }}
                >
                  <X className="h-4 w-4" />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleSaveName}
                  disabled={isSubmitting || !newName.trim()}
                >
                  <Check className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Input value={user.name || "Unknown User"} disabled />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingName(true);
                    setNewName(user.name || "");
                  }}
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {/* Email */}
          <div>
            <Label htmlFor="email" className="flex items-center gap-2 mb-2">
              <Mail className="h-4 w-4" />
              <span>Email</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={user.email || "No email"}
              disabled
            />
          </div>

          {/* Role display — hidden for individual-only launch; uncomment to re-enable */}
          {/*
          <div>
            <Label htmlFor="role" className="flex items-center gap-2 mb-2">
              <Shield className="h-4 w-4" />
              <span>Role</span>
            </Label>
            <Input id="role" value={getRoleDisplayName(user.role)} disabled />
          </div>
          */}
        </div>
      </div>
    </div>
  );
}
