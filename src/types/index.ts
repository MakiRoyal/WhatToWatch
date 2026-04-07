// =============================================
// Types globaux de l'application WhatToWatch
// =============================================

export type ContentType = 'movie' | 'tv' | 'both';

export type Platform =
  | 'netflix'
  | 'disney'
  | 'prime'
  | 'apple'
  | 'hbo'
  | 'canal'
  | 'all';

export type SwipeDirection = 'left' | 'right';

// --- Utilisateur ---
export interface User {
  id: string;
  pseudo: string;
  email?: string;
  avatarColor: string;
}

// --- Groupe / Session ---
export interface Group {
  id: string;
  code: string; // 6 chiffres
  name: string;
  adminId: string;
  contentType: ContentType;
  platforms: Platform[];
  members: User[];
  status: 'waiting' | 'swiping' | 'negotiating' | 'finished';
  hideMatchMode: boolean; // "Je ne veux pas savoir"
  createdAt: number;
  maxSwipes: number; // default 20
}

// --- Film / Série ---
export interface Movie {
  id: number;
  title: string;
  name?: string; // pour les séries
  poster_path: string | null;
  backdrop_path: string | null;
  overview: string;
  vote_average: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids: number[];
  media_type: 'movie' | 'tv';
  runtime?: number; // minutes (films)
  number_of_seasons?: number;
  number_of_episodes?: number;
}

export interface MovieDetail extends Movie {
  genres: Genre[];
  credits?: Credits;
  videos?: VideosResult;
  watch_providers?: WatchProviders;
  tagline?: string;
}

export interface Genre {
  id: number;
  name: string;
}

export interface Credits {
  cast: CastMember[];
  crew: CrewMember[];
}

export interface CastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
}

export interface CrewMember {
  id: number;
  name: string;
  job: string;
}

export interface VideosResult {
  results: Video[];
}

export interface Video {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
}

export interface WatchProviders {
  results: {
    [countryCode: string]: {
      flatrate?: WatchProvider[];
      rent?: WatchProvider[];
      buy?: WatchProvider[];
    };
  };
}

export interface WatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

// --- Swipes ---
export interface SwipeData {
  userId: string;
  likes: number[]; // IDs des films aimés
  dislikes: number[]; // IDs des films pas aimés
  swipeCount: number;
  finished: boolean;
}

// --- Match ---
export interface Match {
  movieId: number;
  movie: Movie;
  timestamp: number;
  likedBy: string[]; // IDs des membres
}

// --- Compromis ---
export interface Compromise {
  movie: Movie;
  compatibilityScore: number; // 0-100
  reason: string;
  likedBy: string[];
}

// --- Chat ---
export interface ChatMessage {
  id: string;
  userId: string;
  pseudo: string;
  avatarColor: string;
  text: string;
  timestamp: number;
}

// --- Navigation ---
export type RootStackParamList = {
  Welcome: undefined;
  CreateGroup: undefined;
  JoinGroup: undefined;
  Waiting: { groupId: string };
  Swipe: { groupId: string };
  MatchDetected: { groupId: string; matchId: number };
  Negotiation: { groupId: string };
  Result: { groupId: string };
  History: undefined;
  DateNight: undefined;
  Profile: undefined;
  MovieDetail: { movieId: number; mediaType: 'movie' | 'tv' };
  // Recherche
  Search: undefined;
  // Mode solo
  SoloSetup: undefined;
  SoloSwipe: { contentType: ContentType; platforms: Platform[]; maxSwipes: number; genres: number[] };
  SoloResult: { likedMovies: string }; // JSON.stringify(Movie[])
};

// --- Stats & Badges ---
export interface UserStats {
  totalSwipes: number;
  totalMatches: number;
  totalSessions: number;
  genrePreferences: Record<number, number>; // genreId -> count of likes
  friendCompatibility: Record<string, number>; // userId -> match %
  badges: Badge[];
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt?: number;
}

export const BADGES: Badge[] = [
  {
    id: 'first_match',
    name: 'Premier Match',
    description: 'Tu as obtenu ton premier match !',
    icon: '🏆',
  },
  {
    id: 'crazy_swiper',
    name: 'Swipeur Fou',
    description: '500 swipes au compteur',
    icon: '🌪️',
  },
  {
    id: 'conciliator',
    name: 'Le Conciliant',
    description: '10 compromis acceptés',
    icon: '🤝',
  },
  {
    id: 'date_night_master',
    name: 'Date Night Master',
    description: '15 soirées en couple',
    icon: '❤️',
  },
  {
    id: 'first_session',
    name: 'Première Session',
    description: 'Ta toute première session de groupe',
    icon: '🎬',
  },
  {
    id: 'genre_expert',
    name: 'Expert de Genre',
    description: '80%+ de likes dans un genre',
    icon: '🎭',
  },
];

// --- Plateformes ---
export const PLATFORMS: { id: Platform; name: string; color: string; watchProviderId?: number }[] = [
  { id: 'all', name: 'Toutes', color: '#888888' },
  { id: 'netflix', name: 'Netflix', color: '#E50914', watchProviderId: 8 },
  { id: 'disney', name: 'Disney+', color: '#0072D2', watchProviderId: 337 },
  { id: 'prime', name: 'Prime Video', color: '#00A8E1', watchProviderId: 119 },
  { id: 'apple', name: 'Apple TV+', color: '#555555', watchProviderId: 350 },
  { id: 'hbo', name: 'Max', color: '#002BE7', watchProviderId: 384 },
  { id: 'canal', name: 'Canal+', color: '#000000', watchProviderId: 381 },
];
