import {
  addDoc,
  collection,
  db,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  ScheduleEvent,
} from "../../types/database";
import {
  convertTimestamp,
} from "./shared";

// Schedule Event operations
export const createScheduleEvent = async (
  eventData: Omit<ScheduleEvent, "id" | "createdAt">
) => {
  // Filter out undefined values for Firebase, but keep null values
  const cleanedData = Object.entries(eventData).reduce((acc, [key, value]) => {
    if (value !== undefined) {
      acc[key] = value;
    }
    return acc;
  }, {} as any);

  const docRef = await addDoc(collection(db, "scheduleEvents"), {
    ...cleanedData,
    createdAt: new Date(),
  });
  return docRef.id;
};

export const getScheduleEvents = async (
  userId: string
): Promise<ScheduleEvent[]> => {
  try {
    const q = query(
      collection(db, "scheduleEvents"),
      where("userId", "==", userId)
    );

    const querySnapshot = await getDocs(q);
    const events = querySnapshot.docs.map(
      (docSnap: any) =>
        convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ScheduleEvent
    );

    // Sort by date in JavaScript instead of Firestore to avoid index requirements
    return events.sort((a: ScheduleEvent, b: ScheduleEvent) => {
      const dateCompare = a.date.getTime() - b.date.getTime();
      if (dateCompare !== 0) return dateCompare;
      return a.time.getTime() - b.time.getTime();
    });
  } catch (error) {
    console.error("Error in getScheduleEvents:", error);
    throw error;
  }
};

export const getCenterScheduleEvents = async (
  centerId: string
): Promise<ScheduleEvent[]> => {
  const q = query(
    collection(db, "scheduleEvents"),
    where("centerId", "==", centerId)
  );

  const querySnapshot = await getDocs(q);
  const events = querySnapshot.docs.map(
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ScheduleEvent
  );

  // Sort by date and time in JavaScript
  return events.sort((a: ScheduleEvent, b: ScheduleEvent) => {
    const dateCompare = a.date.getTime() - b.date.getTime();
    if (dateCompare !== 0) return dateCompare;
    return a.time.getTime() - b.time.getTime();
  });
};

export const updateScheduleEvent = async (
  eventId: string,
  eventData: Partial<ScheduleEvent>
) => {
  const docRef = doc(db, "scheduleEvents", eventId);
  await updateDoc(docRef, eventData);
};

export const deleteScheduleEvent = async (eventId: string) => {
  // Get event to retrieve notification IDs
  const eventDoc = await getDoc(doc(db, "scheduleEvents", eventId));
  const eventData = eventDoc.data() as ScheduleEvent;

  // Cancel any scheduled notifications
  if (eventData?.notificationIds && eventData.notificationIds.length > 0) {
    const { cancelAllEventNotifications } = await import(
      "../scheduleNotifications"
    );
    await cancelAllEventNotifications(eventData.notificationIds);
  }

  await deleteDoc(doc(db, "scheduleEvents", eventId));
};
