import { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import {
  Heart,
  Phone,
  MapPin,
  User,
  AlertCircle,
  Car,
  CheckCircle,
} from "lucide-react";
import type { FosterPost } from "~/types/database";
import { getStatusColor, getStatusLabel } from "~/utils/getStatusStyles";

interface FosterPostCardProps {
  post: FosterPost;
  subscriptionType?: string;
  onViewPost: (postId: string) => void;
  isInteractable: boolean;
}

export function getStatusIcon(status: string) {
  switch (status) {
    case "active":
      return <Heart className="h-3 w-3" />;
    case "calling":
      return <Phone className="h-3 w-3" />;
    case "transporting":
      return <Car className="h-3 w-3" />;
    case "done":
      return <CheckCircle className="h-3 w-3" />;
    default:
      return null;
  }
}

export function FosterPostCard({
  post,
  subscriptionType,
  onViewPost,
  isInteractable,
}: FosterPostCardProps) {
  const fetcher = useFetcher();

  return (
    <div
      className="border rounded-lg overflow-hidden hover:shadow-md transition-shadow cursor-pointer flex flex-col"
      onClick={() => onViewPost(post.id)}
    >
      {/* Post Image */}
      <img
        src={post.imageUrl}
        alt={post.animalName}
        className="w-full h-48 object-cover"
      />

      {/* Post Content */}
      <div className="flex-1 p-4 space-y-3 flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-xl font-semibold">{post.animalName}</h3>
            {post.centerName && subscriptionType === "individual" && (
              <p className="text-sm text-muted-foreground">{post.centerName}</p>
            )}
          </div>

          <span
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold ${getStatusColor(
              post.status
            )}`}
          >
            {getStatusIcon(post.status)}
            {getStatusLabel(post.status)}
          </span>
        </div>

        {/* Contact Details */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{post.reporterName}</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Phone className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{post.phoneNumber}</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <MapPin className="h-4 w-4 text-muted-foreground" />
            <span>{post.location}</span>
          </div>
        </div>

        {/* Notes and Alerts */}
        {(post.notes || post.hasMedicalNeed || post.transportNeeded) && (
          <div className="space-y-2">
            {post.notes && (
              <p className="text-sm text-muted-foreground italic line-clamp-2">
                {post.notes}
              </p>
            )}
            {post.hasMedicalNeed && (
              <div className="flex items-center gap-2 text-sm text-red-600">
                <AlertCircle className="h-4 w-4" />
                <span className="font-medium">
                  Needs immediate medical attention
                </span>
              </div>
            )}
            {post.transportNeeded && post.transportDestination && (
              <div className="flex items-center gap-2 text-sm text-bramble-purple">
                <Car className="h-4 w-4" />
                <span className="font-medium">
                  Transport needed to {post.transportDestination}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        {isInteractable && post.status !== "done" && (
          <div className="flex gap-2 pt-2">
            {post.status === "active" && (
              <fetcher.Form method="post">
                <input type="hidden" name="intent" value="updateStatus" />
                <input type="hidden" name="postId" value={post.id} />
                <input type="hidden" name="status" value="calling" />
                <Button
                  type="submit"
                  size="sm"
                  onClick={(e) => e.stopPropagation()}
                  className="bg-bramble-foreground hover:bg-[#3a5530]"
                >
                  <Phone className="h-4 w-4 mr-2" />
                  Mark as Called
                </Button>
              </fetcher.Form>
            )}

            {post.status === "calling" &&
              (post.transportNeeded ? (
                <fetcher.Form method="post">
                  <input type="hidden" name="intent" value="updateStatus" />
                  <input type="hidden" name="postId" value={post.id} />
                  <input type="hidden" name="status" value="transporting" />
                  <Button
                    type="submit"
                    size="sm"
                    onClick={(e) => e.stopPropagation()}
                    className="bg-bramble-purple hover:bg-bramble-purple-dark"
                  >
                    <Car className="h-4 w-4 mr-2" />
                    Mark as Transporting
                  </Button>
                </fetcher.Form>
              ) : (
                <fetcher.Form method="post">
                  <input type="hidden" name="intent" value="updateStatus" />
                  <input type="hidden" name="postId" value={post.id} />
                  <input type="hidden" name="status" value="done" />
                  <Button
                    type="submit"
                    size="sm"
                    onClick={(e) => e.stopPropagation()}
                    className="bg-bramble-mauve hover:bg-bramble-mauve-dark"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Mark as In Care
                  </Button>
                </fetcher.Form>
              ))}

            {post.status === "transporting" && (
              <fetcher.Form method="post">
                <input type="hidden" name="intent" value="updateStatus" />
                <input type="hidden" name="postId" value={post.id} />
                <input type="hidden" name="status" value="done" />
                <Button
                  type="submit"
                  size="sm"
                  onClick={(e) => e.stopPropagation()}
                  className="bg-bramble-mauve hover:bg-bramble-mauve-dark"
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Mark as In Care
                </Button>
              </fetcher.Form>
            )}
          </div>
        )}

        {/* Timestamp */}
        <p className="text-xs text-muted-foreground text-right mt-auto">
          {post.statusUpdatedAt
            ? `Updated ${new Date(post.statusUpdatedAt).toLocaleDateString()}`
            : `Created ${new Date(post.createdAt).toLocaleDateString()}`}
        </p>
      </div>
    </div>
  );
}
