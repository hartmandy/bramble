import { useState, useEffect } from "react";
import type { Route } from "./+types/_index";
import { useAuth } from "~/contexts/AuthContext";
import { redirect, useLoaderData, useSearchParams } from "react-router";
import type { Animal, CenterAnimal } from "~/types/database";
import { getUserFromSession } from "~/utils/session.server";
import {
  getAnimals,
  getCenterAnimals,
  getUser,
  createAnimal,
  createCenterAnimal,
  updateAnimal,
  updateCenterAnimal,
} from "~/services/database.server";
import {
  getArchivedAnimals,
  getArchivedCenterAnimals,
} from "~/services/database";
import { AnimalsHeader } from "./components/AnimalsHeader";
import { AnimalsTable } from "./components/AnimalsTable";
import { AnimalFormDialog } from "./components/AnimalFormDialog";
import PageHeader from "./components/PageHeader";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Animals in Care - Bramble" },
    { name: "description", content: "Manage your animals in care" },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }
  const user = await getUser(sessionUser.uid);
  if (!user) {
    throw redirect("/login");
  }
  const url = new URL(request.url);
  // Center experience disabled for individual-only launch — force personal tab.
  // Original: const tab = url.searchParams.get("tab") || "personal";
  const tab = "personal";

  // Only fetch active animals on initial load - archived will be fetched client-side when needed
  const [personalAnimals, centerAnimals] = await Promise.all([
    getAnimals(user.id),
    user.centerId ? getCenterAnimals(user.centerId) : Promise.resolve([]),
  ]);

  return {
    personalAnimals,
    centerAnimals,
    userId: user.id,
    centerId: user.centerId,
    activeTab: tab as "personal" | "center",
  };
}

export async function action({ request }: Route.ActionArgs) {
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
  const animalType = formData.get("animalType") as "personal" | "center";

  // Build animal data object, only including non-empty fields
  const name = (formData.get("name") as string)?.trim();
  const species = (formData.get("species") as string)?.trim();
  const category = (formData.get("category") as string)?.trim();
  const speciesDetail = (formData.get("speciesDetail") as string)?.trim();
  const medicationNeeded = (formData.get("medicationNeeded") as string)?.trim();
  const location = (formData.get("location") as string)?.trim();
  const medicalNotes = (formData.get("medicalNotes") as string)?.trim();
  const photoUrl = formData.get("photoUrl") as string;

  // Base data for both personal and center animals
  const baseData = {
    name,
    species,
    ...(category && { category }),
    ...(speciesDetail && { speciesDetail }),
    ...(medicationNeeded && { medicationNeeded }),
    ...(location && { location }),
    ...(photoUrl && { photoUrl }),
  };

  try {
    if (intent === "create") {
      if (animalType === "personal") {
        await createAnimal({
          ...baseData,
          ...(medicalNotes && { medicalNotes }),
          userId: user.id,
          status: "in_care",
        });
      } else if (animalType === "center" && user.centerId) {
        await createCenterAnimal({
          ...baseData,
          centerId: user.centerId,
          status: "in_care",
        });
      }
      return { success: true };
    }

    if (intent === "update") {
      const animalId = formData.get("animalId") as string;
      if (animalType === "personal") {
        await updateAnimal(animalId, {
          ...baseData,
          ...(medicalNotes && { medicalNotes }),
        });
      } else {
        await updateCenterAnimal(animalId, baseData);
      }
      return { success: true };
    }

    return { error: "Invalid intent" };
  } catch (error: any) {
    return { error: error.message || "Failed to save animal" };
  }
}

type AnimalType = "personal" | "center";

export default function AnimalsInCare() {
  const { permissions } = useAuth();
  const {
    personalAnimals,
    centerAnimals,
    activeTab,
    userId,
    centerId
  } = useLoaderData<typeof loader>();
  const [searchParams, setSearchParams] = useSearchParams();

  // Archive filter - use local state instead of URL params for instant switching
  const [archiveFilter, setArchiveFilter] = useState<"active" | "archived" | "all">("active");

  // Lazy-loaded archived animals
  const [archivedPersonalAnimals, setArchivedPersonalAnimals] = useState<Animal[]>([]);
  const [archivedCenterAnimals, setArchivedCenterAnimals] = useState<CenterAnimal[]>([]);
  const [isLoadingArchived, setIsLoadingArchived] = useState(false);

  // Dialog
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAnimal, setEditingAnimal] = useState<
    Animal | CenterAnimal | null
  >(null);

  const openAddDialog = () => {
    setEditingAnimal(null);
    setIsDialogOpen(true);
  };

  // Search - use local state for instant filtering without URL updates
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
  };

  // Tabs
  const showCenterTab = permissions?.canAccessCenterCare;

  const handleTabChange = (tab: AnimalType) => {
    setSearchParams((prev) => {
      prev.set("tab", tab);
      return prev;
    });
  };

  // Lazy load archived animals when filter changes to archived or all
  useEffect(() => {
    const loadArchivedAnimals = async () => {
      if (archiveFilter !== "active" && archivedPersonalAnimals.length === 0 && !isLoadingArchived) {
        setIsLoadingArchived(true);
        try {
          const [personal, center] = await Promise.all([
            getArchivedAnimals(userId),
            centerId ? getArchivedCenterAnimals(centerId) : Promise.resolve([]),
          ]);
          setArchivedPersonalAnimals(personal);
          setArchivedCenterAnimals(center);
        } catch (error) {
          console.error("Error loading archived animals:", error);
        } finally {
          setIsLoadingArchived(false);
        }
      }
    };

    loadArchivedAnimals();
  }, [archiveFilter, userId, centerId, archivedPersonalAnimals.length, isLoadingArchived]);

  // Archive filter - instant switching without URL params
  const handleArchiveFilterChange = (filter: "active" | "archived" | "all") => {
    setArchiveFilter(filter);
  };

  // Get animals based on archive filter
  const getFilteredAnimalsByArchive = () => {
    const activeAnimals = activeTab === "personal" ? personalAnimals : centerAnimals;
    const archived = activeTab === "personal" ? archivedPersonalAnimals : archivedCenterAnimals;

    if (archiveFilter === "active") {
      return activeAnimals;
    } else if (archiveFilter === "archived") {
      return archived;
    } else {
      // "all" - combine both active and archived
      return [...activeAnimals, ...archived];
    }
  };

  const animals = getFilteredAnimalsByArchive();
  const filteredAnimals = animals.filter(
    (animal) =>
      animal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      animal.species.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Animals in Care" />

      <AnimalsHeader
        activeTab={activeTab}
        onTabChange={handleTabChange}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onAddClick={openAddDialog}
        archiveFilter={archiveFilter}
        onArchiveFilterChange={handleArchiveFilterChange}
        hasCenterAccess={!!centerId}
      />

      <div className="border rounded-lg overflow-hidden">
        <AnimalsTable
          animals={filteredAnimals}
          type={activeTab}
          userId={userId}
          emptyMessage={
            searchQuery
              ? "No animals found"
              : "No animals yet. Click 'Add Animal' to get started."
          }
        />
      </div>

      <AnimalFormDialog
        isOpen={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        editingAnimal={editingAnimal}
        defaultAnimalType={activeTab}
        showCenterTab={showCenterTab ?? false}
      />
    </div>
  );
}
