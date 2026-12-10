import { cn } from "~/lib/utils";

interface NotificationBadgeProps {
  count: number;
  className?: string;
}

export function NotificationBadge({ count, className }: NotificationBadgeProps) {
  if (count === 0) return null;

  // Show "9+" for counts over 9
  const displayCount = count > 9 ? "9+" : count.toString();

  return (
    <span
      className={cn(
        "flex h-5 min-w-[20px] items-center justify-center rounded-full bg-bramble-foreground px-1.5 text-xs font-semibold text-white",
        className
      )}
    >
      {displayCount}
    </span>
  );
}
