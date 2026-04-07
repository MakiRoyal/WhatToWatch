// =============================================
// Store Zustand - Swipes
// =============================================
import { create } from 'zustand';
import { SwipeData, Movie, Match } from '../types';
import {
  recordSwipe,
  undoLastSwipe,
  markUserFinished,
  subscribeToSwipes,
  detectMatch,
  calculateCompromises,
} from '../services/firebaseService';
import { updateUserStats } from '../services/firebaseService';
import { useAuthStore } from './useAuthStore';
import { useGroupStore } from './useGroupStore';

interface SwipeState {
  swipes: Record<string, SwipeData>;
  currentIndex: number;
  lastSwipedMovie: Movie | null;
  undoAvailable: boolean;
  detectedMatch: Movie | null;
  compromises: ReturnType<typeof calculateCompromises>;
  allFinished: boolean;
  unsubscribeSwipes: (() => void) | null;

  swipeRight: (movie: Movie) => Promise<void>;
  swipeLeft: (movie: Movie) => Promise<void>;
  undoSwipe: () => Promise<void>;
  checkMatch: () => Movie | null;
  startListening: (groupId: string) => void;
  stopListening: () => void;
  computeCompromises: () => void;
  reset: () => void;
}

const UNDO_TIMEOUT = 5000; // 5 secondes
let undoTimer: ReturnType<typeof setTimeout> | null = null;

export const useSwipeStore = create<SwipeState>((set, get) => ({
  swipes: {},
  currentIndex: 0,
  lastSwipedMovie: null,
  undoAvailable: false,
  detectedMatch: null,
  compromises: [],
  allFinished: false,
  unsubscribeSwipes: null,

  swipeRight: async (movie: Movie) => {
    const { user } = useAuthStore.getState();
    const { currentGroup, sessionMovies } = useGroupStore.getState();
    if (!user || !currentGroup) return;

    await recordSwipe(currentGroup.id, user.id, movie.id, true);

    // Stats (genres aimés)
    await updateUserStats(user.id, {
      totalSwipes: 1,
      likedGenres: movie.genre_ids,
    });

    // Undo disponible pendant 5s
    set({ lastSwipedMovie: movie, undoAvailable: true });
    if (undoTimer) clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
      set({ undoAvailable: false, lastSwipedMovie: null });
    }, UNDO_TIMEOUT);

    set((state) => ({
      currentIndex: state.currentIndex + 1,
    }));

    // Check si dernier swipe
    const newIndex = get().currentIndex;
    if (newIndex >= Math.min(currentGroup.maxSwipes, sessionMovies.length)) {
      await markUserFinished(currentGroup.id, user.id);
    }
  },

  swipeLeft: async (movie: Movie) => {
    const { user } = useAuthStore.getState();
    const { currentGroup, sessionMovies } = useGroupStore.getState();
    if (!user || !currentGroup) return;

    await recordSwipe(currentGroup.id, user.id, movie.id, false);
    await updateUserStats(user.id, { totalSwipes: 1 });

    set({ lastSwipedMovie: movie, undoAvailable: true });
    if (undoTimer) clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
      set({ undoAvailable: false, lastSwipedMovie: null });
    }, UNDO_TIMEOUT);

    set((state) => ({
      currentIndex: state.currentIndex + 1,
    }));

    const newIndex = get().currentIndex;
    if (newIndex >= Math.min(currentGroup.maxSwipes, sessionMovies.length)) {
      await markUserFinished(currentGroup.id, user.id);
    }
  },

  undoSwipe: async () => {
    const { lastSwipedMovie, undoAvailable } = get();
    const { user } = useAuthStore.getState();
    const { currentGroup } = useGroupStore.getState();

    if (!undoAvailable || !lastSwipedMovie || !user || !currentGroup) return;

    if (undoTimer) clearTimeout(undoTimer);

    await undoLastSwipe(currentGroup.id, user.id, lastSwipedMovie.id);

    set((state) => ({
      currentIndex: Math.max(0, state.currentIndex - 1),
      undoAvailable: false,
      lastSwipedMovie: null,
    }));
  },

  checkMatch: () => {
    const { swipes } = get();
    const { currentGroup, sessionMovies } = useGroupStore.getState();
    if (!currentGroup || sessionMovies.length === 0) return null;

    const memberIds = currentGroup.members.map((m) => m.id);
    const match = detectMatch(swipes, memberIds, sessionMovies);

    if (match) {
      set({ detectedMatch: match });
    }
    return match;
  },

  startListening: (groupId: string) => {
    const { unsubscribeSwipes } = get();
    if (unsubscribeSwipes) unsubscribeSwipes();

    const unsub = subscribeToSwipes(groupId, (swipes) => {
      set({ swipes });

      // Vérifier si tout le monde a fini
      const { currentGroup } = useGroupStore.getState();
      if (!currentGroup) return;

      const memberIds = currentGroup.members.map((m) => m.id);
      const allDone = memberIds.every((uid) => swipes[uid]?.finished === true);
      if (allDone) {
        set({ allFinished: true });
        get().computeCompromises();
      }

      // Check match en temps réel (sauf mode caché)
      if (!currentGroup.hideMatchMode) {
        get().checkMatch();
      }
    });

    set({ unsubscribeSwipes: unsub });
  },

  stopListening: () => {
    const { unsubscribeSwipes } = get();
    if (unsubscribeSwipes) unsubscribeSwipes();
    set({ unsubscribeSwipes: null });
  },

  computeCompromises: () => {
    const { swipes } = get();
    const { currentGroup, sessionMovies } = useGroupStore.getState();
    if (!currentGroup) return;

    const compromises = calculateCompromises(swipes, currentGroup.members, sessionMovies);
    set({ compromises });
  },

  reset: () => {
    if (undoTimer) clearTimeout(undoTimer);
    get().stopListening();
    set({
      swipes: {},
      currentIndex: 0,
      lastSwipedMovie: null,
      undoAvailable: false,
      detectedMatch: null,
      compromises: [],
      allFinished: false,
    });
  },
}));
