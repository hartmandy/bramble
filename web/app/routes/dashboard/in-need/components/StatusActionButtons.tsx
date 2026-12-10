import { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { Phone, Car, CheckCircle } from "lucide-react";
import type { FosterPost } from "~/types/database";

interface StatusActionButtonsProps {
  post: FosterPost;
}

export function StatusActionButtons({ post }: StatusActionButtonsProps) {
  const fetcher = useFetcher();

  if (post.status === "done") {
    return null;
  }

  return (
    <div className="space-y-2">
      <h2 className="text-xl font-semibold">Actions</h2>

      <div className="flex flex-wrap gap-3">
        {post.status === "active" && (
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="updateStatus" />
            <input type="hidden" name="status" value="calling" />
            <Button
              type="submit"
              className="bg-bramble hover:bg-bramble-foreground-dark"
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
              <input type="hidden" name="status" value="transporting" />
              <Button
                type="submit"
                className="bg-bramble-purple hover:bg-bramble-purple-dark"
              >
                <Car className="h-4 w-4 mr-2" />
                Mark as Transporting
              </Button>
            </fetcher.Form>
          ) : (
            <fetcher.Form method="post">
              <input type="hidden" name="intent" value="updateStatus" />
              <input type="hidden" name="status" value="done" />
              <Button
                type="submit"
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
            <input type="hidden" name="status" value="done" />
            <Button
              type="submit"
              className="bg-bramble-mauve hover:bg-bramble-mauve-dark"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Mark as In Care
            </Button>
          </fetcher.Form>
        )}
      </div>
    </div>
  );
}
