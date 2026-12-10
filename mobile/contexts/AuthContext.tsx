// Import firebase.config first to ensure initialization
import "../firebase.config";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { FirebaseAuthTypes } from "@react-native-firebase/auth";
import React, { createContext, useContext, useEffect, useState } from "react";
import {
  authInstance,
  db,
  doc,
  getDoc,
  deleteDoc,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "../firebase.config";
import { setDevEntitlementBypass } from "../services/devEntitlement";
import { revenueCatService } from "../services/revenueCat";
import { User } from "../types/database";

/**
 * AuthContext - Cross-platform authentication
 *
 * This context works with Firebase Auth across web, iOS, and Android.
 * - Web users: Created via web app, use Stripe for subscriptions
 * - Mobile users: Created via mobile app, use IAP for subscriptions
 * - All users share the same Firebase Auth and Firestore database
 *
 * The subscription platform is tracked in user.purchasePlatform field.
 */

export interface UserPermissions {
  canAccessCenterCare: boolean;
  canAccessFosterPosts: boolean;
  canAccessChat: boolean;
  canAccessDocuments: boolean;
  canManageUsers: boolean;
  canCreateCenterAnimals: boolean;
  canEditCenterAnimals: boolean;
  centerIds: string[];
}

interface AuthContextType {
  user: User | null;
  firebaseUser: FirebaseAuthTypes.User | null;
  permissions: UserPermissions | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string
  ) => Promise<FirebaseAuthTypes.UserCredential>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshPermissions: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined
);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};

