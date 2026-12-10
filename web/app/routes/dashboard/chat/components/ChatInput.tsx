import { useState, useRef } from "react";
import { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { Image, Send, X } from "lucide-react";
import type { User } from "~/types/database";
import { MentionSelector } from "./MentionSelector";

interface ChatInputProps {
  centerMembers: User[];
  currentUserId: string;
}

export function ChatInput({ centerMembers, currentUserId }: ChatInputProps) {
  const [inputText, setInputText] = useState("");
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [showMentions, setShowMentions] = useState(false);
  const [filteredMembers, setFilteredMembers] = useState<User[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const fetcher = useFetcher();
  const isSending = fetcher.state !== "idle";

  // Filter out current user from mention list
  const availableMembers = centerMembers.filter((m) => m.id !== currentUserId);

  const handleTextChange = (text: string) => {
    setInputText(text);

    // Check if user is typing a mention
    const lastAtIndex = text.lastIndexOf("@");
    if (lastAtIndex !== -1) {
      const textAfterAt = text.substring(lastAtIndex + 1);
      const spaceIndex = textAfterAt.indexOf(" ");

      if (spaceIndex === -1) {
        setShowMentions(true);
        const filtered = availableMembers.filter((member) =>
          member.name.toLowerCase().includes(textAfterAt.toLowerCase())
        );
        setFilteredMembers(filtered);
      } else {
        setShowMentions(false);
      }
    } else {
      setShowMentions(false);
    }
  };

  const selectMention = (member: User) => {
    const lastAtIndex = inputText.lastIndexOf("@");
    const newText = inputText.substring(0, lastAtIndex) + `@${member.name} `;
    setInputText(newText);
    setShowMentions(false);
    textareaRef.current?.focus();
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = () => {
    if ((!inputText.trim() && !selectedImage) || isSending) return;

    const formData = new FormData();
    formData.append("intent", "sendMessage");
    formData.append("text", inputText.trim());

    if (selectedImage) {
      formData.append("image", selectedImage);
    }

    // Parse mentions
    const mentions: string[] = [];
    const mentionRegex = /@(\w+(?:\s+\w+)?)/g;
    let match;
    while ((match = mentionRegex.exec(inputText)) !== null) {
      const mentionedName = match[1].trim();
      const mentionedUser = availableMembers.find(
        (m) => m.name.toLowerCase() === mentionedName.toLowerCase()
      );
      if (mentionedUser) {
        mentions.push(mentionedUser.id);
      }
    }

    if (mentions.length > 0) {
      formData.append("mentions", JSON.stringify(mentions));
    }

    fetcher.submit(formData, { method: "POST" });
    setInputText("");
    setSelectedImage(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t bg-background">
      {showMentions && filteredMembers.length > 0 && (
        <MentionSelector members={filteredMembers} onSelect={selectMention} />
      )}

      {selectedImage && (
        <div className="p-3 border-t flex items-center gap-3">
          <img
            src={selectedImage}
            alt="Selected"
            className="w-20 h-20 object-cover rounded-lg"
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSelectedImage(null)}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      )}

      <div className="flex items-end gap-2 p-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageSelect}
        />

        <Button
          variant="ghost"
          size="icon"
          onClick={() => fileInputRef.current?.click()}
          disabled={isSending}
        >
          <Image className="h-6 w-6" />
        </Button>

        <Textarea
          ref={textareaRef}
          value={inputText}
          onChange={(e) => handleTextChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type a message..."
          className="min-h-[40px] max-h-[120px] resize-none"
          disabled={isSending}
          rows={1}
        />

        <Button
          size="icon"
          onClick={handleSubmit}
          disabled={(!inputText.trim() && !selectedImage) || isSending}
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
