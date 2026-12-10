import {
  addDoc,
  collection,
  db,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  ShiftRequest,
} from "../../types/database";
import {
  convertTimestamp,
} from "./shared";

// Shift Request operations
export const createShiftRequest = async (
  requestData: Omit<ShiftRequest, "id" | "requestedAt">
) => {
  const docRef = await addDoc(collection(db, "shiftRequests"), {
    ...requestData,
    requestedAt: new Date(),
  });
  return docRef.id;
};

export const getShiftRequestsForShift = async (
  shiftId: string
): Promise<ShiftRequest[]> => {
  const q = query(
    collection(db, "shiftRequests"),
    where("shiftId", "==", shiftId)
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ShiftRequest
  );
};

export const getShiftRequestsForCenter = async (
  centerId: string
): Promise<ShiftRequest[]> => {
  const q = query(
    collection(db, "shiftRequests"),
    where("centerId", "==", centerId),
    where("status", "==", "pending")
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ShiftRequest
  );
};

export const getUserShiftRequests = async (
  userId: string
): Promise<ShiftRequest[]> => {
  const q = query(
    collection(db, "shiftRequests"),
    where("userId", "==", userId)
  );

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) =>
      convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as ShiftRequest
  );
};

export const updateShiftRequest = async (
  requestId: string,
  updates: Partial<ShiftRequest>
) => {
  const docRef = doc(db, "shiftRequests", requestId);
  await updateDoc(docRef, updates);
};

export const deleteShiftRequest = async (requestId: string) => {
  await deleteDoc(doc(db, "shiftRequests", requestId));
};
