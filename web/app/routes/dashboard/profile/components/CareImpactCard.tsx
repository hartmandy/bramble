import type { UserStats, User } from "~/types/database";

interface CareImpactCardProps {
  userId: string;
  className?: string;
  initialStats?: UserStats | null;
  initialCareStats?: CareStats | null;
  user?: User | null;
}

interface CareStats {
  personal: {
    thisMonth: { [species: string]: number };
    thisYear: { [species: string]: number };
    lifetime: { [species: string]: number };
    outcomes: {
      released: number;
      transferred: number;
      deceased: number;
    };
  };
  center: {
    thisMonth: { [species: string]: number };
    thisYear: { [species: string]: number };
    lifetime: { [species: string]: number };
    outcomes: {
      released: number;
      transferred: number;
      deceased: number;
    };
  };
}

export function CareImpactCard({
  userId,
  className,
  initialStats,
  initialCareStats,
  user,
}: CareImpactCardProps) {
  const stats = initialStats;
  const careStats = initialCareStats;

  if (!stats || !careStats) {
    return (
      <div className={`care-impact-card ${className || ""}`}>
        <h2 className="text-2xl font-bold mb-5">Care Impact</h2>
        <p className="text-muted-foreground">
          Your care impact stats will begin tracking as you add new animals.
        </p>
      </div>
    );
  }

  const getTotalCount = (periodData: { [species: string]: number }) => {
    return Object.values(periodData).reduce((sum, count) => sum + count, 0);
  };

  const formatSpeciesList = (periodData: { [species: string]: number }) => {
    const entries = Object.entries(periodData);
    if (entries.length === 0) return "None";

    return entries
      .sort(([, a], [, b]) => b - a)
      .map(([species, count]) => `${count} ${species}${count > 1 ? "s" : ""}`)
      .join(", ");
  };

  const personalMonthTotal = getTotalCount(careStats.personal.thisMonth);
  const personalYearTotal = getTotalCount(careStats.personal.thisYear);
  // Lifetime total comes from the dedicated integer counter on userStats so it
  // reflects every animal ever created, including ones from before per-species
  // tracking existed and ones created when the species field was empty.
  const personalLifetimeTotal = stats.lifetimePersonalAnimals ?? 0;

  const centerMonthTotal = getTotalCount(careStats.center.thisMonth);
  const centerYearTotal = getTotalCount(careStats.center.thisYear);
  const centerLifetimeTotal = stats.lifetimeCenterAnimals ?? 0;

  const hasPersonalOutcomes =
    careStats.personal.outcomes.released > 0 ||
    careStats.personal.outcomes.transferred > 0 ||
    careStats.personal.outcomes.deceased > 0;

  const hasCenterOutcomes =
    careStats.center.outcomes.released > 0 ||
    careStats.center.outcomes.transferred > 0 ||
    careStats.center.outcomes.deceased > 0;

  const hasCenterData =
    centerMonthTotal > 0 ||
    centerYearTotal > 0 ||
    centerLifetimeTotal > 0 ||
    hasCenterOutcomes;

  // Center experience disabled for individual-only launch — force single-section view.
  // Original:
  // const isCenterVolunteer = !!user?.centerId;
  // const showSeparateSections = isCenterVolunteer && hasCenterData;
  const showSeparateSections = false;

  return (
    <div className={className || ""}>
      <h2 className="text-2xl font-bold mb-5">Care Impact</h2>

      {showSeparateSections ? (
        // Show separate sections for center volunteers with both personal and center data
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Personal Animals Section */}
          <div className="border rounded-lg p-5 bg-card">
            <h3 className="text-xl font-semibold mb-4">
              Personal Animals
            </h3>

        <div className="space-y-4">
          {/* This Month */}
          {personalMonthTotal > 0 && (
            <div className="border-b pb-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-muted-foreground">
                  This Month
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-1">
                {formatSpeciesList(careStats.personal.thisMonth)}
              </p>
              <p className="text-sm font-bold text-bramble-foreground">
                {personalMonthTotal} total
              </p>
            </div>
          )}

          {/* This Year */}
          {personalYearTotal > 0 && (
            <div className="border-b pb-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-muted-foreground">
                  This Year
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-1">
                {formatSpeciesList(careStats.personal.thisYear)}
              </p>
              <p className="text-sm font-bold text-bramble-foreground">
                {personalYearTotal} total
              </p>
            </div>
          )}

          {/* Lifetime */}
          {personalLifetimeTotal > 0 && (
            <div className="border-b pb-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-muted-foreground">
                  Lifetime
                </span>
              </div>
              <p className="text-sm text-muted-foreground mb-1">
                {formatSpeciesList(careStats.personal.lifetime)}
              </p>
              <p className="text-sm font-bold text-bramble-foreground">
                {personalLifetimeTotal} total
              </p>
            </div>
          )}

          {/* Personal Outcomes */}
          {hasPersonalOutcomes && (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-sm font-semibold text-muted-foreground">
                  Outcomes
                </span>
              </div>
              <div className="flex flex-wrap gap-3">
                {careStats.personal.outcomes.released > 0 && (
                  <div className="flex items-center gap-1 text-sm">
                    <span>🦅</span>
                    <span className="text-muted-foreground">
                      {careStats.personal.outcomes.released} Released
                    </span>
                  </div>
                )}
                {careStats.personal.outcomes.transferred > 0 && (
                  <div className="flex items-center gap-1 text-sm">
                    <span>🤝</span>
                    <span className="text-muted-foreground">
                      {careStats.personal.outcomes.transferred} Transferred
                    </span>
                  </div>
                )}
                {careStats.personal.outcomes.deceased > 0 && (
                  <div className="flex items-center gap-1 text-sm">
                    <span>💙</span>
                    <span className="text-muted-foreground">
                      {careStats.personal.outcomes.deceased} Deceased
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {personalLifetimeTotal === 0 && !hasPersonalOutcomes && (
            <p className="text-sm text-muted-foreground">
              No personal animals tracked yet.
            </p>
          )}
        </div>
      </div>

        {/* Center Animals Section - Only show if there's data */}
        {hasCenterData && (
          <div className="border rounded-lg p-5 bg-card">
            <h3 className="text-xl font-semibold mb-4">
              Center Animals
            </h3>

            <div className="space-y-4">
              {/* This Month */}
              {centerMonthTotal > 0 && (
                <div className="border-b pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-muted-foreground">
                      This Month
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {formatSpeciesList(careStats.center.thisMonth)}
                  </p>
                  <p className="text-sm font-bold text-bramble-foreground">
                    {centerMonthTotal} total
                  </p>
                </div>
              )}

              {/* This Year */}
              {centerYearTotal > 0 && (
                <div className="border-b pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-muted-foreground">
                      This Year
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {formatSpeciesList(careStats.center.thisYear)}
                  </p>
                  <p className="text-sm font-bold text-bramble-foreground">
                    {centerYearTotal} total
                  </p>
                </div>
              )}

              {/* Lifetime */}
              {centerLifetimeTotal > 0 && (
                <div className="border-b pb-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-semibold text-muted-foreground">
                      Lifetime
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-1">
                    {formatSpeciesList(careStats.center.lifetime)}
                  </p>
                  <p className="text-sm font-bold text-bramble-foreground">
                    {centerLifetimeTotal} total
                  </p>
                </div>
              )}

              {/* Center Outcomes */}
              {hasCenterOutcomes && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-semibold text-muted-foreground">
                      Outcomes
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {careStats.center.outcomes.released > 0 && (
                      <div className="flex items-center gap-1 text-sm">
                        <span>🦅</span>
                        <span className="text-muted-foreground">
                          {careStats.center.outcomes.released} Released
                        </span>
                      </div>
                    )}
                    {careStats.center.outcomes.transferred > 0 && (
                      <div className="flex items-center gap-1 text-sm">
                        <span>🤝</span>
                        <span className="text-muted-foreground">
                          {careStats.center.outcomes.transferred} Transferred
                        </span>
                      </div>
                    )}
                    {careStats.center.outcomes.deceased > 0 && (
                      <div className="flex items-center gap-1 text-sm">
                        <span>💙</span>
                        <span className="text-muted-foreground">
                          {careStats.center.outcomes.deceased} Deceased
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {centerLifetimeTotal === 0 && !hasCenterOutcomes && (
                <p className="text-sm text-muted-foreground">
                  No center animals tracked yet.
                </p>
              )}
            </div>
          </div>
        )}
        </div>
      ) : (
        // Show single section for individual accounts
        <div className="border rounded-lg p-5 bg-card">
          <div className="space-y-4">
            {/* This Month */}
            {personalMonthTotal > 0 && (
              <div className="border-b pb-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-muted-foreground">
                    This Month
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-1">
                  {formatSpeciesList(careStats.personal.thisMonth)}
                </p>
                <p className="text-sm font-bold text-bramble-foreground">
                  {personalMonthTotal} total
                </p>
              </div>
            )}

            {/* This Year */}
            {personalYearTotal > 0 && (
              <div className="border-b pb-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-muted-foreground">
                    This Year
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-1">
                  {formatSpeciesList(careStats.personal.thisYear)}
                </p>
                <p className="text-sm font-bold text-bramble-foreground">
                  {personalYearTotal} total
                </p>
              </div>
            )}

            {/* Lifetime */}
            {personalLifetimeTotal > 0 && (
              <div className="border-b pb-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm font-semibold text-muted-foreground">
                    Lifetime
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-1">
                  {formatSpeciesList(careStats.personal.lifetime)}
                </p>
                <p className="text-sm font-bold text-bramble-foreground">
                  {personalLifetimeTotal} total
                </p>
              </div>
            )}

            {/* Outcomes */}
            {hasPersonalOutcomes && (
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-semibold text-muted-foreground">
                    Outcomes
                  </span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {careStats.personal.outcomes.released > 0 && (
                    <div className="flex items-center gap-1 text-sm">
                      <span>🦅</span>
                      <span className="text-muted-foreground">
                        {careStats.personal.outcomes.released} Released
                      </span>
                    </div>
                  )}
                  {careStats.personal.outcomes.transferred > 0 && (
                    <div className="flex items-center gap-1 text-sm">
                      <span>🤝</span>
                      <span className="text-muted-foreground">
                        {careStats.personal.outcomes.transferred} Transferred
                      </span>
                    </div>
                  )}
                  {careStats.personal.outcomes.deceased > 0 && (
                    <div className="flex items-center gap-1 text-sm">
                      <span>💙</span>
                      <span className="text-muted-foreground">
                        {careStats.personal.outcomes.deceased} Deceased
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {personalLifetimeTotal === 0 && !hasPersonalOutcomes && (
              <p className="text-sm text-muted-foreground">
                No animals tracked yet.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
