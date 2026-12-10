import { redirect, useNavigate, useFetcher } from "react-router";
import type { Route } from "./+types/$id";
import { Button } from "~/components/ui/button";
import { getUserFromSession } from "~/utils/session.server";
import {
  getUser,
  getFosterPost,
  updateFosterPostStatus,
  deleteFosterPost,
  getFosterComments,
  createFosterComment,
  deleteFosterComment,
} from "~/services/database.server";
import { Heart, Trash2 } from "lucide-react";
import { CommentSection } from "./components/CommentSection";
import { StatusActionButtons } from "./components/StatusActionButtons";
import { getStatusColor, getStatusLabel } from "~/utils/getStatusStyles";
import { AlertBanner } from "~/components/ui/alert-banner";
import { ContactInfo } from "~/components/ui/contact-info";
import { BackButton } from "~/components/ui/back-button";
import { EmptyState } from "~/components/ui/empty-state";
import { getStatusIcon } from "./components/FosterPostCard";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Animals In Need Post - Bramble" },
    { name: "description", content: "View post details" },
  ];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (!user) {
    throw redirect("/login");
  }

  const postId = params.id;
  if (!postId) {
    throw redirect("/dashboard/in-need");
  }

  const [post, comments] = await Promise.all([
    getFosterPost(postId),
    getFosterComments(postId),
  ]);

  if (!post) {
    return {
      post: null,
      comments: [],
      canDelete: false,
      userId: user.id,
      userName: user.name || "Unknown",
    };
  }

  const canDelete =
    user.subscriptionType === "center" && user.centerId === post.centerId;

  return {
    post,
    comments,
    canDelete,
    userId: user.id,
    userName: user.name || "Unknown",
  };
}

export async function action({ request, params }: Route.ActionArgs) {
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
    const postId = params.id;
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

  if (intent === "deletePost") {
    const postId = params.id;
    if (!postId) {
      return { error: "Missing post ID" };
    }

    try {
      await deleteFosterPost(postId);
      throw redirect("/dashboard/in-need");
    } catch (error: any) {
      if (error instanceof Response) {
        throw error;
      }
      console.error("Error deleting post:", error);
      return { error: error.message || "Failed to delete post" };
    }
  }

  if (intent === "addComment") {
    const postId = formData.get("postId") as string;
    const centerId = formData.get("centerId") as string;
    const text = (formData.get("text") as string)?.trim();

    if (!postId || !centerId || !text) {
      return { error: "Missing required fields" };
    }

    try {
      await createFosterComment({
        postId,
        centerId,
        userId: user.id,
        userName: user.name || "Unknown",
        text,
      });
      return { success: true };
    } catch (error: any) {
      console.error("Error posting comment:", error);
      return { error: error.message || "Failed to post comment" };
    }
  }

  if (intent === "deleteComment") {
    const commentId = formData.get("commentId") as string;

    if (!commentId) {
      return { error: "Missing comment ID" };
    }

    try {
      await deleteFosterComment(commentId);
      return { success: true };
    } catch (error: any) {
      console.error("Error deleting comment:", error);
      return { error: error.message || "Failed to delete comment" };
    }
  }

  return { error: "Invalid intent" };
}

export default function FosterPostDetail({ loaderData }: Route.ComponentProps) {
  const { post, comments, canDelete, userId } = loaderData;
  const navigate = useNavigate();
  const fetcher = useFetcher();

  if (!post) {
    return (
      <EmptyState
        icon={Heart}
        title="Post not found"
        description="This post may have been deleted or doesn't exist"
        action={{
          label: "Back to Animals in Need Board",
          onClick: () => navigate("/dashboard/in-need"),
        }}
      />
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <BackButton
          to="/dashboard/in-need"
          label="Back to Animals in Need Board"
        />

        {canDelete && (
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="deletePost" />
            <Button
              type="submit"
              variant="outline"
              size="sm"
              onClick={(e) => {
                if (
                  !confirm(
                    `Are you sure you want to delete this post for ${post.animalName}?`,
                  )
                ) {
                  e.preventDefault();
                }
              }}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Post
            </Button>
          </fetcher.Form>
        )}
      </div>

      {/* Post Content */}
      <div className="border rounded-lg overflow-hidden">
        <div className="flex gap-0">
          {/* Image - Left Side */}
          <div className="w-96 shrink-0">
            <img
              src={post.imageUrl}
              alt={post.animalName}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Details - Right Side */}
          <div className="flex-1 p-6 space-y-6">
            {/* Header with Status */}
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-bold">{post.animalName}</h1>
                {post.centerName && (
                  <p className="text-lg text-muted-foreground mt-1">
                    {post.centerName}
                  </p>
                )}
              </div>

              <span
                className={`flex items-center gap-2 px-3 py-2 rounded-full text-sm font-semibold ${getStatusColor(
                  post.status,
                )}`}
              >
                {getStatusIcon(post.status)}
                {getStatusLabel(post.status)}
              </span>
            </div>

            {/* Contact Information */}
            <div className="space-y-3">
              <h2 className="text-xl font-semibold">Contact Information</h2>
              <ContactInfo
                name={post.reporterName}
                phone={post.phoneNumber}
                location={post.location}
              />
            </div>

            {/* Notes */}
            {post.notes && (
              <div className="space-y-2">
                <h2 className="text-xl font-semibold">Notes</h2>
                <p className="text-muted-foreground">{post.notes}</p>
              </div>
            )}

            {/* Alerts */}
            {(post.hasMedicalNeed || post.transportNeeded) && (
              <div className="space-y-3">
                <h2 className="text-xl font-semibold">Important Alerts</h2>

                {post.hasMedicalNeed && (
                  <AlertBanner
                    variant="medical"
                    title="Medical Attention Required"
                    description="This animal needs immediate medical care"
                  />
                )}

                {post.transportNeeded && post.transportDestination && (
                  <AlertBanner
                    variant="transport"
                    title="Transport Needed"
                    description={`Destination: ${post.transportDestination}`}
                    secondaryDescription={post.transportDestinationAddress}
                  />
                )}
              </div>
            )}

            {/* Action Buttons */}
            <StatusActionButtons post={post} />

            {/* Metadata */}
            <div className="pt-4 border-t text-sm text-muted-foreground space-y-1">
              <p>
                Created {new Date(post.createdAt).toLocaleDateString()} at{" "}
                {new Date(post.createdAt).toLocaleTimeString()}
              </p>
              {post.statusUpdatedAt && (
                <p>
                  Last updated{" "}
                  {new Date(post.statusUpdatedAt).toLocaleDateString()} at{" "}
                  {new Date(post.statusUpdatedAt).toLocaleTimeString()}
                  {post.statusUpdatedByName &&
                    ` by ${post.statusUpdatedByName}`}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Comments Section */}
      <CommentSection
        comments={comments}
        postId={post.id}
        centerId={post.centerId}
        userId={userId}
      />
    </div>
  );
}
