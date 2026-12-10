import type { Animal, CenterAnimal } from "~/types/database";
import { AnimalRow } from "./AnimalRow";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";

interface AnimalsTableProps {
  animals: (Animal | CenterAnimal)[];
  type: "personal" | "center";
  userId: string;
  emptyMessage: string;
}

export function AnimalsTable({ animals, type, userId, emptyMessage }: AnimalsTableProps) {
  if (animals.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        {emptyMessage}
      </div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead className="hidden sm:table-cell">Species</TableHead>
          <TableHead className="hidden md:table-cell">Location</TableHead>
          <TableHead className="w-12">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {animals.map((animal) => (
          <AnimalRow key={animal.id} animal={animal} type={type} userId={userId} />
        ))}
      </TableBody>
    </Table>
  );
}
