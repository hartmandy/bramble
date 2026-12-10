import {
  collection,
  db,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "../../firebase.config";
import {
  User,
} from "../../types/database";
import {
  convertTimestamp,
} from "./shared";

// User operations
export const createUser = async (userData: Omit<User, "createdAt">) => {
  const { id, ...data } = userData;
  const docRef = doc(db, "users", id);
  try {
    await setDoc(docRef, {
      ...data,
      createdAt: new Date(),
    });
    return id;
  } catch (error) {
    console.error("Database service: Error creating user:", error);
    throw error;
  }
};

export const getUser = async (userId: string): Promise<User | null> => {
  const docRef = doc(db, "users", userId);
  const docSnap = await getDoc(docRef);

  if (docSnap.exists()) {
    return convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as User;
  }
  return null;
};

export const updateUser = async (userId: string, userData: Partial<User>) => {
  const docRef = doc(db, "users", userId);
  await updateDoc(docRef, userData);
};

// Alias for subscription updates
export const updateUserSubscription = updateUser;

// Debug function to help identify center animals without primary caretakers
export const getCenterAnimalsWithoutCaretaker = async (
  centerId: string
): Promise<
  Array<{
    id: string;
    name: string;
    species: string;
    createdAt: any;
  }>
> => {
  const q = query(
    collection(db, "centerAnimals"),
    where("centerId", "==", centerId),
    where("status", "==", "in_care")
  );

  const querySnapshot = await getDocs(q);
  const animalsWithoutCaretaker: Array<{
    id: string;
    name: string;
    species: string;
    createdAt: any;
  }> = [];

  querySnapshot.docs.forEach((docSnap: any) => {
    const data = docSnap.data();
    if (!data.primaryCaretaker) {
      animalsWithoutCaretaker.push({
        id: docSnap.id,
        name: data.name,
        species: data.species,
        createdAt: data.createdAt,
      });
    }
  });

  return animalsWithoutCaretaker;
};

// Function to assign a primary caretaker to a center animal
export const assignPrimaryCaretaker = async (
  animalId: string,
  userId: string
) => {
  const docRef = doc(db, "centerAnimals", animalId);
  await updateDoc(docRef, {
    primaryCaretaker: userId,
    updatedAt: new Date(),
  });
};

// Bulk migration function to assign primary caretakers to unassigned animals
export const assignPrimaryCaretakerToUnassignedAnimals = async (
  centerId: string,
  defaultUserId: string
) => {
  const unassigned = await getCenterAnimalsWithoutCaretaker(centerId);
  let updated = 0;

  for (const animal of unassigned) {
    try {
      await assignPrimaryCaretaker(animal.id, defaultUserId);
      updated++;
    } catch (error) {
      console.error(
        `Failed to assign caretaker to animal ${animal.name}:`,
        error
      );
    }
  }

  return { total: unassigned.length, updated };
};

export const getCenterUsers = async (centerId: string): Promise<User[]> => {
  const q = query(collection(db, "users"), where("centerId", "==", centerId));

  const querySnapshot = await getDocs(q);
  return querySnapshot.docs.map(
    (docSnap: any) => convertTimestamp({ id: docSnap.id, ...docSnap.data() }) as User
  );
};

export const getUserAnimalCounts = async (
  userId: string
): Promise<{ personal: number; center: number }> => {
  try {
    // Get personal animals count
    let personalCount = 0;
    try {
      const personalQuery = query(
        collection(db, "animals"),
        where("userId", "==", userId),
        where("status", "==", "in_care")
      );
      const personalSnapshot = await getDocs(personalQuery);
      personalCount = personalSnapshot.size;
    } catch (error) {
      // Expected to fail for other users due to security rules
    }

    // Get center animals count (where user ID matches primaryCaretaker field)
    let centerCount = 0;
    try {
      const centerQuery = query(
        collection(db, "centerAnimals"),
        where("primaryCaretaker", "==", userId),
        where("status", "==", "in_care")
      );
      const centerSnapshot = await getDocs(centerQuery);
      centerCount = centerSnapshot.size;
    } catch (error) {
      // Silently fail
    }

    return {
      personal: personalCount,
      center: centerCount,
    };
  } catch (error) {
    console.error("Error getting user animal counts:", error);
    return { personal: 0, center: 0 };
  }
};
