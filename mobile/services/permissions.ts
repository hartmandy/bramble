import { User } from "../types/database";

export const permissions = {
  individual: {
    personalAnimals: true,
    personalSchedule: true,
    centerCare: false,
    fosterPosts: false,
    chat: false,
    documents: false,
    userManagement: false,
  },
  volunteer: {
    personalAnimals: false,
    personalSchedule: "view_only",
    centerCare: true,
    fosterPosts: true,
    chat: true,
    documents: true,
    userManagement: false,
  },
  rehabber: {
    personalAnimals: true,
    personalSchedule: true,
    centerCare: true,
    fosterPosts: true,
    chat: true,
    documents: true,
    userManagement: false,
  },
  admin: {
    personalAnimals: true,
    personalSchedule: true,
    centerCare: true,
    fosterPosts: true,
    chat: true,
    documents: true,
    userManagement: true,
  },
};

export const hasPermission = (
  user: User | null,
  feature: keyof typeof permissions.individual
): boolean => {
  if (!user) return false;

  if (user.subscriptionType === "individual") {
    return permissions.individual[feature] === true;
  }

  const role = user.role || "rehabber";
  return permissions[role][feature] === true;
};

export const getPermissionLevel = (
  user: User | null,
  feature: keyof typeof permissions.individual
): boolean | "view_only" => {
  if (!user) return false;

  if (user.subscriptionType === "individual") {
    const perm = permissions.individual[feature];
    return typeof perm === "boolean" ? perm : false;
  }

  const role = (user.role || "rehabber") as keyof typeof permissions;
  return permissions[role][feature] as boolean | "view_only";
};

// Helper function to determine which tabs should be shown
export const getVisibleTabs = (user: User | null): string[] => {
  if (!user) return [];
  const tabs = ["animals", "schedule"];

  // hidden for individual-only launch; uncomment center-tab branches to re-enable
  if (user.subscriptionType === "individual") {
    /*
    const hasTransportAccess =
      user.title?.includes("transport") || user.title?.includes("rehab");
    if (
      (user.associatedCenterIds && user.associatedCenterIds.length > 0) ||
      hasTransportAccess
    ) {
      tabs.push("foster-posts");
    }
    */
    return tabs;
  }
  /*
  tabs.push("foster-posts", "chat");
  if (user.role === "admin") {
    tabs.push("admin");
  }
  */
  return tabs;
};

export const canEditSchedule = (user: User | null): boolean => {
  if (!user) return false;

  if (user.subscriptionType === "individual") return true;

  return user.role !== "volunteer";
};

export const canManageVolunteers = (user: User | null): boolean => {
  if (!user) return false;

  return user.subscriptionType === "center" && user.role === "admin";
};
