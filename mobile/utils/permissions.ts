import { UserPermissions } from "@/contexts/AuthContext";

/**
 * Permission checking utilities
 * These work with cached permissions from AuthContext for better performance
 */

export const canAccessCenterCare = (
  permissions: UserPermissions | null
): boolean => {
  return permissions?.canAccessCenterCare ?? false;
};

export const canAccessFosterPosts = (
  permissions: UserPermissions | null
): boolean => {
  return permissions?.canAccessFosterPosts ?? false;
};

export const canAccessChat = (permissions: UserPermissions | null): boolean => {
  return permissions?.canAccessChat ?? false;
};

export const canAccessDocuments = (
  permissions: UserPermissions | null
): boolean => {
  return permissions?.canAccessDocuments ?? false;
};

export const canManageUsers = (
  permissions: UserPermissions | null
): boolean => {
  return permissions?.canManageUsers ?? false;
};

export const canCreateCenterAnimals = (
  permissions: UserPermissions | null
): boolean => {
  return permissions?.canCreateCenterAnimals ?? false;
};

export const canEditCenterAnimals = (
  permissions: UserPermissions | null
): boolean => {
  return permissions?.canEditCenterAnimals ?? false;
};

export const getUserCenterIds = (
  permissions: UserPermissions | null
): string[] => {
  return permissions?.centerIds ?? [];
};

export const hasAccessToCenter = (
  permissions: UserPermissions | null,
  centerId: string
): boolean => {
  return getUserCenterIds(permissions).includes(centerId);
};

export const canCreateFosterPosts = (
  permissions: UserPermissions | null
): boolean => {
  return (
    (permissions?.canAccessFosterPosts ?? false) &&
    (permissions?.centerIds?.length ?? 0) > 0
  );
};
