import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Archive, Download, FileText, CheckCircle } from "lucide-react";

interface StatusUpdateDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  animalName: string;
  status: "released" | "transferred" | "deceased";
  onArchive: () => void;
  onExportCSVAndDelete: () => void;
  onExportPDFAndDelete: () => void;
  onJustMark: () => void;
  onCancel: () => void;
}

export function StatusUpdateDialog({
  isOpen,
  onOpenChange,
  animalName,
  status,
  onArchive,
  onExportCSVAndDelete,
  onExportPDFAndDelete,
  onJustMark,
  onCancel,
}: StatusUpdateDialogProps) {
  const getStatusText = () => {
    switch (status) {
      case "released":
        return "Released";
      case "transferred":
        return "Transferred";
      case "deceased":
        return "Deceased";
      default:
        return status;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mark as {getStatusText()}</DialogTitle>
          <DialogDescription>
            What would you like to do with {animalName}?
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Button
            onClick={onArchive}
            variant="outline"
            className="w-full justify-start"
          >
            <Archive className="h-4 w-4 mr-2" />
            Archive (keep in records)
          </Button>

          <Button
            onClick={onExportCSVAndDelete}
            variant="outline"
            className="w-full justify-start"
          >
            <Download className="h-4 w-4 mr-2" />
            Download CSV & Delete
          </Button>

          <Button
            onClick={onExportPDFAndDelete}
            variant="outline"
            className="w-full justify-start"
          >
            <FileText className="h-4 w-4 mr-2" />
            Download PDF & Delete
          </Button>

          <Button
            onClick={onJustMark}
            variant="outline"
            className="w-full justify-start"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Just Mark as {getStatusText()}
          </Button>
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
