import { User, Phone, MapPin } from "lucide-react";
import { cn } from "~/lib/utils";

interface ContactInfoProps {
  name?: string;
  phone?: string;
  location?: string;
  size?: "sm" | "md";
  className?: string;
}

export function ContactInfo({
  name,
  phone,
  location,
  size = "md",
  className,
}: ContactInfoProps) {
  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";
  const textSize = size === "sm" ? "text-sm" : "text-lg";
  const spacing = size === "sm" ? "space-y-2" : "space-y-3";
  const gap = size === "sm" ? "gap-2" : "gap-3";

  return (
    <div className={cn(spacing, className)}>
      {name && (
        <div className={cn("flex items-center", gap)}>
          <User className={cn(iconSize, "text-muted-foreground")} />
          <span className="font-medium">{name}</span>
        </div>
      )}

      {phone && (
        <div className={cn("flex items-center", gap)}>
          <Phone className={cn(iconSize, "text-muted-foreground")} />
          <span className={cn("font-medium", textSize)}>{phone}</span>
        </div>
      )}

      {location && (
        <div className={cn("flex items-center", gap)}>
          <MapPin className={cn(iconSize, "text-muted-foreground")} />
          <span className={textSize}>{location}</span>
        </div>
      )}
    </div>
  );
}
