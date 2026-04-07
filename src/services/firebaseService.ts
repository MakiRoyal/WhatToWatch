// =============================================
// Service Firebase (Firestore + Realtime DB)
// =============================================
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  onSnapshot,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  where,
  arrayUnion,
  increment,
  deleteDoc,
  Unsubscribe,
} from 'firebase/firestore';
import {
  ref,
  set,
  get,
  update,
  onValue,
  off,
  push,
  serverTimestamp as rtdbTimestamp,
} from 'firebase/database';
import { db, rtdb } from '../config/firebase';
import { Group, User, SwipeData, Match, ChatMessage, Movie, ContentType, Platform } from '../types';

// =============================================
// GÉNÉRATION CODE DE GROUPE
// =============================================
export function generateGroupCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// =============================================
// GESTION DES GROUPES (Firestore)
// =============================================

export async function createGroup(params: {
  adminId: string;
  adminPseudo: string;
  name: string;
  contentType: ContentType;
  platforms: Platform[];
  hideMatchMode: boolean;
  movies: Movie[];
}): Promise<Group> {
  const code = generateGroupCode();

  // Vérifier que le code n'est pas déjà utilisé
  const existing = await getGroupByCode(code);
  if (existing) return createGroup(params); // Retry si collision

  const admin: User = {
    id: params.adminId,
    pseudo: params.adminPseudo,
    avatarColor: getAvatarColor(params.adminId),
  };

  const group: Omit<Group, 'id'> = {
    code,
    name: params.name,
    adminId: params.adminId,
    contentType: params.contentType,
    platforms: params.platforms,
    members: [admin],
    status: 'waiting',
    hideMatchMode: params.hideMatchMode,
    createdAt: Date.now(),
    maxSwipes: 20,
  };

  const groupRef = doc(collection(db, 'groups'));
  await setDoc(groupRef, group);

  // Stocker les films de la session dans Realtime DB (plus rapide)
  await set(ref(rtdb, `sessions/${groupRef.id}/movies`), params.movies);
  await set(ref(rtdb, `sessions/${groupRef.id}/status`), 'waiting');

  return { ...group, id: groupRef.id };
}

export async function getGroupByCode(code: string): Promise<Group | null> {
  const q = query(collection(db, 'groups'), where('code', '==', code));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const docSnap = snap.docs[0];
  return { id: docSnap.id, ...docSnap.data() } as Group;
}

export async function getGroupById(id: string): Promise<Group | null> {
  const docSnap = await getDoc(doc(db, 'groups', id));
  if (!docSnap.exists()) return null;
  return { id: docSnap.id, ...docSnap.data() } as Group;
}

export async function joinGroup(groupId: string, user: User): Promise<void> {
  const groupRef = doc(db, 'groups', groupId);
  await updateDoc(groupRef, {
    members: arrayUnion(user),
  });
}

export async function startSession(groupId: string): Promise<void> {
  await updateDoc(doc(db, 'groups', groupId), { status: 'swiping' });
  await set(ref(rtdb, `sessions/${groupId}/status`), 'swiping');
}

export async function updateGroupStatus(
  groupId: string,
  status: Group['status']
): Promise<void> {
  await updateDoc(doc(db, 'groups', groupId), { status });
  await set(ref(rtdb, `sessions/${groupId}/status`), status);
}

// Écoute temps réel du groupe
export function subscribeToGroup(
  groupId: string,
  callback: (group: Group) => void
): Unsubscribe {
  return onSnapshot(doc(db, 'groups', groupId), (snap) => {
    if (snap.exists()) {
      callback({ id: snap.id, ...snap.data() } as Group);
    }
  });
}

// =============================================
// FILMS DE SESSION (Realtime DB)
// =============================================

export async function getSessionMovies(groupId: string): Promise<Movie[]> {
  const snap = await get(ref(rtdb, `sessions/${groupId}/movies`));
  if (!snap.exists()) return [];
  return snap.val() as Movie[];
}

// =============================================
// SWIPES (Realtime DB - temps réel)
// =============================================

