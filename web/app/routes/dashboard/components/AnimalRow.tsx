import { useNavigate, useFetcher } from "react-router";
import type { Animal, CenterAnimal } from "~/types/database";
import { TableCell, TableRow } from "~/components/ui/table";
import { AnimalActionsMenu } from "./AnimalActionsMenu";
import { Loader2 } from "lucide-react";

interface AnimalRowProps {
  animal: Animal | CenterAnimal;
  type: "personal" | "center";
  userId?: string; // Kept for backwards compatibility but no longer used
}

export function AnimalRow({ animal, type }: AnimalRowProps) {
  const navigate = useNavigate();
  const deleteFetcher = useFetcher();

  const isDeleting = deleteFetcher.state !== "idle";

  const handleRowClick = () => {
    if (type === "personal") {
      navigate(`/dashboard/animals/${animal.id}`);
    } else {
      navigate(`/dashboard/center-animals/${animal.id}`);
    }
  };

  const handleGetLogs = async () => {
    try {
      const response = await fetch(`/api/get-animal-logs?animalId=${animal.id}&type=${type}`);
      if (!response.ok) {
        console.error("Failed to fetch logs:", response.statusText);
        return [];
      }
      const data = await response.json();
      if (data.error) {
        console.error("Error fetching logs:", data.error);
        return [];
      }
      // Convert ISO strings back to Date objects
      return data.logs.map((log: any) => ({
        ...log,
        date: new Date(log.date),
        time: new Date(log.time),
        createdAt: new Date(log.createdAt),
      }));
    } catch (error) {
      console.error("Error fetching logs:", error);
      return [];
    }
  };

  const handleDelete = async () => {
    const basePath = type === "personal" ? "/dashboard/animals" : "/dashboard/center-animals";
    deleteFetcher.submit(
      { intent: "delete" },
      { method: "post", action: `${basePath}/${animal.id}` }
    );
  };

  if (isDeleting) {
    return (
      <TableRow className="opacity-50">
        <TableCell colSpan={4}>
          <div className="flex items-center gap-3 py-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm text-muted-foreground">Deleting {animal.name}...</span>
          </div>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <TableRow className="cursor-pointer">
      <TableCell onClick={handleRowClick}>
        <div className="flex items-center gap-3">
          {animal.photoUrl && (
            <img
              src={animal.photoUrl}
              alt={animal.name}
              className="w-10 h-10 rounded-lg object-cover shrink-0"
            />
          )}
          <div className="min-w-0">
            <span className="font-medium block truncate">{animal.name}</span>
            <span className="text-sm text-muted-foreground sm:hidden block truncate">
              {animal.species}
            </span>
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden sm:table-cell text-muted-foreground" onClick={handleRowClick}>
        {animal.species}
      </TableCell>
      <TableCell className="hidden md:table-cell text-muted-foreground" onClick={handleRowClick}>
        {animal.location || "—"}
      </TableCell>
      <TableCell>
        <AnimalActionsMenu animal={animal} getLogs={handleGetLogs} onDelete={handleDelete} />
      </TableCell>
    </TableRow>
  );
}
