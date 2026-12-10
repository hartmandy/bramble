import { useState } from "react";
import { useNavigate } from "react-router";
import {
  MoreVertical,
  Download,
  FileText,
  CheckCircle,
  ArrowRight,
  XCircle,
  Trash2,
  Archive,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { ArchiveConfirmDialog } from "./ArchiveConfirmDialog";
import { StatusUpdateDialog } from "./StatusUpdateDialog";
import type { Animal, CenterAnimal, AnimalLog, CenterAnimalLog } from "~/types/database";
import { exportToCSV } from "~/utils/generateCSVcontent";
import { generateAnimalPDF } from "~/utils/generatePDF";
import { getStatusText } from "~/utils/getStatusStyles";

interface AnimalActionsMenuProps {
  animal: Animal | CenterAnimal;
  getLogs: () => Promise<AnimalLog[] | CenterAnimalLog[]>;
  onDelete: () => Promise<void>;
  onArchive: (keepPhotos: boolean) => Promise<void>;
  onUpdateStatusAndArchive: (status: "released" | "transferred" | "deceased", keepPhotos: boolean) => Promise<void>;
}

export function AnimalActionsMenu({
  animal,
  getLogs,
  onDelete,
  onArchive,
  onUpdateStatusAndArchive,
}: AnimalActionsMenuProps) {
  const navigate = useNavigate();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [pendingStatus, setPendingStatus] = useState<
    "released" | "transferred" | "deceased" | "delete" | "archive" | null
  >(null);

  const handleExportCSV = async () => {
    const logs = await getLogs();
    exportToCSV(logs, animal.name);
  };

  const handleExportPDF = async () => {
    const logs = await getLogs();
    const isCenterAnimal = 'centerId' in animal;
    generateAnimalPDF({ animal, logs, isCenterAnimal });
  };

  const handleStatusUpdate = (
    status: "released" | "transferred" | "deceased"
  ) => {
    setPendingStatus(status);
    setStatusDialogOpen(true);
  };

  const handleArchive = () => {
    setPendingStatus("archive");
    setArchiveDialogOpen(true);
  };

  const handleDelete = () => {
    setPendingStatus("delete");
    setDeleteDialogOpen(true);
  };

  const handleCancelDelete = () => {
    setDeleteDialogOpen(false);
    setPendingStatus(null);
  };

  const handleCancelArchive = () => {
    setArchiveDialogOpen(false);
    setPendingStatus(null);
  };

  const handleCancelStatus = () => {
    setStatusDialogOpen(false);
    setPendingStatus(null);
  };

  // Status dialog handlers
  const handleStatusArchive = () => {
    setStatusDialogOpen(false);
    setArchiveDialogOpen(true);
  };

  const handleStatusExportCSVAndDelete = async () => {
    setStatusDialogOpen(false);
    const logs = await getLogs();
    exportToCSV(logs, animal.name);

    if (pendingStatus && pendingStatus !== "delete" && pendingStatus !== "archive") {
      await onUpdateStatusAndArchive(pendingStatus, false);
    }

    await onDelete();
    navigate("/dashboard");
  };

  const handleStatusExportPDFAndDelete = async () => {
    setStatusDialogOpen(false);
    const logs = await getLogs();
    const isCenterAnimal = 'centerId' in animal;
    generateAnimalPDF({ animal, logs, isCenterAnimal });

    // Wait a moment for the PDF to generate
    await new Promise(resolve => setTimeout(resolve, 1000));

    if (pendingStatus && pendingStatus !== "delete" && pendingStatus !== "archive") {
      await onUpdateStatusAndArchive(pendingStatus, false);
    }

    await onDelete();
    navigate("/dashboard");
  };

  const handleStatusJustMark = async () => {
    setStatusDialogOpen(false);

    if (pendingStatus && pendingStatus !== "delete" && pendingStatus !== "archive") {
      // Just update the status without archiving or deleting
      await onUpdateStatusAndArchive(pendingStatus, true);

      // Show appropriate message
      if (pendingStatus === "deceased") {
        setTimeout(() => {
          alert(
            "Our Condolences 💙\n\nWe know you've done everything you could. Sometimes despite our best efforts and biggest hearts, we can't save them all. Your dedication to wildlife care makes a difference, and this little one was lucky to have you. Take care of yourself."
          );
        }, 500);
      } else if (pendingStatus === "released") {
        alert(
          `Success! 🎉\n\n${animal.name} has been marked as released! Your care helped this animal return to the wild. That's a job well done!`
        );
      } else {
        alert(`${animal.name} has been marked as ${getStatusText(pendingStatus).toLowerCase()}.`);
      }

      // Don't navigate away, just refresh the page
      window.location.reload();
    }

    setPendingStatus(null);
  };

  const handleExportAndDelete = async () => {
    const logs = await getLogs();
    exportToCSV(logs, animal.name);
    await performDelete();
  };

  const handleDeleteOnly = async () => {
    await performDelete();
  };

  const performDelete = async () => {
    setDeleteDialogOpen(false);
    await onDelete();
    setPendingStatus(null);
    navigate("/dashboard");
  };

  const handleArchiveWithPhotos = async () => {
    setArchiveDialogOpen(false);

    if (pendingStatus === "archive") {
      // Direct archive without status change
      await onArchive(true);
      alert(`${animal.name} has been archived with photos.`);
    } else if (pendingStatus) {
      // Status change + archive
      await onUpdateStatusAndArchive(pendingStatus as "released" | "transferred" | "deceased", true);

      // Show appropriate message based on status
      if (pendingStatus === "deceased") {
        setTimeout(() => {
          alert(
            "Our Condolences 💙\n\nWe know you've done everything you could. Sometimes despite our best efforts and biggest hearts, we can't save them all. Your dedication to wildlife care makes a difference, and this little one was lucky to have you. Take care of yourself."
          );
        }, 500);
      } else if (pendingStatus === "released") {
        alert(
          `Success! 🎉\n\n${animal.name} has been released and archived! Your care helped this animal return to the wild. That's a job well done!`
        );
      } else {
        alert(`${animal.name} has been marked as ${getStatusText(pendingStatus).toLowerCase()} and archived.`);
      }
    }

    setPendingStatus(null);
    navigate("/dashboard");
  };

  const handleArchiveWithoutPhotos = async () => {
    setArchiveDialogOpen(false);

    if (pendingStatus === "archive") {
      // Direct archive without status change
      await onArchive(false);
      alert(`${animal.name} has been archived without photos.`);
    } else if (pendingStatus) {
      // Status change + archive
      await onUpdateStatusAndArchive(pendingStatus as "released" | "transferred" | "deceased", false);

      // Show appropriate message based on status
      if (pendingStatus === "deceased") {
        setTimeout(() => {
          alert(
            "Our Condolences 💙\n\nWe know you've done everything you could. Sometimes despite our best efforts and biggest hearts, we can't save them all. Your dedication to wildlife care makes a difference, and this little one was lucky to have you. Take care of yourself."
          );
        }, 500);
      } else if (pendingStatus === "released") {
        alert(
          `Success! 🎉\n\n${animal.name} has been released and archived! Your care helped this animal return to the wild. That's a job well done!`
        );
      } else {
        alert(`${animal.name} has been marked as ${getStatusText(pendingStatus).toLowerCase()} and archived.`);
      }
    }

    setPendingStatus(null);
    navigate("/dashboard");
  };

  const getDeleteDialogDescription = () => {
    return `Are you sure you want to delete ${animal.name}? This will permanently remove the animal and all care logs from the database.`;
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <>
            <DropdownMenuItem onClick={handleExportCSV}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportPDF}>
              <FileText className="h-4 w-4 mr-2" />
              Export PDF
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
          <DropdownMenuItem onClick={() => handleStatusUpdate("released")}>
            <CheckCircle className="h-4 w-4 mr-2" />
            Mark as Released
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleStatusUpdate("transferred")}>
            <ArrowRight className="h-4 w-4 mr-2" />
            Mark as Transferred
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleStatusUpdate("deceased")}>
            <XCircle className="h-4 w-4 mr-2" />
            Mark as Deceased
          </DropdownMenuItem>
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleArchive}>
              <Archive className="h-4 w-4 mr-2" />
              Archive Animal
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete Animal
            </DropdownMenuItem>
          </>
        </DropdownMenuContent>
      </DropdownMenu>

      <DeleteConfirmDialog
        isOpen={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete Animal"
        description={getDeleteDialogDescription()}
        onCancel={handleCancelDelete}
        onExportAndDelete={handleExportAndDelete}
        onDelete={handleDeleteOnly}
      />

      <ArchiveConfirmDialog
        isOpen={archiveDialogOpen}
        onOpenChange={setArchiveDialogOpen}
        animalName={animal.name}
        onCancel={handleCancelArchive}
        onArchiveWithPhotos={handleArchiveWithPhotos}
        onArchiveWithoutPhotos={handleArchiveWithoutPhotos}
      />

      {pendingStatus && pendingStatus !== "delete" && pendingStatus !== "archive" && (
        <StatusUpdateDialog
          isOpen={statusDialogOpen}
          onOpenChange={setStatusDialogOpen}
          animalName={animal.name}
          status={pendingStatus}
          onArchive={handleStatusArchive}
          onExportCSVAndDelete={handleStatusExportCSVAndDelete}
          onExportPDFAndDelete={handleStatusExportPDFAndDelete}
          onJustMark={handleStatusJustMark}
          onCancel={handleCancelStatus}
        />
      )}
    </>
  );
}
