import { useState } from "react";
import { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { User, Trash2, Send } from "lucide-react";
import type { FosterComment } from "~/types/database";

interface CommentSectionProps {
  comments: FosterComment[];
  postId: string;
  centerId: string;
  userId: string;
}

export function CommentSection({ comments, postId, centerId, userId }: CommentSectionProps) {
  const fetcher = useFetcher();
  const [newComment, setNewComment] = useState("");

  const isSubmitting = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "addComment";

  // Clear comment on success
  if (fetcher.data?.success && fetcher.formData?.get("intent") === "addComment") {
    if (newComment) setNewComment("");
  }

  return (
    <div className="border rounded-lg p-6">
      <h2 className="text-xl font-semibold mb-4">
        Comments ({comments.length})
      </h2>

      {/* Comment Form */}
      <fetcher.Form method="post" className="mb-6" onSubmit={() => setNewComment("")}>
        <input type="hidden" name="intent" value="addComment" />
        <input type="hidden" name="postId" value={postId} />
        <input type="hidden" name="centerId" value={centerId} />
        <div className="flex gap-3">
          <Textarea
            name="text"
            placeholder="Add a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            rows={3}
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={isSubmitting || !newComment.trim()}
            className="self-end"
          >
            <Send className="h-4 w-4 mr-2" />
            {isSubmitting ? "Posting..." : "Post"}
          </Button>
        </div>
      </fetcher.Form>

      {/* Comments List */}
      {comments.length === 0 ? (
        <p className="text-muted-foreground text-center py-8">
          No comments yet. Be the first to comment!
        </p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="border-b pb-4 last:border-b-0 last:pb-0"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-semibold">{comment.userName}</span>
                  <span className="text-sm text-muted-foreground">
                    {new Date(comment.createdAt).toLocaleDateString()} at{" "}
                    {new Date(comment.createdAt).toLocaleTimeString()}
                  </span>
                </div>

                {userId === comment.userId && (
                  <fetcher.Form method="post">
                    <input type="hidden" name="intent" value="deleteComment" />
                    <input type="hidden" name="commentId" value={comment.id} />
                    <Button
                      type="submit"
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        if (!confirm("Are you sure you want to delete this comment?")) {
                          e.preventDefault();
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </fetcher.Form>
                )}
              </div>

              <p className="text-foreground ml-6">{comment.text}</p>

              {comment.imageUrl && (
                <img
                  src={comment.imageUrl}
                  alt="Comment attachment"
                  className="ml-6 mt-2 max-w-md rounded-lg border"
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
