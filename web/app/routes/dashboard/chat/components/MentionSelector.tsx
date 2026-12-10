import type { User } from "~/types/database";

interface MentionSelectorProps {
  members: User[];
  onSelect: (member: User) => void;
}

export function MentionSelector({ members, onSelect }: MentionSelectorProps) {
  if (members.length === 0) return null;

  const getRoleLabel = (role?: string) => {
    switch (role) {
      case "admin":
        return "Administrator";
      case "rehabber":
        return "Rehabber";
      case "volunteer":
        return "Volunteer";
      default:
        return "";
    }
  };

  return (
    <div className="max-h-[200px] border-t bg-background overflow-y-auto">
      <div className="py-2">
        {members.map((member) => (
          <button
            key={member.id}
            type="button"
            className="w-full flex items-center gap-3 p-3 hover:bg-muted transition-colors border-b last:border-b-0"
            onClick={() => onSelect(member)}
          >
            <div className="w-9 h-9 rounded-full bg-bramble-foreground flex items-center justify-center shrink-0">
              <span className="text-white text-base font-semibold">
                {member.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="text-left">
              <p className="text-base font-medium">{member.name}</p>
              <p className="text-sm text-muted-foreground">
                {getRoleLabel(member.role)}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
