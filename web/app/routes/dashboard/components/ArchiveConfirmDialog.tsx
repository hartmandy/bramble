import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";

interface ArchiveConfirmDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  animalName: string;
  onCancel: () => void;
  onArchiveWithPhotos: () => Promise<void>;
  onArchiveWithoutPhotos: () => Promise<void>;
}

export function ArchiveConfirmDialog({
  isOpen,
  onOpenChange,
  animalName,
  onCancel,
  onArchiveWithPhotos,
  onArchiveWithoutPhotos,
}: ArchiveConfirmDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Archive Animal</DialogTitle>
          <DialogDescription>
            Archive {animalName}? This will remove them from your active animals list but preserve all records for future reference.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col sm:flex-col gap-2">
          <Button
            type="button"
            variant="default"
            onClick={(e) => {
              e.preventDefault();
              onArchiveWithPhotos();
            }}
            className="w-full"
          >
            Keep Photos & Archive
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={(e) => {
              e.preventDefault();
              onArchiveWithoutPhotos();
            }}
            className="w-full"
          >
            Delete Photos & Archive
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={(e) => {
              e.preventDefault();
              onCancel();
            }}
            className="w-full"
          >
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
