import type { LucideIcon } from "lucide-react";
import { AlertCircle } from "lucide-react";
import { cn } from "~/lib/utils";

interface AccessDeniedProps {
  icon?: LucideIcon;
  title?: string;
  description?: string;
  className?: string;
}

export function AccessDenied({
  icon: Icon = AlertCircle,
  title = "Access Denied",
  description = "You don't have permission to access this page",
  className,
}: AccessDeniedProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center min-h-[60vh] gap-4", className)}>
      <Icon className="h-16 w-16 text-muted-foreground" />
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="text-muted-foreground text-center max-w-md">{description}</p>
    </div>
  );
}
