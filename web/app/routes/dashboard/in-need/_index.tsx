import { useEffect } from "react";
import { redirect, useNavigate } from "react-router";
import type { Route } from "./+types/_index";
import { Button } from "~/components/ui/button";
import { Heart, Plus } from "lucide-react";
import type { FosterPost } from "~/types/database";
import { getUserFromSession } from "~/utils/session.server";
import {
  getUser,
  getFosterPosts,
  getFosterPostsForMultipleCenters,
  getAllFosterPosts,
  updateFosterPostStatus,
  deleteExpiredFosterPosts,
} from "~/services/database.server";
import { FosterPostCard } from "./components/FosterPostCard";
import { updateLastVisit, setLastVisitCookie } from "~/utils/lastVisit";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Animals in Need Board - Bramble" },
    { name: "description", content: "View and manage animals in need posts" },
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

  // Determine user's center access
  const hasAccessToFosterPosts =
    user.subscriptionType === "center" ||
    (user.associatedCenterIds && user.associatedCenterIds.length > 0) ||
    user.title?.includes("transport") ||
    user.title?.includes("rehab");

  if (!hasAccessToFosterPosts) {
    return {
      posts: [],
      hasAccess: false,
      canCreatePosts: false,
      subscriptionType: user.subscriptionType,
      userId: user.id,
      userName: user.name || "Unknown",
    };
  }

  const userCenterIds = user.centerId
    ? [user.centerId, ...(user.associatedCenterIds || [])]
    : user.associatedCenterIds || [];

  // Clean up expired foster posts (completed posts older than 48 hours)
  await deleteExpiredFosterPosts();

  let fetchedPosts: FosterPost[] = [];

  // Check if user has transport/rehab access but no center IDs
  const hasTransportAccess =
    user.title?.includes("transport") || user.title?.includes("rehab");

  if (userCenterIds.length === 0 && hasTransportAccess) {
    // Transport volunteers see all posts across all centers
    fetchedPosts = await getAllFosterPosts();
  } else if (userCenterIds.length === 1) {
    // Single center access
    fetchedPosts = await getFosterPosts(userCenterIds[0]);
  } else if (userCenterIds.length > 1) {
    // Multiple center access
    fetchedPosts = await getFosterPostsForMultipleCenters(userCenterIds);
  }

  // Sort: active posts first (oldest first), then non-active posts (newest first)
  const sortedPosts = fetchedPosts.sort((a, b) => {
    const aIsActive = a.status !== "done";
    const bIsActive = b.status !== "done";

    if (aIsActive && !bIsActive) return -1;
    if (!aIsActive && bIsActive) return 1;

    if (aIsActive && bIsActive) {
      return a.createdAt.getTime() - b.createdAt.getTime();
    } else {
      return b.createdAt.getTime() - a.createdAt.getTime();
    }
  });

  return {
    posts: sortedPosts,
    hasAccess: true,
    canCreatePosts: user.subscriptionType === "center" && !!user.centerId,
    subscriptionType: user.subscriptionType,
    userId: user.id,
    userName: user.name || "Unknown",
  };
}

export async function action({ request }: Route.ActionArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    return { error: "Not authenticated" };
  }

  const user = await getUser(sessionUser.uid);
  if (!user) {
    return { error: "User not found" };
  }

  const formData = await request.formData();
  const intent = formData.get("intent") as string;

  if (intent === "updateStatus") {
    const postId = formData.get("postId") as string;
    const status = formData.get("status") as
      | "calling"
      | "transporting"
      | "done";

    if (!postId || !status) {
      return { error: "Missing required fields" };
    }

    try {
      await updateFosterPostStatus(
        postId,
        status,
        user.id,
        user.name || "Unknown",
      );
      return { success: true };
    } catch (error: any) {
      console.error("Error updating status:", error);
      return { error: error.message || "Failed to update status" };
    }
  }

  return { error: "Invalid intent" };
}

export default function FosterBoard({ loaderData }: Route.ComponentProps) {
  const { posts, hasAccess, canCreatePosts, subscriptionType } = loaderData;
  const navigate = useNavigate();

  // Update last visit time when page loads (resets badge count)
  useEffect(() => {
    updateLastVisit("FOSTER_BOARD");
    // Set cookie for server-side tracking
    document.cookie = setLastVisitCookie("FOSTER_BOARD");
  }, []);

  const handleCreatePost = () => {
    navigate("/dashboard/in-need/create");
  };

  const handleViewPost = (postId: string) => {
    navigate(`/dashboard/in-need/${postId}`);
  };

  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Heart className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-2xl font-bold">No animals in need board access</h2>
        <p className="text-muted-foreground text-center max-w-md">
          You need to be part of a center or be invited to access foster posts
        </p>
      </div>
    );
  }

  const activePosts = posts.filter(
    (post: { status: string }) => post.status !== "done",
  );
  const donePosts = posts.filter(
    (post: { status: string }) => post.status === "done",
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Animals in Need</h1>
        {canCreatePosts && (
          <Button onClick={handleCreatePost}>
            <Plus className="h-4 w-4 mr-2" />
            Create Post
          </Button>
        )}
      </div>

      {/* Active Posts Section */}
      {activePosts.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold">
            Needing Care ({activePosts.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {activePosts.map((post: FosterPost) => (
              <FosterPostCard
                key={post.id}
                post={post}
                subscriptionType={subscriptionType}
                onViewPost={handleViewPost}
                isInteractable={true}
              />
            ))}
          </div>
        </div>
      )}

      {/* Completed Posts Section */}
      {donePosts.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-muted-foreground">
            Completed Posts ({donePosts.length})
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-60">
            {donePosts.map((post: FosterPost) => (
              <FosterPostCard
                key={post.id}
                post={post}
                subscriptionType={subscriptionType}
                onViewPost={handleViewPost}
                isInteractable={false}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {posts.length === 0 && (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-4">
          <Heart className="h-16 w-16 text-muted-foreground" />
          <h2 className="text-2xl font-bold">No posts yet</h2>
          <p className="text-muted-foreground text-center max-w-md">
            {subscriptionType === "center"
              ? "Create your first post to help connect an animal to a rehabber"
              : "No animals need care at this time"}
          </p>

          {canCreatePosts && (
            <Button onClick={handleCreatePost} className="mt-4">
              Create First Post
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
