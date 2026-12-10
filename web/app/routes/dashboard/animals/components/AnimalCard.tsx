import { Calendar, MapPin, FileText } from "lucide-react";
import type { Animal } from "~/types/database";
import {
  getStatusBgColor,
  getStatusColor,
  getStatusText,
} from "~/utils/getStatusStyles";
import { formatDate } from "~/utils/dateUtils";

interface AnimalCardProps {
  animal: Animal;
}

export function AnimalCard({ animal }: AnimalCardProps) {
  return (
    <div className="border rounded-lg bg-card p-6">
      <div className="flex gap-6">
        {/* Square Image */}
        {animal.photoUrl ? (
          <div className="w-80 h-80 shrink-0 bg-muted rounded-lg overflow-hidden">
            <img
              src={animal.photoUrl}
              alt={animal.name}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="w-80 h-80 shrink-0 bg-muted rounded-lg flex items-center justify-center">
            <FileText className="h-16 w-16 text-muted-foreground" />
          </div>
        )}

        {/* Details */}
        <div className="flex-1 space-y-4">
          {/* Name and Status */}
          <div className="flex flex-col items-start gap-2 sm:flex-row sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold">{animal.name}</h1>
              <p className="text-xl text-muted-foreground">{animal.species}</p>
            </div>
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full ${getStatusBgColor(animal.status)}`}
              />
              <span
                className={`text-sm font-medium ${getStatusColor(animal.status)}`}
              >
                {getStatusText(animal.status)}
              </span>
            </div>
          </div>

          {/* Location */}
          {animal.location && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{animal.location}</span>
            </div>
          )}

          {/* Medical Notes */}
          {animal.medicalNotes && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-muted-foreground">
                <FileText className="h-4 w-4" />
                <span className="font-medium">Medical Notes:</span>
              </div>
              <p className="text-sm leading-relaxed pl-6">
                {animal.medicalNotes}
              </p>
            </div>
          )}

          {/* Created Date */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground pt-2 border-t">
            <Calendar className="h-4 w-4" />
            <span>Added {formatDate(animal.createdAt)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