export async function recordSwipe(
  groupId: string,
  userId: string,
  movieId: number,
  liked: boolean
): Promise<void> {
  const swipeRef = ref(rtdb, `sessions/${groupId}/swipes/${userId}`);
  const snap = await get(swipeRef);
  const current: SwipeData = snap.exists()
    ? snap.val()
    : { userId, likes: [], dislikes: [], swipeCount: 0, finished: false };

  if (liked) {
    current.likes = [...(current.likes || []), movieId];
  } else {
    current.dislikes = [...(current.dislikes || []), movieId];
  }
  current.swipeCount = (current.swipeCount || 0) + 1;

  await set(swipeRef, current);
}

export async function undoLastSwipe(
  groupId: string,
  userId: string,
  movieId: number
): Promise<void> {
  const swipeRef = ref(rtdb, `sessions/${groupId}/swipes/${userId}`);
  const snap = await get(swipeRef);
  if (!snap.exists()) return;

  const current: SwipeData = snap.val();
  current.likes = current.likes.filter((id) => id !== movieId);
  current.dislikes = current.dislikes.filter((id) => id !== movieId);
  current.swipeCount = Math.max(0, current.swipeCount - 1);

  await set(swipeRef, current);
}

export async function markUserFinished(groupId: string, userId: string): Promise<void> {
  await update(ref(rtdb, `sessions/${groupId}/swipes/${userId}`), {
    finished: true,
  });
}

export function subscribeToSwipes(
  groupId: string,
  callback: (swipes: Record<string, SwipeData>) => void
): () => void {
  const swipesRef = ref(rtdb, `sessions/${groupId}/swipes`);
  const handler = (snap: any) => {
    if (snap.exists()) callback(snap.val());
    else callback({});
  };
  onValue(swipesRef, handler);
  return () => off(swipesRef, 'value', handler);
}

// =============================================
// MATCH DETECTION
// =============================================

export async function saveMatch(
  groupId: string,
  movie: Movie,
  likedBy: string[]
): Promise<void> {
  const match: Omit<Match, 'movieId'> & { movieId: number } = {
    movieId: movie.id,
    movie,
    timestamp: Date.now(),
    likedBy,
  };

  // Firestore pour persistance
  await addDoc(collection(db, 'groups', groupId, 'matches'), match);

  // Realtime DB pour notification immédiate
  await set(ref(rtdb, `sessions/${groupId}/latestMatch`), match);
}

export function subscribeToMatches(
  groupId: string,
  callback: (match: Match) => void
): () => void {
  const matchRef = ref(rtdb, `sessions/${groupId}/latestMatch`);
  const handler = (snap: any) => {
    if (snap.exists()) callback(snap.val() as Match);
  };
  onValue(matchRef, handler);
  return () => off(matchRef, 'value', handler);
}

export async function getSessionMatches(groupId: string): Promise<Match[]> {
  const snap = await getDocs(
    query(collection(db, 'groups', groupId, 'matches'), orderBy('timestamp', 'asc'))
  );
  return snap.docs.map((d) => d.data() as Match);
}

// =============================================
// CHAT (Realtime DB)
// =============================================

export async function sendChatMessage(
  groupId: string,
  message: Omit<ChatMessage, 'id' | 'timestamp'>
): Promise<void> {
  const chatRef = ref(rtdb, `sessions/${groupId}/chat`);
  await push(chatRef, {
    ...message,
    timestamp: Date.now(),
  });
}

export function subscribeToChatMessages(
  groupId: string,
  callback: (messages: ChatMessage[]) => void
): () => void {
  const chatRef = ref(rtdb, `sessions/${groupId}/chat`);
  const handler = (snap: any) => {
    if (!snap.exists()) {
      callback([]);
      return;
    }
    const obj = snap.val();
    const messages: ChatMessage[] = Object.entries(obj).map(([id, val]) => ({
      id,
      ...(val as Omit<ChatMessage, 'id'>),
    }));
    callback(messages.sort((a, b) => a.timestamp - b.timestamp));
  };
  onValue(chatRef, handler);
  return () => off(chatRef, 'value', handler);
}

// =============================================
// HISTORIQUE UTILISATEUR (Firestore)
// =============================================

