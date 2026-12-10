import { cn } from "~/lib/utils";

interface LoadingStateProps {
  message?: string;
  className?: string;
}

export function LoadingState({ message = "Loading...", className }: LoadingStateProps) {
  return (
    <div className={cn("flex items-center justify-center min-h-[60vh]", className)}>
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
}
