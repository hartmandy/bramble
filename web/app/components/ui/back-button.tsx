import { ChevronLeft } from "lucide-react";
import { useNavigate } from "react-router";
import { cn } from "~/lib/utils";

interface BackButtonProps {
  to: string;
  label: string;
  className?: string;
}

export function BackButton({ to, label, className }: BackButtonProps) {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(to)}
      className={cn(
        "flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors",
        className
      )}
    >
      <ChevronLeft className="h-5 w-5" />
      <span>{label}</span>
    </button>
  );
}
