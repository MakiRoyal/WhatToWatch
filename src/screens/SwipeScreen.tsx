// =============================================
// Écran de swipe principal (cœur de l'app)
// =============================================
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Alert,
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
import { RootStackParamList } from '../types';
import { useSwipeStore } from '../store/useSwipeStore';
import { useGroupStore } from '../store/useGroupStore';
import { useAuthStore } from '../store/useAuthStore';
import SwipeCard from '../components/SwipeCard';
import { CardSkeleton } from '../components/LoadingSkeleton';
import MatchAnimation from '../components/MatchAnimation';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Swipe'>;
type RouteT = RouteProp<RootStackParamList, 'Swipe'>;

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function SwipeScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { groupId } = route.params;

  const { currentGroup, sessionMovies, addMatch } = useGroupStore();
  const { user } = useAuthStore();
  const {
    currentIndex,
    swipeRight,
    swipeLeft,
    undoSwipe,
    undoAvailable,
    detectedMatch,
    allFinished,
    startListening,
    stopListening,
    reset,
  } = useSwipeStore();

  const [showMatchAnim, setShowMatchAnim] = useState(false);
  const [matchMovieTitle, setMatchMovieTitle] = useState('');
  const [isFinished, setIsFinished] = useState(false);

  const undoOpacity = useSharedValue(0);

  useEffect(() => {
    startListening(groupId);
    return () => stopListening();
  }, [groupId]);

  // Undo animation
  useEffect(() => {
    undoOpacity.value = undoAvailable ? withSpring(1) : withTiming(0, { duration: 300 });
  }, [undoAvailable]);

  // Détection de match (en temps réel)
  useEffect(() => {
    if (detectedMatch && currentGroup && !currentGroup.hideMatchMode) {
      setMatchMovieTitle(detectedMatch.title || detectedMatch.name || '');
      setShowMatchAnim(true);
      addMatch(detectedMatch, currentGroup.members.map((m) => m.id));
    }
  }, [detectedMatch]);

  // Fin de session
  useEffect(() => {
    if (allFinished && !isFinished) {
      setIsFinished(true);

      if (currentGroup?.hideMatchMode) {
        // Mode surprise: révéler le match caché
        navigation.replace('Result', { groupId });
      } else {
        const hasMatch = useSwipeStore.getState().detectedMatch;
        if (hasMatch) {
          navigation.replace('Result', { groupId });
        } else {
          navigation.replace('Negotiation', { groupId });
        }
      }
    }
  }, [allFinished]);

  const handleSwipeRight = useCallback(async (movie: any) => {
    await swipeRight(movie);
  }, [swipeRight]);

  const handleSwipeLeft = useCallback(async (movie: any) => {
    await swipeLeft(movie);
  }, [swipeLeft]);

  const handleCardPress = (movie: any) => {
    navigation.navigate('MovieDetail', {
      movieId: movie.id,
      mediaType: movie.media_type ?? 'movie',
    });
  };

  const handleMatchContinue = () => {
    setShowMatchAnim(false);
  };

  const handleMatchWatch = () => {
    setShowMatchAnim(false);
    navigation.replace('Result', { groupId });
  };

  const undoStyle = useAnimatedStyle(() => ({
    opacity: undoOpacity.value,
    transform: [{ scale: undoOpacity.value }],
  }));

  if (!currentGroup || sessionMovies.length === 0) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.skeletonContainer}>
          <CardSkeleton />
        </View>
      </View>
    );
  }

  const maxSwipes = Math.min(currentGroup.maxSwipes, sessionMovies.length);
  const remaining = maxSwipes - currentIndex;
  const progress = currentIndex / maxSwipes;

  // Cartes visibles (top 3)
  const visibleMovies = sessionMovies.slice(currentIndex, currentIndex + 3);

  return (
    <GestureHandlerRootView style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.groupName}>{currentGroup.name}</Text>
          <Text style={styles.membersText}>
            {currentGroup.members.length} membre{currentGroup.members.length > 1 ? 's' : ''}
          </Text>
        </View>
        <View style={styles.progressContainer}>
          <Text style={styles.progressText}>{currentIndex}/{maxSwipes}</Text>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
          </View>
        </View>
      </View>

      {/* Zone de swipe */}
      <View style={styles.cardArea}>
        {currentIndex >= maxSwipes ? (
          <View style={styles.finishedContainer}>
            <Text style={styles.finishedEmoji}>✅</Text>
            <Text style={styles.finishedTitle}>Tu as fini de swiper !</Text>
            <Text style={styles.finishedSubtitle}>En attente des autres membres...</Text>
          </View>
        ) : visibleMovies.length > 0 ? (
          // Rendre les cartes du bas vers le haut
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
      {currentIndex < maxSwipes && (
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.dislikeBtn]}
            onPress={() => visibleMovies[0] && handleSwipeLeft(visibleMovies[0])}
          >
            <Text style={styles.dislikeIcon}>✕</Text>
          </TouchableOpacity>

          {/* Undo */}
          <Animated.View style={[styles.undoBtnContainer, undoStyle]}>
            <TouchableOpacity style={styles.undoBtn} onPress={undoSwipe}>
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

      {/* Hint swipe */}
      {currentIndex < maxSwipes && visibleMovies.length > 0 && (
        <View style={styles.hintRow}>
          <Text style={styles.hintText}>👈 Passer</Text>
          <Text style={styles.hintTextCenter}>{remaining} restant{remaining > 1 ? 's' : ''}</Text>
          <Text style={styles.hintText}>Aimer 👉</Text>
        </View>
      )}

      {/* Animation Match */}
      {showMatchAnim && (
        <View style={styles.matchOverlay}>
          <MatchAnimation movieTitle={matchMovieTitle} visible={showMatchAnim} />
          <View style={styles.matchButtons}>
            <TouchableOpacity style={styles.matchWatchBtn} onPress={handleMatchWatch}>
              <Text style={styles.matchWatchText}>▶ Regarder maintenant</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.matchContinueBtn} onPress={handleMatchContinue}>
              <Text style={styles.matchContinueText}>Continuer à swiper</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 60,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.base,
  },
  groupName: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    maxWidth: 180,
  },
  membersText: { color: colors.textSecondary, fontSize: typography.sizes.sm, marginTop: 2 },
  progressContainer: { alignItems: 'flex-end', gap: 6 },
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
  cardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  skeletonContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  finishedContainer: {
    alignItems: 'center',
    gap: spacing.md,
  },
  finishedEmoji: { fontSize: 64 },
  finishedTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  finishedSubtitle: { color: colors.textSecondary, fontSize: typography.sizes.base },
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
  undoBtnContainer: {},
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
  matchOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing['2xl'],
    zIndex: 999,
  },
  matchButtons: {
    gap: spacing.md,
    width: '80%',
    marginTop: spacing['5xl'],
  },
  matchWatchBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    alignItems: 'center',
  },
  matchWatchText: {
    color: '#fff',
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
  },
  matchContinueBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    alignItems: 'center',
  },
  matchContinueText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.base,
  },
});
