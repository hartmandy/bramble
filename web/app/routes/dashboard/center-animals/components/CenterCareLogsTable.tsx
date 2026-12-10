import { useNavigate } from "react-router";
import { FileText, Plus, Pencil } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import type { CenterAnimalLog } from "~/types/database";
import { formatDate, formatTime } from "~/utils/dateUtils";

interface CenterCareLogsTableProps {
  logs: CenterAnimalLog[];
  animalId: string;
}

export function CenterCareLogsTable({ logs, animalId }: CenterCareLogsTableProps) {
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Care Logs ({logs.length})</h2>
        <Button
          size="sm"
          onClick={() => navigate(`/dashboard/center-animals/${animalId}/log`)}
        >
          <Plus className="h-4 w-4" />
          Add Log
        </Button>
      </div>

      {logs.length === 0 ? (
        <div className="text-center py-12 border rounded-lg bg-muted/50">
          <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-lg font-semibold mb-2">No logs yet</p>
          <p className="text-sm text-muted-foreground">
            Add your first log entry to track this animal's care
          </p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="py-3 px-4">Date</TableHead>
                <TableHead className="py-3 px-4">Time</TableHead>
                <TableHead className="py-3 px-4">Weight</TableHead>
                <TableHead className="py-3 px-4">Feeding</TableHead>
                <TableHead className="py-3 px-4">Bathroom</TableHead>
                <TableHead className="py-3 px-4">Notes</TableHead>
                <TableHead className="py-3 px-4">By</TableHead>
                <TableHead className="w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map((log) => (
                <TableRow
                  key={log.id}
                  onClick={() =>
                    navigate(
                      `/dashboard/center-animals/${animalId}/log?logId=${log.id}`
                    )
                  }
                  className="cursor-pointer"
                >
                  <TableCell className="py-3 px-4 font-medium">
                    {formatDate(log.date)}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-muted-foreground">
                    {formatTime(log.time)}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-muted-foreground">
                    {log.weight > 0 ? `${log.weight}g` : "—"}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-muted-foreground">
                    {log.feedingAmount || "—"}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-muted-foreground">
                    {log.bathroomHabits || "—"}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-muted-foreground">
                    <span className="line-clamp-1">{log.notes || "—"}</span>
                  </TableCell>
                  <TableCell className="py-3 px-4 text-muted-foreground text-sm">
                    {log.userName || "—"}
                  </TableCell>
                  <TableCell className="py-3 px-4 text-right">
                    <Pencil className="h-4 w-4 text-muted-foreground inline" />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
