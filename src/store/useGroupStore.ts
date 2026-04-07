// =============================================
// Store Zustand - Groupe / Session
// =============================================
import { create } from 'zustand';
import { Group, Movie, Match, ContentType, Platform } from '../types';
import {
  createGroup,
  getGroupByCode,
  joinGroup,
  startSession,
  updateGroupStatus,
  subscribeToGroup,
  getSessionMovies,
  saveMatch,
  getSessionMatches,
} from '../services/firebaseService';
import { loadSessionMovies } from '../services/tmdbApi';
import { useAuthStore } from './useAuthStore';

interface GroupState {
  currentGroup: Group | null;
  sessionMovies: Movie[];
  matches: Match[];
  isLoading: boolean;
  error: string | null;
  unsubscribeGroup: (() => void) | null;

  createNewGroup: (params: {
    name: string;
    contentType: ContentType;
    platforms: Platform[];
    hideMatchMode: boolean;
  }) => Promise<Group>;

  joinGroupByCode: (code: string) => Promise<Group>;

  startSwipeSession: () => Promise<void>;

  addMatch: (movie: Movie, likedBy: string[]) => Promise<void>;

  loadMatches: () => Promise<void>;

  subscribeGroup: (groupId: string) => void;

  clearGroup: () => void;

  setError: (error: string | null) => void;
}

export const useGroupStore = create<GroupState>((set, get) => ({
  currentGroup: null,
  sessionMovies: [],
  matches: [],
  isLoading: false,
  error: null,
  unsubscribeGroup: null,

  createNewGroup: async ({ name, contentType, platforms, hideMatchMode }) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Utilisateur non connecté');

    set({ isLoading: true, error: null });
    try {
      const movies = await loadSessionMovies({
        contentType,
        platforms,
        page: 1,
      });

      const group = await createGroup({
        adminId: user.id,
        adminPseudo: user.pseudo,
        name,
        contentType,
        platforms,
        hideMatchMode,
        movies,
      });

      set({ currentGroup: group, sessionMovies: movies });
      get().subscribeGroup(group.id);
      return group;
    } catch (err: any) {
      const msg = err?.message ?? 'Erreur lors de la création du groupe';
      set({ error: msg });
      throw new Error(msg);
    } finally {
      set({ isLoading: false });
    }
  },

  joinGroupByCode: async (code: string) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Utilisateur non connecté');

    set({ isLoading: true, error: null });
    try {
      const group = await getGroupByCode(code);
      if (!group) throw new Error('Groupe introuvable. Vérifie le code.');
      if (group.status === 'finished') throw new Error('Cette session est terminée.');

      // Rejoindre si pas déjà membre
      const alreadyMember = group.members.some((m) => m.id === user.id);
      if (!alreadyMember) {
        await joinGroup(group.id, user);
        group.members.push(user);
      }

      const movies = await getSessionMovies(group.id);
      set({ currentGroup: group, sessionMovies: movies });
      get().subscribeGroup(group.id);
      return group;
    } catch (err: any) {
      const msg = err?.message ?? 'Erreur lors de la connexion au groupe';
      set({ error: msg });
      throw new Error(msg);
    } finally {
      set({ isLoading: false });
    }
  },

  startSwipeSession: async () => {
    const { currentGroup } = get();
    if (!currentGroup) return;
    await startSession(currentGroup.id);
  },

  addMatch: async (movie: Movie, likedBy: string[]) => {
    const { currentGroup } = get();
    if (!currentGroup) return;

    await saveMatch(currentGroup.id, movie, likedBy);

    const newMatch: Match = {
      movieId: movie.id,
      movie,
      timestamp: Date.now(),
      likedBy,
    };
    set((state) => ({ matches: [...state.matches, newMatch] }));
  },

  loadMatches: async () => {
    const { currentGroup } = get();
    if (!currentGroup) return;
    const matches = await getSessionMatches(currentGroup.id);
    set({ matches });
  },

  subscribeGroup: (groupId: string) => {
    const { unsubscribeGroup } = get();
    if (unsubscribeGroup) unsubscribeGroup();

    const unsub = subscribeToGroup(groupId, (group) => {
      set({ currentGroup: group });
    });

    set({ unsubscribeGroup: unsub });
  },

  clearGroup: () => {
    const { unsubscribeGroup } = get();
    if (unsubscribeGroup) unsubscribeGroup();
    set({
      currentGroup: null,
      sessionMovies: [],
      matches: [],
      unsubscribeGroup: null,
    });
  },

  setError: (error) => set({ error }),
}));
