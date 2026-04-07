// =============================================
// Service TMDB API v3
// =============================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Movie, MovieDetail, Genre, ContentType, Platform, PLATFORMS } from '../types';

const BASE_URL = process.env.EXPO_PUBLIC_TMDB_BASE_URL ?? 'https://api.themoviedb.org/3';
const API_KEY = process.env.EXPO_PUBLIC_TMDB_API_KEY ?? '';
export const IMAGE_BASE_URL = process.env.EXPO_PUBLIC_TMDB_IMAGE_BASE_URL ?? 'https://image.tmdb.org/t/p';

const CACHE_TTL = 1000 * 60 * 60; // 1 heure

// --- Cache helper ---
async function getCached<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(`tmdb_${key}`);
    if (!raw) return null;
    const { data, timestamp } = JSON.parse(raw);
    if (Date.now() - timestamp > CACHE_TTL) return null;
    return data as T;
  } catch {
    return null;
  }
}

async function setCache<T>(key: string, data: T): Promise<void> {
  try {
    await AsyncStorage.setItem(
      `tmdb_${key}`,
      JSON.stringify({ data, timestamp: Date.now() })
    );
  } catch {
    // Ignore cache errors
  }
}

// --- Requête de base ---
async function tmdbFetch<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${BASE_URL}${endpoint}`);
  url.searchParams.set('api_key', API_KEY);
  url.searchParams.set('language', 'fr-FR');
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

  const cacheKey = url.toString().replace(BASE_URL, '');
  const cached = await getCached<T>(cacheKey);
  if (cached) return cached;

  const res = await fetch(url.toString());
  if (!res.ok) {
    throw new Error(`TMDB API Error ${res.status}: ${res.statusText}`);
  }
  const data = await res.json() as T;
  await setCache(cacheKey, data);
  return data;
}

// --- Genres ---
export async function getMovieGenres(): Promise<Genre[]> {
  const data = await tmdbFetch<{ genres: Genre[] }>('/genre/movie/list');
  return data.genres;
}

export async function getTvGenres(): Promise<Genre[]> {
  const data = await tmdbFetch<{ genres: Genre[] }>('/genre/tv/list');
  return data.genres;
}

// --- Découverte films ---
export interface DiscoverOptions {
  contentType: ContentType;
  platforms: Platform[];
  genres?: number[];
  page?: number;
  minRating?: number;
  year?: number;
}

function buildProviderFilter(platforms: Platform[]): string {
  if (platforms.includes('all') || platforms.length === 0) return '';
  const ids = platforms
    .map((p) => PLATFORMS.find((pl) => pl.id === p)?.watchProviderId)
    .filter(Boolean) as number[];
  return ids.join('|');
}

export async function discoverContent(options: DiscoverOptions): Promise<Movie[]> {
  const { contentType, platforms, genres = [], page = 1, minRating = 5 } = options;
  const endpoint = contentType === 'tv' ? '/discover/tv' : '/discover/movie';

  const params: Record<string, string> = {
    sort_by: 'popularity.desc',
    page: String(page),
    'vote_average.gte': String(minRating),
    'vote_count.gte': '100',
  };

  const providerFilter = buildProviderFilter(platforms);
  if (providerFilter) {
    params.with_watch_providers = providerFilter;
    params.watch_region = 'FR';
  }

  if (genres.length > 0) {
    params.with_genres = genres.join(',');
  }

  const data = await tmdbFetch<{ results: Movie[]; total_pages: number }>(endpoint, params);

  // Ajouter media_type si pas présent
  return data.results.map((m) => ({
    ...m,
    media_type: contentType === 'tv' ? 'tv' : 'movie',
    title: m.title || m.name || 'Titre inconnu',
  }));
}

// Pour "both" (films + séries mélangés)
export async function discoverBothContent(options: Omit<DiscoverOptions, 'contentType'>): Promise<Movie[]> {
  const [movies, series] = await Promise.all([
    discoverContent({ ...options, contentType: 'movie' }),
    discoverContent({ ...options, contentType: 'tv' }),
  ]);

  // Mélanger et trier par popularité
  const combined = [...movies, ...series];
  return combined.sort(() => Math.random() - 0.5);
}

// --- Détails film/série ---
export async function getMovieDetail(id: number, mediaType: 'movie' | 'tv'): Promise<MovieDetail> {
  const endpoint = mediaType === 'tv' ? `/tv/${id}` : `/movie/${id}`;
  const [detail, credits, videos, providers] = await Promise.all([
    tmdbFetch<MovieDetail>(endpoint, { append_to_response: 'credits,videos' }),
    tmdbFetch<{ cast: any[]; crew: any[] }>(`${endpoint}/credits`),
    tmdbFetch<{ results: any[] }>(`${endpoint}/videos`),
    tmdbFetch<{ results: Record<string, any> }>(`${endpoint}/watch/providers`),
  ]);

  return {
    ...detail,
    media_type: mediaType,
    title: detail.title || detail.name || 'Titre inconnu',
    credits,
    videos: { results: videos.results.filter((v) => v.site === 'YouTube') },
    watch_providers: providers,
  };
}

// --- Watch providers pour un pays ---
export function getWatchProvidersForCountry(
  watchProviders: MovieDetail['watch_providers'],
  country = 'FR'
) {
  if (!watchProviders?.results) return null;
  return watchProviders.results[country] ?? null;
}

// --- Image URL ---
export function getPosterUrl(path: string | null, size: 'w185' | 'w342' | 'w500' | 'w780' | 'original' = 'w342'): string {
  if (!path) return 'https://via.placeholder.com/342x513/1A1A1A/666666?text=No+Image';
  return `${IMAGE_BASE_URL}/${size}${path}`;
}

export function getBackdropUrl(path: string | null, size: 'w300' | 'w780' | 'w1280' | 'original' = 'w780'): string {
  if (!path) return 'https://via.placeholder.com/780x439/1A1A1A/666666?text=No+Image';
  return `${IMAGE_BASE_URL}/${size}${path}`;
}

export function getProviderLogoUrl(path: string): string {
  return `${IMAGE_BASE_URL}/w45${path}`;
}

// --- Précharger les films pour une session ---
export async function loadSessionMovies(
  options: DiscoverOptions,
  count = 20
): Promise<Movie[]> {
  const movies: Movie[] = [];
  let page = 1;

  while (movies.length < count) {
    try {
      const results =
        options.contentType === 'both'
          ? await discoverBothContent({ ...options, page })
          : await discoverContent({ ...options, page });

      if (results.length === 0) break;

      // Filtrer les films déjà présents
      const newMovies = results.filter((m) => !movies.find((existing) => existing.id === m.id));
      movies.push(...newMovies);
      page++;
    } catch (err) {
      console.error('TMDB loadSessionMovies error:', err);
      break;
    }
  }

  // Mélange aléatoire et limiter à count
  return movies
    .sort(() => Math.random() - 0.5)
    .slice(0, count);
}

// --- Recherche multi (films + séries) ---
export async function searchContent(query: string, page = 1): Promise<Movie[]> {
  if (!query.trim()) return [];
  const data = await tmdbFetch<{ results: any[] }>('/search/multi', {
    query: query.trim(),
    page: String(page),
    include_adult: 'false',
  });
  return data.results
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .map((m) => ({
      ...m,
      title: m.title || m.name || 'Titre inconnu',
      media_type: m.media_type as 'movie' | 'tv',
    }));
}

// --- Trailer YouTube ---
export function getTrailerKey(videos: MovieDetail['videos']): string | null {
  if (!videos?.results) return null;
  const trailer = videos.results.find((v) => v.type === 'Trailer') ?? videos.results[0];
  return trailer?.key ?? null;
}

// --- Genres map pour affichage ---
export const GENRE_MAP: Record<number, string> = {
  28: 'Action',
  12: 'Aventure',
  16: 'Animation',
  35: 'Comédie',
  80: 'Crime',
  99: 'Documentaire',
  18: 'Drame',
  10751: 'Famille',
  14: 'Fantastique',
  36: 'Histoire',
  27: 'Horreur',
  10402: 'Musique',
  9648: 'Mystère',
  10749: 'Romance',
  878: 'SF',
  10770: 'Téléfilm',
  53: 'Thriller',
  10752: 'Guerre',
  37: 'Western',
  // TV
  10759: 'Action/Aventure',
  10762: 'Enfants',
  10763: 'Actualités',
  10764: 'Réalité',
  10765: 'SF/Fantastique',
  10766: 'Soap',
  10767: 'Talk Show',
  10768: 'Guerre/Politique',
};
