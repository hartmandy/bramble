import { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { LogOut, Trash2 } from "lucide-react";

interface AccountActionsProps {
  onDeleteClick: () => void;
}

export function AccountActions({ onDeleteClick }: AccountActionsProps) {
  const fetcher = useFetcher();
  const isSubmitting = fetcher.state !== "idle";

  const handleSignOut = () => {
    fetcher.submit({ intent: "logout" }, { method: "POST" });
  };

  return (
    <div className="border rounded-lg p-6 space-y-4">
      <h2 className="text-xl font-semibold">Account Actions</h2>

      <div className="flex flex-col gap-2">
        <Button
          className="justify-start w-fit"
          onClick={handleSignOut}
          disabled={isSubmitting}
        >
          <LogOut className="h-5 w-5 mr-2" />
          Sign Out
        </Button>

        <Button
          className="justify-start w-fit"
          variant="outline"
          onClick={onDeleteClick}
          disabled={isSubmitting}
        >
          <Trash2 className="h-5 w-5 mr-2" />
          Delete Account
        </Button>
      </div>
    </div>
  );
}
