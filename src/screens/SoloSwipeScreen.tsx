// =============================================
// Écran de swipe solo (pas de Firebase)
// =============================================
import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { RootStackParamList, Movie } from '../types';
import { loadSessionMovies } from '../services/tmdbApi';
import SwipeCard from '../components/SwipeCard';
import { CardSkeleton } from '../components/LoadingSkeleton';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'SoloSwipe'>;
type RouteT = RouteProp<RootStackParamList, 'SoloSwipe'>;

const UNDO_TIMEOUT = 5000;
let undoTimer: ReturnType<typeof setTimeout> | null = null;

export default function SoloSwipeScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { contentType, platforms, maxSwipes, genres } = route.params;

  const [movies, setMovies] = useState<Movie[]>([]);
  const [likedMovies, setLikedMovies] = useState<Movie[]>([]);
  const likedMoviesRef = useRef<Movie[]>([]); // ref pour éviter closure stale
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSwipedMovie, setLastSwipedMovie] = useState<Movie | null>(null);
  const [undoAvailable, setUndoAvailable] = useState(false);
  const [lastWasLike, setLastWasLike] = useState(false);

  const undoOpacity = useSharedValue(0);
  const undoStyle = useAnimatedStyle(() => ({
    opacity: undoOpacity.value,
    transform: [{ scale: undoOpacity.value }],
  }));

  useEffect(() => {
    loadSessionMovies({ contentType, platforms, genres, page: 1 }, maxSwipes)
      .then((m) => {
        setMovies(m);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    undoOpacity.value = undoAvailable ? withSpring(1) : withTiming(0, { duration: 300 });
  }, [undoAvailable]);

  const startUndoTimer = (movie: Movie, wasLike: boolean) => {
    setLastSwipedMovie(movie);
    setLastWasLike(wasLike);
    setUndoAvailable(true);
    if (undoTimer) clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
      setUndoAvailable(false);
      setLastSwipedMovie(null);
    }, UNDO_TIMEOUT);
  };

  const handleSwipeRight = useCallback(async (movie: Movie) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLikedMovies((prev) => {
      const next = [...prev, movie];
      likedMoviesRef.current = next;
      return next;
    });
    startUndoTimer(movie, true);
    setCurrentIndex((i) => i + 1);
  }, []);

  const handleSwipeLeft = useCallback(async (movie: Movie) => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    startUndoTimer(movie, false);
    setCurrentIndex((i) => i + 1);
  }, []);

  const handleUndo = () => {
    if (!undoAvailable || !lastSwipedMovie) return;
    if (undoTimer) clearTimeout(undoTimer);
    if (lastWasLike) {
      setLikedMovies((prev) => {
        const next = prev.filter((m) => m.id !== lastSwipedMovie.id);
        likedMoviesRef.current = next;
        return next;
      });
    }
    setCurrentIndex((i) => Math.max(0, i - 1));
    setUndoAvailable(false);
    setLastSwipedMovie(null);
  };

  const handleCardPress = (movie: Movie) => {
    navigation.navigate('MovieDetail', {
      movieId: movie.id,
      mediaType: movie.media_type ?? 'movie',
    });
  };

  const handleFinish = () => {
    // Utiliser la ref pour éviter un closure stale sur likedMovies
    navigation.replace('SoloResult', { likedMovies: JSON.stringify(likedMoviesRef.current) });
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Chargement des films...</Text>
      </View>
    );
  }

  const remaining = maxSwipes - currentIndex;
  const progress = currentIndex / maxSwipes;
  const visibleMovies = movies.slice(currentIndex, currentIndex + 3);
  const isDone = currentIndex >= Math.min(maxSwipes, movies.length);

  return (
    <GestureHandlerRootView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Mode Solo 🎯</Text>
          <Text style={styles.subtitle}>Swipe pour trouver ton film</Text>
        </View>
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>{currentIndex}/{Math.min(maxSwipes, movies.length)}</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${Math.min(progress * 100, 100)}%` }]} />
          </View>
          <Text style={styles.likeCount}>❤️ {likedMovies.length} aimé{likedMovies.length > 1 ? 's' : ''}</Text>
        </View>
      </View>

      {/* Zone de swipe */}
      <View style={styles.cardArea}>
        {isDone ? (
          <View style={styles.doneContainer}>
            <Text style={styles.doneEmoji}>✅</Text>
            <Text style={styles.doneTitle}>Tu as tout swipé !</Text>
            <Text style={styles.doneSubtitle}>
              {likedMovies.length > 0
                ? `${likedMovies.length} film${likedMovies.length > 1 ? 's' : ''} dans ta liste`
                : "Aucun film liké... T'es difficile !"}
            </Text>
            <TouchableOpacity style={styles.seeResultsBtn} onPress={handleFinish}>
              <Text style={styles.seeResultsBtnText}>Voir mes films 🎬</Text>
            </TouchableOpacity>
          </View>
        ) : visibleMovies.length > 0 ? (
          [...visibleMovies].reverse().map((movie, reversedIdx) => {
            const idx = visibleMovies.length - 1 - reversedIdx;
            return (
              <SwipeCard
                key={`${movie.id}-${currentIndex + idx}`}
                movie={movie}
                onSwipeRight={handleSwipeRight}
                onSwipeLeft={handleSwipeLeft}
                onPress={handleCardPress}
                isTop={idx === 0}
                index={idx}
              />
            );
          })
        ) : (
          <CardSkeleton />
        )}
      </View>

      {/* Boutons d'action */}
      {!isDone && (
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.dislikeBtn]}
            onPress={() => visibleMovies[0] && handleSwipeLeft(visibleMovies[0])}
          >
            <Text style={styles.dislikeIcon}>✕</Text>
          </TouchableOpacity>

          <Animated.View style={undoStyle}>
            <TouchableOpacity style={styles.undoBtn} onPress={handleUndo}>
              <Text style={styles.undoIcon}>↩</Text>
            </TouchableOpacity>
          </Animated.View>

          <TouchableOpacity
            style={[styles.actionBtn, styles.likeBtn]}
            onPress={() => visibleMovies[0] && handleSwipeRight(visibleMovies[0])}
          >
            <Text style={styles.likeIcon}>♥</Text>
          </TouchableOpacity>
        </View>
      )}

      {!isDone && (
        <View style={styles.hintRow}>
          <Text style={styles.hintText}>👈 Passer</Text>
          <Text style={styles.hintTextCenter}>{remaining} restant{remaining > 1 ? 's' : ''}</Text>
          <Text style={styles.hintText}>Aimer 👉</Text>
        </View>
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { justifyContent: 'center', alignItems: 'center', gap: spacing.lg },
  loadingText: { color: colors.textSecondary, fontSize: typography.sizes.base },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 60,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.base,
  },
  title: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  subtitle: { color: colors.textSecondary, fontSize: typography.sizes.sm, marginTop: 2 },
  progressContainer: { alignItems: 'flex-end', gap: 4 },
  progressText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
  },
  progressBar: {
    width: 100,
    height: 4,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.full,
  },
  likeCount: { color: colors.like, fontSize: typography.sizes.xs },
  cardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneContainer: {
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  doneEmoji: { fontSize: 64 },
  doneTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  doneSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.base,
    textAlign: 'center',
  },
  seeResultsBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    paddingHorizontal: spacing['3xl'],
    marginTop: spacing.md,
  },
  seeResultsBtnText: {
    color: '#fff',
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingBottom: spacing['2xl'],
    gap: spacing.base,
  },
  actionBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.md,
  },
  dislikeBtn: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.dislike },
  likeBtn: { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.like },
  dislikeIcon: { color: colors.dislike, fontSize: 26, fontWeight: 'bold' },
  likeIcon: { color: colors.like, fontSize: 26 },
  undoBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  undoIcon: { color: colors.accent, fontSize: 20 },
  hintRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing['3xl'],
    paddingBottom: spacing.xl,
  },
  hintText: { color: colors.textMuted, fontSize: typography.sizes.xs },
  hintTextCenter: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semiBold,
  },
});
