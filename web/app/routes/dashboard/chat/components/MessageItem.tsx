import { useState } from "react";
import { cn } from "~/lib/utils";
import {
  Dialog,
  DialogContent,
} from "~/components/ui/dialog";
import type { ChatMessage, User } from "~/types/database";

interface MessageItemProps {
  message: ChatMessage;
  isOwnMessage: boolean;
  centerMembers: User[];
}

// Helper function to render text with highlighted mentions
const renderMessageWithMentions = (
  text: string,
  isOwnMessage: boolean,
  centerMembers: User[] = []
) => {
  if (!text) return text;

  // Create regex pattern that matches exact names from center members
  const memberNames = centerMembers.map((m) =>
    m.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );
  if (memberNames.length === 0) return text;

  const mentionRegex = new RegExp(`@(${memberNames.join("|")})(?=\\s|$)`, "gi");
  const parts: { text: string; isMention: boolean }[] = [];
  let lastIndex = 0;
  let match;

  while ((match = mentionRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({
        text: text.substring(lastIndex, match.index),
        isMention: false,
      });
    }

    parts.push({
      text: match[0],
      isMention: true,
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push({
      text: text.substring(lastIndex),
      isMention: false,
    });
  }

  return parts.map((part, index) => {
    if (part.isMention) {
      return (
        <span
          key={index}
          className={cn(
            "font-semibold",
            isOwnMessage ? "text-amber-200" : "text-bramble-foreground"
          )}
        >
          {part.text}
        </span>
      );
    }
    return part.text;
  });
};

export function MessageItem({ message, isOwnMessage, centerMembers }: MessageItemProps) {
  const [showImageDialog, setShowImageDialog] = useState(false);

  const formatTime = (date: Date) => {
    const messageDate = date instanceof Date ? date : new Date(date);
    return messageDate.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <>
      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden">
          {message.imageUrl && (
            <img
              src={message.imageUrl}
              alt="Message attachment"
              className="w-full h-auto"
            />
          )}
        </DialogContent>
      </Dialog>

    <div
      className={cn(
        "my-1",
        isOwnMessage ? "flex justify-end" : "flex justify-start"
      )}
    >
      <div
        className={cn(
          "max-w-[80%] px-4 py-2.5 rounded-2xl",
          isOwnMessage
            ? "bg-bramble-foreground text-white rounded-br-sm"
            : "bg-muted rounded-bl-sm"
        )}
      >
        <div className="mb-1">
          <span
            className={cn(
              "text-sm font-semibold",
              isOwnMessage ? "text-white" : "text-foreground"
            )}
          >
            {message.userName}
          </span>
        </div>

        {message.imageUrl && (
          <img
            src={message.imageUrl}
            alt="Message attachment"
            className="w-[200px] h-[150px] object-cover rounded-xl my-2 cursor-pointer hover:opacity-90 transition-opacity"
            onClick={() => setShowImageDialog(true)}
          />
        )}

        {message.text && (
          <p
            className={cn(
              "text-base leading-5",
              isOwnMessage ? "text-white" : "text-foreground"
            )}
          >
            {renderMessageWithMentions(message.text, isOwnMessage, centerMembers)}
          </p>
        )}

        <p
          className={cn(
            "text-xs mt-1",
            isOwnMessage ? "text-white/70" : "text-muted-foreground"
          )}
        >
          {formatTime(message.createdAt)}
        </p>
      </div>
    </div>
    </>
  );
}
