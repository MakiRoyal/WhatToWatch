// =============================================
// Store Zustand - Authentification
// =============================================
import { create } from 'zustand';
import { User as FirebaseUser } from '@firebase/auth';
import { auth, signInAnon, onAuthStateChanged } from '../config/firebase';
import { getAvatarColor } from '../services/firebaseService';
import { User } from '../types';

interface AuthState {
  firebaseUser: FirebaseUser | null;
  user: User | null;
  isLoading: boolean;
  isInitialized: boolean;
  setPseudo: (pseudo: string) => void;
  signIn: () => Promise<void>;
  init: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  firebaseUser: null,
  user: null,
  isLoading: false,
  isInitialized: false,

  setPseudo: (pseudo: string) => {
    const { firebaseUser } = get();
    if (!firebaseUser) return;
    set({
      user: {
        id: firebaseUser.uid,
        pseudo,
        avatarColor: getAvatarColor(firebaseUser.uid),
      },
    });
  },

  signIn: async () => {
    set({ isLoading: true });
    try {
      await signInAnon();
    } catch (err) {
      console.error('Auth error:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  init: () => {
    console.log('[AuthStore] 🔑 init() appelé');
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      console.log('[AuthStore] onAuthStateChanged - user:', firebaseUser?.uid || 'null');
      if (firebaseUser) {
        set({
          firebaseUser,
          user: {
            id: firebaseUser.uid,
            pseudo: 'Utilisateur',
            avatarColor: getAvatarColor(firebaseUser.uid),
          },
          isInitialized: true,
        });
        console.log('[AuthStore] ✅ Connecté anonymement:', firebaseUser.uid);
      } else {
        set({ firebaseUser: null, user: null, isInitialized: true });
        console.log('[AuthStore] 🔄 Pas de user, signIn anonyme...');
        // Auto sign-in anonyme
        get().signIn();
      }
    });

    return unsubscribe;
  },
}));
