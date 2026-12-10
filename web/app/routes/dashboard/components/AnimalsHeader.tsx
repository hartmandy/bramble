import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { Plus, Search } from "lucide-react";

type AnimalType = "personal" | "center";
type ArchiveFilter = "active" | "archived" | "all";

interface AnimalsHeaderProps {
  activeTab: AnimalType;
  onTabChange: (tab: AnimalType) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onAddClick: () => void;
  archiveFilter: ArchiveFilter;
  onArchiveFilterChange: (filter: ArchiveFilter) => void;
  hasCenterAccess: boolean;
}

export function AnimalsHeader({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  onAddClick,
  archiveFilter,
  onArchiveFilterChange,
  hasCenterAccess,
}: AnimalsHeaderProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Personal/Center toggle — hidden for individual-only launch; uncomment to re-enable */}
        {/*
        {hasCenterAccess && (
          <ToggleGroup
            type="single"
            value={activeTab}
            onValueChange={(value) => {
              if (value) onTabChange(value as AnimalType);
            }}
            variant="outline"
            size="sm"
            className="self-start"
          >
            <ToggleGroupItem value="personal" className="px-3 py-1.5 sm:px-4 sm:py-2">
              My Animals
            </ToggleGroupItem>
            <ToggleGroupItem value="center" className="px-3 py-1.5 sm:px-4 sm:py-2">
              Center Animals
            </ToggleGroupItem>
          </ToggleGroup>
        )}
        */}

        <div className="flex gap-2 sm:flex-1 sm:max-w-md">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10"
            />
          </div>

          <Button onClick={onAddClick} size="default" className="shrink-0">
            <Plus className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Add Animal</span>
          </Button>
        </div>
      </div>

      {/* Archive filter toggle */}
      <ToggleGroup
        type="single"
        value={archiveFilter}
        onValueChange={(value) => {
          if (value) onArchiveFilterChange(value as ArchiveFilter);
        }}
        variant="outline"
        size="sm"
        className="self-start"
      >
        <ToggleGroupItem value="active" className="px-3 py-1.5 sm:px-4 sm:py-2">
          Active
        </ToggleGroupItem>
        <ToggleGroupItem value="archived" className="px-3 py-1.5 sm:px-4 sm:py-2">
          Archived
        </ToggleGroupItem>
        <ToggleGroupItem value="all" className="px-3 py-1.5 sm:px-4 sm:py-2">
          All
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}
