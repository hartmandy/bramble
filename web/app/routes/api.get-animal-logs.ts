import type { Route } from "./+types/api.get-animal-logs";
import { getUserFromSession } from "~/utils/session.server";
import { getUser, getAnimalLogs, getCenterAnimalLogs } from "~/services/database.server";

export async function loader({ request }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    return Response.json({ error: "Not authenticated" }, { status: 401 });
  }

  const user = await getUser(sessionUser.uid);
  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  const url = new URL(request.url);
  const animalId = url.searchParams.get("animalId");
  const type = url.searchParams.get("type") || "personal";

  if (!animalId) {
    return Response.json({ error: "Animal ID is required" }, { status: 400 });
  }

  try {
    let logs;
    if (type === "center") {
      logs = await getCenterAnimalLogs(animalId);
    } else {
      logs = await getAnimalLogs(animalId, user.id);
    }

    // Convert Date objects to ISO strings for JSON serialization
    const serializedLogs = logs.map(log => ({
      ...log,
      date: log.date instanceof Date ? log.date.toISOString() : log.date,
      time: log.time instanceof Date ? log.time.toISOString() : log.time,
      createdAt: log.createdAt instanceof Date ? log.createdAt.toISOString() : log.createdAt,
    }));

    return Response.json({ logs: serializedLogs });
  } catch (error: any) {
    console.error("Error fetching logs:", error);
    return Response.json({ error: "Failed to fetch logs" }, { status: 500 });
  }
}