export async function saveUserHistory(
  userId: string,
  groupId: string,
  movie: Movie
): Promise<void> {
  const histRef = doc(db, 'users', userId, 'history', `${groupId}_${movie.id}`);
  await setDoc(histRef, {
    groupId,
    movie,
    watchedAt: Date.now(),
  });
}

export async function getUserHistory(userId: string) {
  const snap = await getDocs(
    query(collection(db, 'users', userId, 'history'), orderBy('watchedAt', 'desc'))
  );
  return snap.docs.map((d) => d.data());
}

// =============================================
// STATS UTILISATEUR
// =============================================

export async function updateUserStats(
  userId: string,
  updates: {
    totalSwipes?: number;
    totalMatches?: number;
    totalSessions?: number;
    likedGenres?: number[];
  }
): Promise<void> {
  const statsRef = doc(db, 'users', userId, 'stats', 'global');
  const toUpdate: Record<string, any> = {};

  if (updates.totalSwipes) toUpdate.totalSwipes = increment(updates.totalSwipes);
  if (updates.totalMatches) toUpdate.totalMatches = increment(updates.totalMatches);
  if (updates.totalSessions) toUpdate.totalSessions = increment(updates.totalSessions);

  if (updates.likedGenres) {
    updates.likedGenres.forEach((gId) => {
      toUpdate[`genrePreferences.${gId}`] = increment(1);
    });
  }

  try {
    await updateDoc(statsRef, toUpdate);
  } catch {
    await setDoc(statsRef, {
      totalSwipes: updates.totalSwipes ?? 0,
      totalMatches: updates.totalMatches ?? 0,
      totalSessions: updates.totalSessions ?? 0,
      genrePreferences: {},
    });
  }
}

export async function getUserStats(userId: string) {
  const snap = await getDoc(doc(db, 'users', userId, 'stats', 'global'));
  return snap.exists() ? snap.data() : null;
}

// =============================================
// HELPERS
// =============================================

export function getAvatarColor(userId: string): string {
  const colors = [
    '#E91E63', '#9C27B0', '#3F51B5', '#2196F3',
    '#009688', '#4CAF50', '#FF9800', '#FF5722',
  ];
  const index =
    userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
  return colors[index];
}

// Algorithme de détection de match
export function detectMatch(
  swipes: Record<string, SwipeData>,
  memberIds: string[],
  movies: Movie[]
): Movie | null {
  for (const movie of movies) {
    const allLiked = memberIds.every((uid) => {
      const userSwipes = swipes[uid];
      return userSwipes?.likes?.includes(movie.id);
    });
    if (allLiked) return movie;
  }
  return null;
}

// Algorithme de compromis
export function calculateCompromises(
  swipes: Record<string, SwipeData>,
  members: User[],
  movies: Movie[]
): Array<{ movie: Movie; score: number; reason: string; likedBy: string[] }> {
  const results: Array<{ movie: Movie; score: number; reason: string; likedBy: string[] }> = [];

  for (const movie of movies) {
    const likedBy: string[] = [];
    const dislikedBy: string[] = [];
    let notSeen: string[] = [];

    members.forEach((member) => {
      const userSwipes = swipes[member.id];
      if (!userSwipes) {
        notSeen.push(member.id);
        return;
      }
      if (userSwipes.likes?.includes(movie.id)) {
        likedBy.push(member.id);
      } else if (userSwipes.dislikes?.includes(movie.id)) {
        dislikedBy.push(member.id);
      } else {
        notSeen.push(member.id);
      }
    });

    const score = Math.round(
      (likedBy.length / members.length) * 100 -
        (dislikedBy.length / members.length) * 30
    );

    if (score > 0 && likedBy.length >= 1) {
      const likedPseudos = likedBy
        .map((id) => members.find((m) => m.id === id)?.pseudo ?? 'Quelqu\'un')
        .join(' et ');

      results.push({
        movie,
        score: Math.min(99, score),
        reason: `${likedPseudos} ${likedBy.length > 1 ? 'ont' : 'a'} aimé ce film`,
        likedBy,
      });
    }
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
