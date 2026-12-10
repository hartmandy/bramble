import { Users } from "lucide-react";

interface UserWithStats {
  id: string;
  name: string;
  email: string;
  phoneNumber: string;
  role?: string;
  title?: string[];
  animalCounts: {
    personal: number;
    center: number;
    total: number;
  };
}

interface UserTableProps {
  users: UserWithStats[];
}

export function UserTable({ users }: UserTableProps) {
  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 gap-4">
        <Users className="h-16 w-16 text-muted-foreground" />
        <h2 className="text-xl font-semibold">No team members yet</h2>
        <p className="text-muted-foreground">
          Use the "Invite User" button above to add team members to your center
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile card view */}
      <div className="space-y-3 sm:hidden">
        {users.map((userItem) => (
          <div
            key={userItem.id}
            className="border rounded-lg p-3"
          >
            <div className="flex-1 min-w-0">
              <div className="mb-1">
                <span className="font-medium">{userItem.name}</span>
              </div>
              <p className="text-xs text-muted-foreground mb-1">
                {userItem.email}
              </p>
              <p className="text-xs text-muted-foreground mb-1">
                {userItem.phoneNumber}
              </p>
              <p className="text-xs text-muted-foreground">
                {userItem.animalCounts.personal}{" "}
                {userItem.animalCounts.personal === 1 ? "animal" : "animals"}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Desktop table view */}
      <div className="hidden sm:block border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-muted/50 border-b">
            <tr>
              <th className="text-left py-3 px-4 font-semibold">Name</th>
              <th className="text-left py-3 px-4 font-semibold">Email</th>
              <th className="text-left py-3 px-4 font-semibold">Phone Number</th>
              <th className="text-left py-3 px-4 font-semibold">Animals</th>
            </tr>
          </thead>
          <tbody>
            {users.map((userItem) => (
              <tr
                key={userItem.id}
                className="border-b hover:bg-muted/50 transition-colors"
              >
                <td className="py-3 px-4">
                  <span className="font-medium">{userItem.name}</span>
                </td>
                <td className="py-3 px-4 text-muted-foreground">
                  {userItem.email}
                </td>
                <td className="py-3 px-4 text-muted-foreground">
                  {userItem.phoneNumber}
                </td>
                <td className="py-3 px-4 text-muted-foreground">
                  <span>
                    {userItem.animalCounts.personal}{" "}
                    {userItem.animalCounts.personal === 1
                      ? "animal"
                      : "animals"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
