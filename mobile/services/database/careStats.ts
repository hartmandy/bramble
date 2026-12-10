import {
  collection,
  db,
  doc,
  getDocs,
  increment,
  query,
  setDoc,
  where,
} from "../../firebase.config";

// Invite code functionality has been removed to comply with App Store guidelines.
// All subscriptions must be processed through In-App Purchase (IAP).
// Team invitations (for joining centers) are still available via the Invitation system above.

// ============================================================================
// Care Statistics Tracking
// ============================================================================

/**
 * Track when a user starts caring for an animal
 * This increments the aggregate count for the user/species/month
 */
export const trackAnimalCareStart = async (
  userId: string,
  species: string,
  isCenter: boolean = false
): Promise<void> => {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1; // 1-12

    // Document ID format: userId_species_year_month_type
    const type = isCenter ? "center" : "personal";
    const docId = `${userId}_${species.toLowerCase()}_${year}_${month}_${type}`;

    const statsRef = doc(db, "userCareStats", docId);

    // Use setDoc with merge to create or update
    await setDoc(
      statsRef,
      {
        userId,
        species: species.toLowerCase(),
        year,
        month,
        isCenter, // Track whether this is a center animal
        count: increment(1),
        lastUpdated: new Date(),
      },
      { merge: true }
    );
  } catch (error) {
    console.error("Error tracking animal care start:", error);
    // Don't throw - we don't want to block animal creation if stats tracking fails
  }
};

/**
 * Get care statistics for a user
 * Returns aggregated stats by time period and species
 */
