import {
  db,
  doc,
  getDoc,
  increment,
  setDoc,
  updateDoc,
} from "../../firebase.config";
import {
  UserStats,
} from "../../types/database";

// User Stats operations
export const getUserStats = async (
  userId: string
): Promise<UserStats | null> => {
  try {
    const docRef = doc(db, "userStats", userId);
    const docSnap = await getDoc(docRef);

    if (!docSnap.exists()) {
      // Create initial stats if they don't exist
      const initialStats: UserStats = {
        id: userId,
        userId: userId,
        lifetimeAnimalsHelped: 0,
        lifetimePersonalAnimals: 0,
        lifetimeCenterAnimals: 0,
        lastUpdated: new Date(),
      };

      await setDoc(docRef, initialStats);
      return initialStats;
    }

    return { id: docSnap.id, ...docSnap.data() } as UserStats;
  } catch (error: any) {
    // Don't log permission-denied errors as they're expected when admins view other users
    if (error?.code !== 'firestore/permission-denied') {
      console.error("Error getting user stats:", error);
    }
    return null;
  }
};

export const incrementUserAnimalStats = async (
  userId: string,
  isPersonalAnimal: boolean
) => {
  try {
    const statsRef = doc(db, "userStats", userId);
    const stats = await getUserStats(userId);

    if (stats) {
      const updates: any = {
        lifetimeAnimalsHelped: increment(1),
        lastUpdated: new Date(),
      };

      if (isPersonalAnimal) {
        updates.lifetimePersonalAnimals = increment(1);
      } else {
        updates.lifetimeCenterAnimals = increment(1);
      }

      await updateDoc(statsRef, updates);
    }
  } catch (error) {
    console.error("Error incrementing user stats:", error);
  }
};

// Track animal outcome in a separate collection for permanent record
export const trackAnimalOutcome = async (
  userId: string,
  outcome: "released" | "transferred" | "deceased",
  species: string,
  isCenter: boolean = false
) => {
  try {
    if (!userId) {
      return;
    }

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    // Create a unique ID for this outcome record
    const outcomeId = `${userId}_${outcome}_${Date.now()}`;


    await setDoc(doc(db, "userOutcomes", outcomeId), {
      userId,
      outcome,
      species: species.toLowerCase(),
      isCenter, // Track whether this is a center animal
      year,
      month,
      timestamp: now,
    });

  } catch (error) {
    console.error("Error tracking animal outcome:", error);
    // Don't throw - we don't want to block deletion if outcome tracking fails
  }
};
