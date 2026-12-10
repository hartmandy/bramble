import { redirect } from "react-router";
import type { Route } from "./+types/$id.log";
import { getUserFromSession } from "~/utils/session.server";
import { getUser, getCenterAnimalLogs, createCenterAnimalLog, updateCenterAnimalLog } from "~/services/database.server";
import { CenterCareLogForm } from "./components/CenterCareLogForm";

export function meta({ data }: Route.MetaArgs) {
  const isEdit = !!data?.log;
  return [
    { title: `${isEdit ? "Edit" : "Add"} Care Log - Bramble` },
    { name: "description", content: `${isEdit ? "Edit" : "Add"} a care log entry` },
  ];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    throw redirect("/login");
  }

  const user = await getUser(sessionUser.uid);
  if (!user || !user.centerId) {
    throw redirect("/login");
  }

  const url = new URL(request.url);
  const logId = url.searchParams.get("logId");

  // If logId is provided, we're in edit mode - fetch the log
  let log = null;
  if (logId) {
    const logs = await getCenterAnimalLogs(params.id!);
    log = logs.find((l) => l.id === logId);

    if (!log) {
      throw redirect(`/dashboard/center-animals/${params.id}`);
    }
  }

  return {
    animalId: params.id,
    centerId: user.centerId,
    userId: user.id,
    userName: user.name,
    logId,
    log,
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const sessionUser = await getUserFromSession(request);
  if (!sessionUser) {
    return { error: "Not authenticated" };
  }

  const user = await getUser(sessionUser.uid);
  if (!user || !user.centerId) {
    return { error: "User not found or not part of a center" };
  }

  const formData = await request.formData();
  const intent = formData.get("intent") as string;
  const logId = formData.get("logId") as string | null;

  const date = new Date(formData.get("date") as string);
  const timeStr = formData.get("time") as string;
  const dateStr = formData.get("date") as string;
  const time = new Date(`${dateStr}T${timeStr}`);
  const weight = parseFloat(formData.get("weight") as string) || 0;
  const feedingAmount = formData.get("feedingAmount") as string;
  const bathroomHabits = formData.get("bathroomHabits") as string;
  const notes = formData.get("notes") as string;

  try {
    if (intent === "update" && logId) {
      await updateCenterAnimalLog(logId, {
        date,
        time,
        weight,
        feedingAmount,
        bathroomHabits,
        notes,
      });
    } else {
      await createCenterAnimalLog({
        centerAnimalId: params.id!,
        centerId: user.centerId,
        userId: user.id,
        userName: user.name || "",
        date,
        time,
        weight,
        feedingAmount,
        bathroomHabits,
        notes,
      });
    }
    throw redirect(`/dashboard/center-animals/${params.id}`);
  } catch (error: any) {
    if (error instanceof Response) {
      throw error;
    }
    return { error: error.message || "Failed to save log" };
  }
}

export default function CenterLogPage({ loaderData }: Route.ComponentProps) {
  const { animalId, logId, log } = loaderData;

  const isEdit = !!log;

  return (
    <CenterCareLogForm
      animalId={animalId}
      mode={isEdit ? "edit" : "add"}
      initialData={log || undefined}
      logId={logId || undefined}
    />
  );
}
