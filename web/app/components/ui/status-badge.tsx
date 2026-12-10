import type { LucideIcon } from "lucide-react";
import { cn } from "~/lib/utils";

interface StatusBadgeProps {
  icon?: LucideIcon;
  label: string;
  colorClass?: string;
  size?: "sm" | "md";
  className?: string;
}

export function StatusBadge({
  icon: Icon,
  label,
  colorClass = "bg-muted text-muted-foreground",
  size = "sm",
  className,
}: StatusBadgeProps) {
  const sizeStyles = {
    sm: "px-2 py-1 text-xs gap-1",
    md: "px-3 py-2 text-sm gap-2",
  };

  const iconSize = size === "sm" ? "h-3 w-3" : "h-4 w-4";

  return (
    <span
      className={cn(
        "flex items-center rounded-full font-semibold",
        sizeStyles[size],
        colorClass,
        className
      )}
    >
      {Icon && <Icon className={iconSize} />}
      {label}
    </span>
  );
}