export const getUserCareStats = async (
  userId: string
): Promise<{
  thisWeek: { [species: string]: number };
  thisMonth: { [species: string]: number };
  thisYear: { [species: string]: number };
  lifetime: { [species: string]: number };
  personalThisMonth: { [species: string]: number };
  personalThisYear: { [species: string]: number };
  personalLifetime: { [species: string]: number };
  centerThisMonth: { [species: string]: number };
  centerThisYear: { [species: string]: number };
  centerLifetime: { [species: string]: number };
  outcomes: {
    released: number;
    transferred: number;
    deceased: number;
  };
  personalOutcomes: {
    released: number;
    transferred: number;
    deceased: number;
  };
  centerOutcomes: {
    released: number;
    transferred: number;
    deceased: number;
  };
}> => {
  try {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    // Get first day of current week (Sunday)
    const firstDayOfWeek = new Date(now);
    firstDayOfWeek.setDate(now.getDate() - now.getDay());
    firstDayOfWeek.setHours(0, 0, 0, 0);

    // Query all stats for this user
    const statsQuery = query(
      collection(db, "userCareStats"),
      where("userId", "==", userId)
    );

    const querySnapshot = await getDocs(statsQuery);

    // Combined stats (for backward compatibility)
    const thisWeek: { [species: string]: number } = {};
    const thisMonth: { [species: string]: number } = {};
    const thisYear: { [species: string]: number } = {};
    const lifetime: { [species: string]: number } = {};

    // Separated personal stats
    const personalThisMonth: { [species: string]: number } = {};
    const personalThisYear: { [species: string]: number } = {};
    const personalLifetime: { [species: string]: number } = {};

    // Separated center stats
    const centerThisMonth: { [species: string]: number } = {};
    const centerThisYear: { [species: string]: number } = {};
    const centerLifetime: { [species: string]: number } = {};

    querySnapshot.forEach((docSnap: any) => {
      const data = docSnap.data();
      const species = data.species;
      const count = data.count || 0;
      const year = data.year;
      const month = data.month;
      const isCenter = data.isCenter || false;

      // Determine which category to update
      const lifetimeTarget = isCenter ? centerLifetime : personalLifetime;
      const yearTarget = isCenter ? centerThisYear : personalThisYear;
      const monthTarget = isCenter ? centerThisMonth : personalThisMonth;

      // Lifetime stats (all records)
      lifetime[species] = (lifetime[species] || 0) + count;
      lifetimeTarget[species] = (lifetimeTarget[species] || 0) + count;

      // This year stats
      if (year === currentYear) {
        thisYear[species] = (thisYear[species] || 0) + count;
        yearTarget[species] = (yearTarget[species] || 0) + count;

        // This month stats
        if (month === currentMonth) {
          thisMonth[species] = (thisMonth[species] || 0) + count;
          monthTarget[species] = (monthTarget[species] || 0) + count;

          // For "this week", we need to check if any animals were added this week
          // Since we only track by month, we'll approximate by using this month's data
          // This is a limitation of the monthly aggregation approach
          thisWeek[species] = (thisWeek[species] || 0) + count;
        }
      }
    });

    // Separate outcomes for personal and center animals
    const personalOutcomes = {
      released: 0,
      transferred: 0,
      deceased: 0,
    };

    const centerOutcomes = {
      released: 0,
      transferred: 0,
      deceased: 0,
    };

    // 1. Query the userOutcomes collection (tracks deleted animals)
    try {
      const outcomesQuery = query(
        collection(db, "userOutcomes"),
        where("userId", "==", userId)
      );

      const outcomesSnapshot = await getDocs(outcomesQuery);

      outcomesSnapshot.forEach((docSnap: any) => {
        const data = docSnap.data();
        const isCenter = data.isCenter || false;

        const targetOutcomes = isCenter ? centerOutcomes : personalOutcomes;

        if (data.outcome === "released") targetOutcomes.released++;
        else if (data.outcome === "transferred") targetOutcomes.transferred++;
        else if (data.outcome === "deceased") targetOutcomes.deceased++;
      });
    } catch {
      // The outcomes collection may not exist yet for new users; treat as no outcomes.
    }

    // 2. Query personal animals - check both active status and archived outcomeStatus
    const personalAnimalsQuery = query(
      collection(db, "animals"),
      where("userId", "==", userId)
    );

    const personalAnimalsSnapshot = await getDocs(personalAnimalsQuery);

    personalAnimalsSnapshot.forEach((docSnap: any) => {
      const data = docSnap.data();

      // Check outcomeStatus first (for archived animals), then fall back to status
      const statusToCheck = data.outcomeStatus || data.status;

      if (statusToCheck === "released") personalOutcomes.released++;
      else if (statusToCheck === "transferred") personalOutcomes.transferred++;
      else if (statusToCheck === "deceased") personalOutcomes.deceased++;
    });

    // 3. Query center animals where this user is the primary caretaker
    try {
      const centerAnimalsQuery = query(
        collection(db, "centerAnimals"),
        where("primaryCaretaker", "==", userId)
      );

      const centerAnimalsSnapshot = await getDocs(centerAnimalsQuery);

      centerAnimalsSnapshot.forEach((docSnap: any) => {
        const data = docSnap.data();

        // Check outcomeStatus first (for archived animals), then fall back to status
        const statusToCheck = data.outcomeStatus || data.status;

        if (statusToCheck === "released") centerOutcomes.released++;
        else if (statusToCheck === "transferred") centerOutcomes.transferred++;
        else if (statusToCheck === "deceased") centerOutcomes.deceased++;
      });
    } catch (centerError) {
      // Silently fail if user doesn't have access to center animals
    }

    // Combined outcomes for backward compatibility
    const outcomes = {
      released: personalOutcomes.released + centerOutcomes.released,
      transferred: personalOutcomes.transferred + centerOutcomes.transferred,
      deceased: personalOutcomes.deceased + centerOutcomes.deceased,
    };

    return {
      thisWeek,
      thisMonth,
      thisYear,
      lifetime,
      personalThisMonth,
      personalThisYear,
      personalLifetime,
      centerThisMonth,
      centerThisYear,
      centerLifetime,
      outcomes, // Combined totals
      personalOutcomes, // Personal animals only
      centerOutcomes, // Center animals only
    };
  } catch (error) {
    console.error("Error getting user care stats:", error);
    return {
      thisWeek: {},
      thisMonth: {},
      thisYear: {},
      lifetime: {},
      personalThisMonth: {},
      personalThisYear: {},
      personalLifetime: {},
      centerThisMonth: {},
      centerThisYear: {},
      centerLifetime: {},
      outcomes: {
        released: 0,
        transferred: 0,
        deceased: 0,
      },
      personalOutcomes: {
        released: 0,
        transferred: 0,
        deceased: 0,
      },
      centerOutcomes: {
        released: 0,
        transferred: 0,
        deceased: 0,
      },
    };
  }
};
