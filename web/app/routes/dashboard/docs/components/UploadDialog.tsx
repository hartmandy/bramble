import { useState } from "react";
import { useFetcher } from "react-router";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/components/ui/dialog";
import { FileText, Image as ImageIcon, Upload } from "lucide-react";
import { formatFileSize } from "./DocumentCard";

interface UploadDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadDialog({ isOpen, onOpenChange }: UploadDialogProps) {
  const fetcher = useFetcher();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");

  const isSubmitting = fetcher.state !== "idle";

  // Close dialog on success and reset form
  if (fetcher.data?.success && isOpen) {
    onOpenChange(false);
    setSelectedFile(null);
    setTitle("");
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert("File size must be less than 10MB");
        return;
      }

      // Check file type
      const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
      ];
      if (!allowedTypes.includes(file.type)) {
        alert("Only PDF and image files (JPEG, PNG, WebP) are allowed");
        return;
      }

      setSelectedFile(file);
      // Auto-fill title from filename if empty
      if (!title) {
        const nameWithoutExt = file.name.replace(/\.[^/.]+$/, "");
        setTitle(nameWithoutExt);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!selectedFile || !title.trim()) {
      alert("Please fill in all required fields");
      return;
    }

    // Convert file to base64 for server-side upload
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;

      fetcher.submit(
        {
          intent: "upload",
          title: title.trim(),
          fileName: selectedFile.name,
          fileType: selectedFile.type,
          fileSize: selectedFile.size.toString(),
          fileData: base64,
        },
        { method: "POST" }
      );
    };
    reader.readAsDataURL(selectedFile);
  };

  const resetForm = () => {
    setSelectedFile(null);
    setTitle("");
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      onOpenChange(open);
      if (!open) resetForm();
    }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Upload Document</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="title">
              Document Title <span className="text-destructive">*</span>
            </Label>
            <Input
              id="title"
              placeholder="e.g., Care Guidelines, Safety Protocol"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
            />
          </div>

          <div>
            <Label htmlFor="file">
              File <span className="text-destructive">*</span>
            </Label>
            <div className="mt-2">
              {selectedFile ? (
                <div className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-bramble-foreground/20 flex items-center justify-center">
                      {selectedFile.type === "application/pdf" ? (
                        <FileText className="h-5 w-5 text-bramble-foreground" />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-bramble-foreground" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {selectedFile.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatFileSize(selectedFile.size)}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedFile(null)}
                  >
                    Remove File
                  </Button>
                </div>
              ) : (
                <label
                  htmlFor="file"
                  className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                >
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <Upload className="h-8 w-8 text-muted-foreground mb-2" />
                    <p className="mb-1 text-sm text-muted-foreground">
                      <span className="font-semibold">Click to upload</span>{" "}
                      or drag and drop
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PDF or images (MAX. 10MB)
                    </p>
                  </div>
                  <input
                    id="file"
                    type="file"
                    className="hidden"
                    accept=".pdf,image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleFileChange}
                  />
                </label>
              )}
            </div>
          </div>

          {fetcher.data?.error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg">
              {fetcher.data.error}
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onOpenChange(false);
                resetForm();
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !selectedFile || !title.trim()}
            >
              {isSubmitting ? "Uploading..." : "Upload Document"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
