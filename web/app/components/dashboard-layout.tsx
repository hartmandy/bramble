import { useEffect } from "react";
import { useLoaderData, redirect, useRevalidator } from "react-router";
import type { Route } from "./+types/dashboard-layout";
import { SidebarProvider, SidebarTrigger } from "./ui/sidebar";
import { AppSidebar } from "./app-sidebar";
import { getUserFromSession } from "~/utils/session.server";
import {
  getUser,
  createUser,
  getScheduleEvents,
  getChatMessages,
  getFosterPosts,
  getFosterPostsForMultipleCenters,
  getAllFosterPosts,
} from "~/services/database.server";
import { getLastVisitFromCookie } from "~/utils/lastVisit";
import { EntitlementGate } from "~/components/EntitlementGate";

export async function loader({ request }: Route.LoaderArgs) {
  console.log("[Dashboard Loader] Checking session...");
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    console.log("[Dashboard Loader] No session user, redirecting to login");
    throw redirect("/login");
  }

  console.log("[Dashboard Loader] Session user found:", sessionUser.uid);
  let user = await getUser(sessionUser.uid);

  if (!user) {
    console.warn("[Dashboard Loader] User document not found, creating default profile for:", sessionUser.uid);
    // Auto-create user document for legacy users or if it was deleted
    await createUser(sessionUser.uid, {
      email: sessionUser.email || "unknown@email.com",
      name: sessionUser.email?.split('@')[0] || "User",
      phoneNumber: "",
      title: [],
      subscriptionType: "individual",
      subscriptionStatus: "active", // Assume active for existing auth users
      isAdmin: false,
      notificationSettings: {
        chatMentions: true,
        fosterPosts: true,
        fosterMentions: true,
        careLogs: true,
        schedule: true,
      },
    });

    // Fetch the newly created user
    user = await getUser(sessionUser.uid);
    if (!user) {
      throw new Error("Failed to create user profile");
    }
  }

  console.log("[Dashboard Loader] User authenticated successfully:", user.email);

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Run all badge count queries in parallel for faster loading
  const [events, chatMessages, fosterPosts] = await Promise.all([
    // Get schedule events
    getScheduleEvents(user.id),

    // Get chat messages only if user has a center
    user.centerId ? getChatMessages(user.centerId).catch((error) => {
      console.error("Error fetching chat messages:", error);
      return [];
    }) : Promise.resolve([]),

    // Get foster posts based on user access
    (async () => {
      const hasAccessToFosterPosts =
        user.subscriptionType === "center" ||
        (user.associatedCenterIds && user.associatedCenterIds.length > 0) ||
        user.title?.includes("transport") ||
        user.title?.includes("rehab");

      if (!hasAccessToFosterPosts) return [];

      try {
        const userCenterIds = user.centerId
          ? [user.centerId, ...(user.associatedCenterIds || [])]
          : user.associatedCenterIds || [];

        const hasTransportAccess = user.title?.includes("transport") || user.title?.includes("rehab");

        if (userCenterIds.length === 0 && hasTransportAccess) {
          return await getAllFosterPosts();
        } else if (userCenterIds.length === 1) {
          return await getFosterPosts(userCenterIds[0]);
        } else if (userCenterIds.length > 1) {
          return await getFosterPostsForMultipleCenters(userCenterIds);
        }
        return [];
      } catch (error) {
        console.error("Error fetching foster posts:", error);
        return [];
      }
    })(),
  ]);

  // Calculate badge counts from the fetched data
  const upcomingEventsCount = events.filter((event) => {
    const eventDate = event.date instanceof Date ? event.date : new Date(event.date);
    return eventDate >= today && eventDate < tomorrow && !event.completed;
  }).length;

  const cookieHeader = request.headers.get("cookie");
  const lastChatVisit = getLastVisitFromCookie("CHAT", cookieHeader);
  const chatCutoffTime = lastChatVisit || new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const unreadChatCount = chatMessages.filter((msg) => {
    const msgDate = msg.createdAt instanceof Date ? msg.createdAt : new Date(msg.createdAt);
    return msg.userId !== user.id && msgDate >= chatCutoffTime;
  }).length;

  const lastFosterVisit = getLastVisitFromCookie("FOSTER_BOARD", cookieHeader);
  const fosterCutoffTime = lastFosterVisit || new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const newFosterPostsCount = fosterPosts.filter((post) => {
    const postDate = post.createdAt instanceof Date ? post.createdAt : new Date(post.createdAt);
    return post.status !== "done" && postDate >= fosterCutoffTime;
  }).length;

  return {
    upcomingEventsCount,
    unreadChatCount,
    newFosterPostsCount,
  };
}

export default function DashboardLayout() {
  const loaderData = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();

  // Periodically refresh badge counts to stay in sync with mobile apps
  useEffect(() => {
    // Revalidate every 30 seconds to check for new events/messages from other sources
    const interval = setInterval(() => {
      revalidator.revalidate();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [revalidator]);

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full">
        <AppSidebar
          upcomingEventsCount={loaderData?.upcomingEventsCount ?? 0}
          unreadChatCount={loaderData?.unreadChatCount ?? 0}
          newFosterPostsCount={loaderData?.newFosterPostsCount ?? 0}
        />
        <div className="flex-1 flex flex-col">
          <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b bg-background px-4">
            <SidebarTrigger className="md:hidden" />
            <div className="flex items-center gap-2 md:hidden">
              <img src="/bramble.png" alt="Bramble" className="h-6 w-6" />
              <span className="text-lg font-bold" style={{ fontFamily: "'Averia Serif Libre', serif" }}>
                Bramble
              </span>
            </div>
          </header>
          <main className="flex-1 p-4 sm:p-6">
            <EntitlementGate />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
