import { useState } from "react";
import { useNavigate, useFetcher, redirect } from "react-router";
import type { Route } from "./+types/$id";
import { Button } from "~/components/ui/button";
import { ChevronLeft, Pencil } from "lucide-react";
import { AnimalActionsMenu } from "../components/AnimalActionsMenu";
import type { AnimalLog } from "~/types/database";
import { getUserFromSession } from "~/utils/session.server";
import {
  getAnimals,
  getArchivedAnimals,
  getAnimalLogs,
  updateAnimal,
  updateAnimal as updateAnimalStatus,
  deleteAnimal,
  archiveAnimal,
  getUser,
} from "~/services/database.server";
import { AnimalCard } from "./components/AnimalCard";
import { CarePlanCard } from "./components/CarePlanCard";
import { JuniperAdBanner } from "~/components/shared/JuniperAdBanner";
import { CareLogsTable } from "./components/CareLogsTable";
import { EditAnimalDialog } from "./components/EditAnimalDialog";

export function meta({ data }: Route.MetaArgs) {
  const animalName = data?.animal?.name || "Animal";
  return [
    { title: `${animalName} - Bramble` },
    { name: "description", content: `View ${animalName} details and care logs` },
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

  // Check both active and archived animals
  const animals = await getAnimals(user.id);
  let animal = animals.find((a) => a.id === params.id);

  // If not found in active animals, check archived
  if (!animal) {
    const archivedAnimals = await getArchivedAnimals(user.id);
    animal = archivedAnimals.find((a) => a.id === params.id);
  }

  if (!animal) {
    throw redirect("/dashboard");
  }

  const logs = await getAnimalLogs(animal.id, user.id);

  return {
    animal,
    logs,
    userId: user.id,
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

  if (intent === "update") {
    const name = (formData.get("name") as string)?.trim();
    const species = (formData.get("species") as string)?.trim();
    const location = (formData.get("location") as string)?.trim();
    const medicalNotes = (formData.get("medicalNotes") as string)?.trim();
    const carePlan = (formData.get("carePlan") as string)?.trim();
    const animalId = (formData.get("animalId") as string)?.trim();
    const medicationNeeded = (formData.get("medicationNeeded") as string)?.trim();
    const photoUrl = formData.get("photoUrl") as string;

    if (!name || !species) {
      return { error: "Name and species are required" };
    }

    try {
      await updateAnimal(params.id!, {
        name,
        species,
        ...(location && { location }),
        ...(medicalNotes && { medicalNotes }),
        ...(carePlan && { carePlan }),
        ...(animalId && { animalId }),
        ...(medicationNeeded && { medicationNeeded }),
        ...(photoUrl && { photoUrl }),
      });

      return { success: true };
    } catch (error: any) {
      return { error: error.message || "Failed to update animal" };
    }
  }

  if (intent === "delete") {
    try {
      await deleteAnimal(params.id!);
      throw redirect("/dashboard");
    } catch (error: any) {
      if (error instanceof Response) {
        throw error;
      }
      return { error: error.message || "Failed to delete animal" };
    }
  }

  if (intent === "archive") {
    const keepPhotos = formData.get("keepPhotos") === "true";
    try {
      await archiveAnimal(params.id!, user.id, keepPhotos);
      throw redirect("/dashboard");
    } catch (error: any) {
      if (error instanceof Response) {
        throw error;
      }
      return { error: error.message || "Failed to archive animal" };
    }
  }

  if (intent === "updateStatusAndArchive") {
    const status = formData.get("status") as "released" | "transferred" | "deceased";
    const keepPhotos = formData.get("keepPhotos") === "true";
    try {
      // First update the status
      await updateAnimalStatus(params.id!, { status });
      // Then archive
      await archiveAnimal(params.id!, user.id, keepPhotos);
      throw redirect("/dashboard");
    } catch (error: any) {
      if (error instanceof Response) {
        throw error;
      }
      return { error: error.message || "Failed to update status and archive animal" };
    }
  }

  return { error: "Invalid intent" };
}

export default function AnimalDetailPage({ loaderData }: Route.ComponentProps) {
  const { animal, logs } = loaderData;
  const navigate = useNavigate();
  const fetcher = useFetcher();
  const deleteFetcher = useFetcher();
  const archiveFetcher = useFetcher();
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  // Close dialog on success
  if (fetcher.data?.success && isEditDialogOpen) {
    setIsEditDialogOpen(false);
  }

  const handleDeleteAnimal = async () => {
    deleteFetcher.submit(
      { intent: "delete" },
      { method: "post" }
    );
  };

  const handleArchiveAnimal = async (keepPhotos: boolean) => {
    archiveFetcher.submit(
      { intent: "archive", keepPhotos: keepPhotos.toString() },
      { method: "post" }
    );
  };

  const handleUpdateStatusAndArchive = async (
    status: "released" | "transferred" | "deceased",
    keepPhotos: boolean
  ) => {
    archiveFetcher.submit(
      { intent: "updateStatusAndArchive", status, keepPhotos: keepPhotos.toString() },
      { method: "post" }
    );
  };

  const handleGetLogs = async (): Promise<AnimalLog[]> => {
    return logs;
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate("/dashboard")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
          <span>Back to Animals</span>
        </button>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setIsEditDialogOpen(true)}
            variant="outline"
            size="sm"
          >
            <Pencil className="h-4 w-4" />
            Edit Details
          </Button>
          <AnimalActionsMenu
            animal={animal}
            getLogs={handleGetLogs}
            onDelete={handleDeleteAnimal}
            onArchive={handleArchiveAnimal}
            onUpdateStatusAndArchive={handleUpdateStatusAndArchive}
          />
        </div>
      </div>

      <AnimalCard animal={animal} />

      <CarePlanCard animal={animal} />

      <CareLogsTable logs={logs} animalId={animal.id} />

      <JuniperAdBanner species={animal.species} />

      <EditAnimalDialog
        isOpen={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        animal={animal}
        fetcher={fetcher}
      />
    </div>
  );
}
