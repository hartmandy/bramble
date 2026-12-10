import { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import {
  FileText,
  Image as ImageIcon,
  Download,
  Share2,
  Trash2,
  Eye,
} from "lucide-react";
import type { CenterDocument } from "~/types/database";

interface DocumentCardProps {
  document: CenterDocument;
  isAdmin: boolean;
  onView: (document: CenterDocument) => void;
}

export function formatFileSize(bytes: number) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

export function getFileIcon(fileType: string) {
  return fileType === "pdf" ? FileText : ImageIcon;
}

export function DocumentCard({ document, isAdmin, onView }: DocumentCardProps) {
  const fetcher = useFetcher();
  const Icon = getFileIcon(document.fileType);

  const handleDownload = () => {
    window.open(document.fileUrl, "_blank");
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: document.title,
          text: `Check out this document: ${document.title}`,
          url: document.fileUrl,
        });
      } catch (error) {
        console.error("Error sharing:", error);
      }
    } else {
      navigator.clipboard.writeText(document.fileUrl);
      alert("Link copied to clipboard!");
    }
  };

  return (
    <div className="border rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow">
      <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-4">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-bramble-foreground/20 flex items-center justify-center shrink-0">
            <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-bramble-foreground" />
          </div>

          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-base sm:text-lg mb-1">{document.title}</h3>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {document.fileName} • {formatFileSize(document.fileSize)}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground">
              By {document.uploadedByName} • {new Date(document.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-2 ml-13 sm:ml-0">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3"
            onClick={() => onView(document)}
          >
            <Eye className="h-4 w-4" />
            <span className="hidden sm:inline sm:ml-2">View</span>
          </Button>

          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3"
            onClick={handleDownload}
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline sm:ml-2">Download</span>
          </Button>

          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 sm:h-9 sm:w-auto sm:px-3"
            onClick={handleShare}
          >
            <Share2 className="h-4 w-4" />
            <span className="hidden sm:inline sm:ml-2">Share</span>
          </Button>

          {isAdmin && (
            <fetcher.Form method="post">
              <input type="hidden" name="intent" value="delete" />
              <input type="hidden" name="documentId" value={document.id} />
              <Button
                type="submit"
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={(e) => {
                  if (!confirm(`Are you sure you want to delete "${document.title}"?`)) {
                    e.preventDefault();
                  }
                }}
              >
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </fetcher.Form>
          )}
        </div>
      </div>
    </div>
  );
}
