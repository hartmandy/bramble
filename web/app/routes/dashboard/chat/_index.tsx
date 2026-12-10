import { useRef, useLayoutEffect, useEffect } from "react";
import { redirect } from "react-router";
import type { Route } from "./+types/_index";
import { MessageSquare } from "lucide-react";
import { getUserFromSession } from "~/utils/session.server";
import {
  getUser,
  getChatMessages,
  getCenterMembers,
  createChatMessage,
} from "~/services/database.server";
import { MessageItem } from "./components/MessageItem";
import { ChatInput } from "./components/ChatInput";
import { updateLastVisit, setLastVisitCookie } from "~/utils/lastVisit";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Chat - Bramble" },
    { name: "description", content: "Center team chat" },
  ];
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

  // Chat is only available for center users
  if (!user.centerId) {
    return {
      hasAccess: false,
      messages: [],
      centerMembers: [],
      currentUser: {
        id: user.id,
        name: user.name,
        role: user.role,
        centerId: user.centerId,
        centerName: user.centerName,
      },
    };
  }

  // Load messages and center members
  let messages: Awaited<ReturnType<typeof getChatMessages>> = [];
  let centerMembers: Awaited<ReturnType<typeof getCenterMembers>> = [];

  try {
    [messages, centerMembers] = await Promise.all([
      getChatMessages(user.centerId),
      getCenterMembers(user.centerId),
    ]);
  } catch (error) {
    console.error("Error loading chat data:", error);
    // Continue with empty arrays if there's an error
  }

  // Serialize dates for client
  const serializedMessages = messages.map((msg) => ({
    ...msg,
    createdAt: msg.createdAt instanceof Date
      ? msg.createdAt.toISOString()
      : msg.createdAt,
  }));

  const serializedMembers = centerMembers.map((member) => ({
    id: member.id,
    name: member.name,
    email: member.email,
    role: member.role,
  }));

  return {
    hasAccess: true,
    messages: serializedMessages,
    centerMembers: serializedMembers,
    currentUser: {
      id: user.id,
      name: user.name,
      role: user.role,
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
  if (!user || !user.centerId) {
    return { error: "User not found or no center access" };
  }

  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "sendMessage") {
    const text = (formData.get("text") as string)?.trim();
    const mentionsJson = formData.get("mentions") as string;

    if (!text) {
      return { error: "Message text is required" };
    }

    try {
      const messageData: any = {
        centerId: user.centerId,
        userId: user.id,
        userName: user.name || "Unknown User",
        userRole: user.role,
        text,
      };

      if (mentionsJson) {
        messageData.mentions = JSON.parse(mentionsJson);
      }

      await createChatMessage(messageData);
      return { success: true };
    } catch (error: any) {
      console.error("Error sending message:", error);
      return { error: error.message || "Failed to send message" };
    }
  }

  return { error: "Invalid intent" };
}

export default function Chat({ loaderData }: Route.ComponentProps) {
  const { hasAccess, messages, centerMembers, currentUser } = loaderData;
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Update last visit time when page loads (resets badge count)
  useEffect(() => {
    updateLastVisit("CHAT");
    // Set cookie for server-side tracking
    document.cookie = setLastVisitCookie("CHAT");
  }, []);

  // Scroll to bottom on initial load only
  useLayoutEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, []);

  if (!hasAccess) {
    return (
      <div className="flex flex-col h-[calc(100vh-200px)]">
        <div className="p-4 border-b">
          <h1 className="text-2xl font-bold">Chat</h1>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <MessageSquare className="h-16 w-16 text-muted-foreground" />
          <p className="text-lg text-muted-foreground text-center">
            Chat is only available for center users
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-200px)]">
      <div className="p-4 border-b">
        <h1 className="text-2xl font-bold">
          {currentUser.centerName || "Center"} Chat
        </h1>
      </div>

      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center">
            <p className="text-muted-foreground">
              No messages yet. Start the conversation!
            </p>
          </div>
        ) : (
          <div className="flex flex-col">
            {[...messages].reverse().map((message) => (
              <MessageItem
                key={message.id}
                message={{
                  ...message,
                  createdAt: new Date(message.createdAt),
                }}
                isOwnMessage={message.userId === currentUser.id}
                centerMembers={centerMembers}
              />
            ))}
          </div>
        )}
      </div>

      <ChatInput
        centerMembers={centerMembers}
        currentUserId={currentUser.id}
      />
    </div>
  );
}
