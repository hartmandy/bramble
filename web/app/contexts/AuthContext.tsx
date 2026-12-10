import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  deleteUser,
} from 'firebase/auth';
import type { User as FirebaseUser, UserCredential } from 'firebase/auth';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import type { User } from '../types/database';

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
  firebaseUser: FirebaseUser | null;
  permissions: UserPermissions | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<UserCredential>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshPermissions: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Helper for safe localStorage access (SSR-compatible)
const safeLocalStorage = {
  getItem: (key: string): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(key);
  },
  setItem: (key: string, value: string): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(key, value);
  },
  removeItem: (key: string): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(key);
  },
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

// Helper function to calculate permissions from user data
const calculatePermissions = (user: User | null): UserPermissions | null => {
  if (!user) return null;

  const isIndividual = user.subscriptionType === 'individual';
  const isAdmin = user.role === 'admin' || user.isAdmin;
  const isVolunteer = user.role === 'volunteer';
  const isRehabber = user.role === 'rehabber';

  if (isIndividual) {
    const hasTransportAccess = user.title?.includes('transport') || user.title?.includes('rehab');
    const hasCenterAssociations = (user.associatedCenterIds?.length ?? 0) > 0;

    return {
      canAccessCenterCare: false,
      canAccessFosterPosts: hasCenterAssociations || hasTransportAccess,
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

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [permissions, setPermissions] = useState<UserPermissions | null>(null);
  // Start with loading=false on server, will be set to true on client
  const [loading, setLoading] = useState(typeof window === 'undefined' ? false : true);

  useEffect(() => {
    // Only run on client
    if (typeof window === 'undefined' || !auth) {
      return;
    }

    setLoading(true);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setFirebaseUser(firebaseUser);

      if (firebaseUser) {
        try {
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));

          if (userDoc.exists()) {
            const userData = userDoc.data();
            const user = {
              id: firebaseUser.uid,
              ...userData,
              createdAt: userData.createdAt?.toDate(),
            } as User;

            const userPermissions = calculatePermissions(user);

            // Cache user data in localStorage for offline use
            safeLocalStorage.setItem(`user_${firebaseUser.uid}`, JSON.stringify(user));

            setUser(user);
            setPermissions(userPermissions);
          } else {

            setTimeout(async () => {
              try {
                const retryUserDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
                if (retryUserDoc.exists()) {
                  const userData = retryUserDoc.data();
                  const user = {
                    id: firebaseUser.uid,
                    ...userData,
                    createdAt: userData.createdAt?.toDate(),
                  } as User;

                  const userPermissions = calculatePermissions(user);
                  safeLocalStorage.setItem(`user_${firebaseUser.uid}`, JSON.stringify(user));
                  setUser(user);
                  setPermissions(userPermissions);
                  setLoading(false);
                } else {
                  setLoading(false);
                }
              } catch (retryError) {
                console.error('Error on retry fetch:', retryError);
                setLoading(false);
              }
            }, 3000);

            return;
          }
        } catch (error) {
          console.error('Error fetching user data:', error);

          try {
            const cachedUserData = safeLocalStorage.getItem(`user_${firebaseUser.uid}`);
            if (cachedUserData) {
              const cachedUser = JSON.parse(cachedUserData);
              if (cachedUser.createdAt && typeof cachedUser.createdAt === 'string') {
                cachedUser.createdAt = new Date(cachedUser.createdAt);
              }
              const userPermissions = calculatePermissions(cachedUser);
              setUser(cachedUser);
              setPermissions(userPermissions);
            } else {
              throw new Error('No cached user data');
            }
          } catch (cacheError) {
            const basicUser = {
              id: firebaseUser.uid,
              email: firebaseUser.email || '',
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
              phoneNumber: '',
              title: [],
              subscriptionType: 'individual' as const,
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
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!auth) throw new Error('Auth not initialized');
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string) => {
    if (!auth) throw new Error('Auth not initialized');
    return await createUserWithEmailAndPassword(auth, email, password);
  };

  const logout = async () => {
    if (!auth) throw new Error('Auth not initialized');
    if (typeof window !== 'undefined') {
      const { resetRevenueCat } = await import('~/services/revenueCat.sdk.client');
      await resetRevenueCat();
    }
    await signOut(auth);
  };

  const deleteAccount = async () => {
    if (!firebaseUser) throw new Error('No user logged in');

    try {

      await deleteDoc(doc(db, 'users', firebaseUser.uid));

      await deleteUser(firebaseUser);

      safeLocalStorage.removeItem(`user_${firebaseUser.uid}`);

    } catch (error) {
      console.error('Error deleting account:', error);
      throw error;
    }
  };

  const refreshPermissions = async () => {
    if (!user) return;

    try {
      const userDoc = await getDoc(doc(db, 'users', user.id));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        const refreshedUser = {
          id: user.id,
          ...userData,
          createdAt: userData.createdAt?.toDate(),
        } as User;

        const newPermissions = calculatePermissions(refreshedUser);

        setUser(refreshedUser);
        setPermissions(newPermissions);

        safeLocalStorage.setItem(`user_${user.id}`, JSON.stringify(refreshedUser));
      }
    } catch (error) {
      console.error('Error refreshing permissions:', error);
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

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
