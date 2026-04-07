// =============================================
// Store Zustand - Historique & Stats
// =============================================
import { create } from 'zustand';
import { Movie, UserStats, Badge, BADGES } from '../types';
import { getUserHistory, getUserStats, saveUserHistory } from '../services/firebaseService';
import { useAuthStore } from './useAuthStore';
import { GENRE_MAP } from '../services/tmdbApi';

interface HistoryEntry {
  groupId: string;
  movie: Movie;
  watchedAt: number;
}

interface HistoryState {
  history: HistoryEntry[];
  stats: UserStats | null;
  isLoading: boolean;

  loadHistory: () => Promise<void>;
  loadStats: () => Promise<void>;
  addToHistory: (groupId: string, movie: Movie) => Promise<void>;
  computeBadges: (stats: UserStats) => Badge[];
  getTopGenres: () => Array<{ name: string; count: number }>;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  history: [],
  stats: null,
  isLoading: false,

  loadHistory: async () => {
    const { user } = useAuthStore.getState();
    if (!user) return;

    set({ isLoading: true });
    try {
      const raw = await getUserHistory(user.id);
      set({ history: raw as HistoryEntry[] });
    } catch (err) {
      console.error('Load history error:', err);
    } finally {
      set({ isLoading: false });
    }
  },

  loadStats: async () => {
    const { user } = useAuthStore.getState();
    if (!user) return;

    try {
      const raw = await getUserStats(user.id);
      if (raw) {
        const stats: UserStats = {
          totalSwipes: raw.totalSwipes ?? 0,
          totalMatches: raw.totalMatches ?? 0,
          totalSessions: raw.totalSessions ?? 0,
          genrePreferences: raw.genrePreferences ?? {},
          friendCompatibility: raw.friendCompatibility ?? {},
          badges: [],
        };
        stats.badges = get().computeBadges(stats);
        set({ stats });
      }
    } catch (err) {
      console.error('Load stats error:', err);
    }
  },

  addToHistory: async (groupId, movie) => {
    const { user } = useAuthStore.getState();
    if (!user) return;

    await saveUserHistory(user.id, groupId, movie);
    set((state) => ({
      history: [
        { groupId, movie, watchedAt: Date.now() },
        ...state.history,
      ],
    }));
  },

  computeBadges: (stats) => {
    const unlocked: Badge[] = [];

    if (stats.totalMatches >= 1) {
      unlocked.push({ ...BADGES.find((b) => b.id === 'first_match')!, unlockedAt: Date.now() });
    }
    if (stats.totalSwipes >= 500) {
      unlocked.push({ ...BADGES.find((b) => b.id === 'crazy_swiper')!, unlockedAt: Date.now() });
    }
    if (stats.totalSessions >= 1) {
      unlocked.push({ ...BADGES.find((b) => b.id === 'first_session')!, unlockedAt: Date.now() });
    }

    // Genre expert: 80%+ dans un genre
    const totalLikes = Object.values(stats.genrePreferences).reduce((a, b) => a + b, 0);
    if (totalLikes > 0) {
      const topGenreCount = Math.max(...Object.values(stats.genrePreferences));
      if (topGenreCount / totalLikes >= 0.8) {
        unlocked.push({ ...BADGES.find((b) => b.id === 'genre_expert')!, unlockedAt: Date.now() });
      }
    }

    return unlocked;
  },

  getTopGenres: () => {
    const { stats } = get();
    if (!stats) return [];

    return Object.entries(stats.genrePreferences)
      .map(([id, count]) => ({
        name: GENRE_MAP[parseInt(id)] ?? `Genre ${id}`,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  },
}));
