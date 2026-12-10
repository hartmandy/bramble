import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "~/components/ui/dialog";
import type { CenterDocument } from "~/types/database";

interface ViewDialogProps {
  document: CenterDocument | null;
  onClose: () => void;
}

export function ViewDialog({ document, onClose }: ViewDialogProps) {
  return (
    <Dialog open={!!document} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-4xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle>{document?.title}</DialogTitle>
        </DialogHeader>

        <div className="overflow-auto max-h-[70vh]">
          {document?.fileType === "pdf" ? (
            <iframe
              src={document.fileUrl}
              className="w-full h-[70vh] border-0"
              title={document.title}
            />
          ) : (
            <img
              src={document?.fileUrl}
              alt={document?.title}
              className="w-full h-auto"
            />
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
