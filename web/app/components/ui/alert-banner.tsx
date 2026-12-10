import type { LucideIcon } from "lucide-react";
import { AlertCircle, Car } from "lucide-react";
import { cn } from "~/lib/utils";

type BannerVariant = "medical" | "transport" | "custom";

interface AlertBannerProps {
  variant?: BannerVariant;
  icon?: LucideIcon;
  title: string;
  description?: string;
  secondaryDescription?: string;
  className?: string;
}

const variantStyles: Record<BannerVariant, { container: string; icon: string; title: string; description: string }> = {
  medical: {
    container: "bg-red-50 border-red-200",
    icon: "text-red-600",
    title: "text-red-900",
    description: "text-red-700",
  },
  transport: {
    container: "bg-purple-50 border-purple-200",
    icon: "text-[#54476B]",
    title: "text-[#54476B]",
    description: "text-purple-700",
  },
  custom: {
    container: "bg-muted border-border",
    icon: "text-foreground",
    title: "text-foreground",
    description: "text-muted-foreground",
  },
};

const defaultIcons: Record<BannerVariant, LucideIcon> = {
  medical: AlertCircle,
  transport: Car,
  custom: AlertCircle,
};

export function AlertBanner({
  variant = "custom",
  icon,
  title,
  description,
  secondaryDescription,
  className,
}: AlertBannerProps) {
  const styles = variantStyles[variant];
  const Icon = icon || defaultIcons[variant];

  return (
    <div className={cn("flex items-center gap-3 p-4 border rounded-lg", styles.container, className)}>
      <Icon className={cn("h-6 w-6", styles.icon)} />
      <div>
        <p className={cn("font-semibold", styles.title)}>{title}</p>
        {description && <p className={cn("text-sm", styles.description)}>{description}</p>}
        {secondaryDescription && (
          <p className={cn("text-sm mt-1", styles.description, "opacity-80")}>{secondaryDescription}</p>
        )}
      </div>
    </div>
  );
}
