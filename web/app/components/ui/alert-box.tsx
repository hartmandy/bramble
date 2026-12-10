import { cn } from "~/lib/utils";

type AlertVariant = "error" | "success" | "warning" | "info";

interface AlertBoxProps {
  variant?: AlertVariant;
  children: React.ReactNode;
  className?: string;
}

const variantStyles: Record<AlertVariant, string> = {
  error: "bg-red-50 text-red-600 border-red-200",
  success: "bg-green-50 text-green-700 border-green-200",
  warning: "bg-yellow-50 text-yellow-700 border-yellow-200",
  info: "bg-blue-50 text-blue-700 border-blue-200",
};

export function AlertBox({ variant = "error", children, className }: AlertBoxProps) {
  return (
    <div className={cn("p-3 rounded-lg border", variantStyles[variant], className)}>
      {children}
    </div>
  );
}