const calculatePermissions = (user: User | null): UserPermissions | null => {
  if (!user) return null;

  const isIndividual = user.subscriptionType === "individual";
  const isAdmin = user.role === "admin" || user.isAdmin;
  const isVolunteer = user.role === "volunteer";
  const isRehabber = user.role === "rehabber";

  if (isIndividual) {
    const hasCenterAssociations = (user.associatedCenterIds?.length ?? 0) > 0;

    return {
      canAccessCenterCare: false,
      canAccessFosterPosts: hasCenterAssociations,
      canAccessChat: false,
      canAccessDocuments: false,
      canManageUsers: false,
      canCreateCenterAnimals: false,
      canEditCenterAnimals: false,
      centerIds: user.associatedCenterIds || [],
    };
  }
  return {
    canAccessCenterCare: true,
    canAccessFosterPosts: true,
    canAccessChat: true,
    canAccessDocuments: true,
    canManageUsers: isAdmin,
    canCreateCenterAnimals: isAdmin || isRehabber,
    canEditCenterAnimals: isAdmin || isRehabber || isVolunteer,
    centerIds: user.centerId ? [user.centerId] : [],
  };
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] =
    useState<FirebaseAuthTypes.User | null>(null);
  const [permissions, setPermissions] = useState<UserPermissions | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Small delay to ensure React Native Firebase is initialized
    const initializeAuth = async () => {
      try {
        const unsubscribe = onAuthStateChanged(authInstance, async (firebaseUser) => {
          setFirebaseUser(firebaseUser);

          revenueCatService
            .syncFirebaseUser(firebaseUser?.uid ?? null)
            .catch((error) => {
              console.warn("[AuthContext] RevenueCat sync failed:", error);
            });

          if (firebaseUser) {
            try {
              const userDoc = await getDoc(doc(db, "users", firebaseUser.uid));

              if (userDoc.exists()) {
                const userData = userDoc.data()!;
                const user = {
                  id: firebaseUser.uid,
                  ...userData,
                  createdAt: userData.createdAt?.toDate(),
                } as User;
                const userPermissions = calculatePermissions(user);
                await AsyncStorage.setItem(
                  `user_${firebaseUser.uid}`,
                  JSON.stringify(user)
                );

                setUser(user);
                setPermissions(userPermissions);
              } else {
                setTimeout(async () => {
                  try {
                    const retryUserDoc = await getDoc(doc(db, "users", firebaseUser.uid));

                    if (retryUserDoc.exists()) {
                      const userData = retryUserDoc.data()!;
                      const user = {
                        id: firebaseUser.uid,
                        ...userData,
                        createdAt: userData.createdAt?.toDate(),
                      } as User;

                      const userPermissions = calculatePermissions(user);
                      await AsyncStorage.setItem(
                        `user_${firebaseUser.uid}`,
                        JSON.stringify(user)
                      );
                      setUser(user);
                      setPermissions(userPermissions);
                      setLoading(false);
                    } else {
                      setLoading(false);
                    }
                  } catch (retryError) {
                    console.error("Error on retry fetch:", retryError);
                    setLoading(false);
                  }
                }, 3000);
                return;
              }
            } catch (error) {
              console.error("Error fetching user data:", error);
              try {
                const cachedUserData = await AsyncStorage.getItem(
                  `user_${firebaseUser.uid}`
                );
                if (cachedUserData) {
                  const cachedUser = JSON.parse(cachedUserData);
                  if (
                    cachedUser.createdAt &&
                    typeof cachedUser.createdAt === "string"
                  ) {
                    cachedUser.createdAt = new Date(cachedUser.createdAt);
                  }
                  const userPermissions = calculatePermissions(cachedUser);
                  setUser(cachedUser);
                  setPermissions(userPermissions);
                } else {
                  throw new Error("No cached user data");
                }
              } catch (cacheError) {
                const basicUser = {
                  id: firebaseUser.uid,
                  email: firebaseUser.email || "",
                  name:
                    firebaseUser.displayName ||
                    firebaseUser.email?.split("@")[0] ||
                    "User",
                  phoneNumber: "",
                  subscriptionType: "individual" as const,
                  isAdmin: false,
                  createdAt: new Date(),
                };
                const userPermissions = calculatePermissions(basicUser);
                setUser(basicUser);
                setPermissions(userPermissions);
              }
            }
          } else {
            setUser(null);
            setPermissions(null);
          }
          setLoading(false);
        });
        return unsubscribe;
      } catch (error) {
        console.error("Error initializing auth:", error);
        setLoading(false);
        return () => {};
      }
    };

    const subscription = initializeAuth();

    return () => {
      subscription.then((unsub) => unsub());
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    try {
      await signInWithEmailAndPassword(authInstance, email, password);
    } catch (error) {
      console.error("[AuthContext] Sign in error:", error);
      throw error;
    }
  };

  const signUp = async (email: string, password: string) => {
    const { createUserWithEmailAndPassword } = require("../firebase.config");
    return await createUserWithEmailAndPassword(authInstance, email, password);
  };

  const logout = async () => {
    await setDevEntitlementBypass(false).catch(console.warn);
    await revenueCatService.syncFirebaseUser(null).catch(console.warn);
    await signOut(authInstance);
  };

  const deleteAccount = async () => {
    if (!firebaseUser) throw new Error("No user logged in");

    try {
      await deleteDoc(doc(db, "users", firebaseUser.uid));
      await authInstance.currentUser?.delete();
      await AsyncStorage.multiRemove([
        `user_${firebaseUser.uid}`,
        "firebase_user",
      ]);
    } catch (error) {
      console.error("Error deleting account:", error);
      throw error;
    }
  };

  const refreshPermissions = async () => {
    if (!user) return;

    try {
      const userDoc = await getDoc(doc(db, "users", user.id));
      if (userDoc.exists()) {
        const userData = userDoc.data()!;
        const refreshedUser = {
          id: user.id,
          ...userData,
          createdAt: userData.createdAt?.toDate(),
        } as User;
        const newPermissions = calculatePermissions(refreshedUser);

        setUser(refreshedUser);
        setPermissions(newPermissions);

        await AsyncStorage.setItem(
          `user_${user.id}`,
          JSON.stringify(refreshedUser)
        );
      }
    } catch (error) {
      console.error("Error refreshing permissions:", error);
      const currentPermissions = calculatePermissions(user);
      setPermissions(currentPermissions);
    }
  };

  const value = {
    user,
    firebaseUser,
    permissions,
    loading,
    signIn,
    signUp,
    logout,
    deleteAccount,
    refreshPermissions,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
