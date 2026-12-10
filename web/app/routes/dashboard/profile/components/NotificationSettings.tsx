import { useFetcher } from "react-router";
import { Switch } from "~/components/ui/switch";
import { Heart, AtSign, Calendar } from "lucide-react";
import type { User } from "~/types/database";

interface NotificationSettingsProps {
  user: User;
}

export function NotificationSettings({ user }: NotificationSettingsProps) {
  const fetcher = useFetcher();

  const chatMentionNotifications =
    user.notificationSettings?.chatMentions ?? true;
  const scheduleNotifications = user.notificationSettings?.schedule ?? true;
  const fosterBoardNotifications =
    user.notificationSettings?.fosterPosts ?? true;

  const handleToggle = (
    type: "chatMentions" | "schedule" | "fosterPosts",
    value: boolean,
  ) => {
    fetcher.submit(
      {
        intent: "updateNotifications",
        chatMentions:
          type === "chatMentions" ? value : chatMentionNotifications,
        schedule: type === "schedule" ? value : scheduleNotifications,
        fosterPosts: type === "fosterPosts" ? value : fosterBoardNotifications,
      },
      { method: "POST" },
    );
  };

  return (
    <div className="border rounded-lg p-6 space-y-4">
      <h2 className="text-xl font-semibold">Notification Settings</h2>

      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <AtSign className="h-5 w-5 mt-0.5 shrink-0" />
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <p className="font-medium">Chat Mentions</p>
              <Switch
                checked={chatMentionNotifications}
                onCheckedChange={(value) => handleToggle("chatMentions", value)}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              When someone tags you
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Calendar className="h-5 w-5 mt-0.5 shrink-0" />
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <p className="font-medium">Schedule Events</p>
              <Switch
                checked={scheduleNotifications}
                onCheckedChange={(value) => handleToggle("schedule", value)}
              />
            </div>
            <p className="text-sm text-muted-foreground">Event reminders</p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Heart className="h-5 w-5 mt-0.5 shrink-0" />
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <p className="font-medium">Animals in Need Board</p>
              <Switch
                checked={fosterBoardNotifications}
                onCheckedChange={(value) => handleToggle("fosterPosts", value)}
              />
            </div>
            <p className="text-sm text-muted-foreground">New foster posts</p>
          </div>
        </div>
      </div>
    </div>
  );
}
