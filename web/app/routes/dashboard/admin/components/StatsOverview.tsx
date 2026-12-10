interface StatsOverviewProps {
  totalUsers: number;
  totalAnimals: number;
  adminCount: number;
}

export function StatsOverview({ totalUsers, totalAnimals, adminCount }: StatsOverviewProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="border rounded-lg p-6 text-center">
        <p className="text-3xl font-bold">{totalUsers}</p>
        <p className="text-sm text-muted-foreground mt-1">Total Users</p>
      </div>

      <div className="border rounded-lg p-6 text-center">
        <p className="text-3xl font-bold">{totalAnimals}</p>
        <p className="text-sm text-muted-foreground mt-1">Animals in Care</p>
      </div>

      <div className="border rounded-lg p-6 text-center">
        <p className="text-3xl font-bold">{adminCount}</p>
        <p className="text-sm text-muted-foreground mt-1">Admins</p>
      </div>
    </div>
  );
}
