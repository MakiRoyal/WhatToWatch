// =============================================
// Composant carte swipe (Tinder-like)
// Migré vers Gesture API v2 (RNGH) + Reanimated 4
// =============================================
import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import * as Haptics from 'expo-haptics';
import { Movie } from '../types';
import { getPosterUrl, GENRE_MAP } from '../services/tmdbApi';
import { colors, typography, borderRadius, shadows } from '../theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const CARD_WIDTH = SCREEN_WIDTH * 0.88;
const CARD_HEIGHT = SCREEN_HEIGHT * 0.62;
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.35;
const ROTATION_FACTOR = 15;

interface Props {
  movie: Movie;
  onSwipeRight: (movie: Movie) => void;
  onSwipeLeft: (movie: Movie) => void;
  onPress: (movie: Movie) => void;
  isTop: boolean;
  index: number;
}

export default function SwipeCard({
  movie,
  onSwipeRight,
  onSwipeLeft,
  onPress,
  isTop,
  index,
}: Props) {
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  const triggerHaptic = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  }, []);

  const handleSwipeRight = useCallback(() => {
    triggerHaptic();
    onSwipeRight(movie);
  }, [movie, onSwipeRight, triggerHaptic]);

  const handleSwipeLeft = useCallback(() => {
    triggerHaptic();
    onSwipeLeft(movie);
  }, [movie, onSwipeLeft, triggerHaptic]);

  const panGesture = Gesture.Pan()
    .enabled(isTop)
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY * 0.3;
    })
    .onEnd((event) => {
      const shouldSwipeRight = event.translationX > SWIPE_THRESHOLD;
      const shouldSwipeLeft = event.translationX < -SWIPE_THRESHOLD;

      if (shouldSwipeRight) {
        translateX.value = withTiming(SCREEN_WIDTH * 1.5, { duration: 300 });
        translateY.value = withTiming(event.translationY, { duration: 300 });
        runOnJS(handleSwipeRight)();
      } else if (shouldSwipeLeft) {
        translateX.value = withTiming(-SCREEN_WIDTH * 1.5, { duration: 300 });
        translateY.value = withTiming(event.translationY, { duration: 300 });
        runOnJS(handleSwipeLeft)();
      } else {
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      }
    });

  const cardStyle = useAnimatedStyle(() => {
    const rotate = interpolate(
      translateX.value,
      [-SCREEN_WIDTH, 0, SCREEN_WIDTH],
      [-ROTATION_FACTOR, 0, ROTATION_FACTOR],
      Extrapolation.CLAMP
    );

    const scale = isTop
      ? 1
      : interpolate(index, [1, 2], [0.96, 0.92], Extrapolation.CLAMP);

    const yOffset = isTop ? 0 : index * 8;

    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value + yOffset },
        { rotate: `${rotate}deg` },
        { scale },
      ],
    };
  });

  const likeOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [0, SWIPE_THRESHOLD / 2],
      [0, 1],
      Extrapolation.CLAMP
    ),
  }));

  const dislikeOpacity = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD / 2, 0],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));

  const displayTitle = movie.title || movie.name || 'Titre inconnu';
  const year = (movie.release_date || movie.first_air_date || '').slice(0, 4);
  const topGenreId = movie.genre_ids?.[0];
  const genre = topGenreId ? GENRE_MAP[topGenreId] : null;
  const rating = movie.vote_average?.toFixed(1);

  return (
    <GestureDetector gesture={panGesture}>
      <Animated.View style={[styles.card, cardStyle, !isTop && styles.backCard]}>
        <TouchableOpacity
          activeOpacity={0.95}
          onPress={() => onPress(movie)}
          style={styles.touchable}
        >
          <Image
            source={{ uri: getPosterUrl(movie.poster_path, 'w500') }}
            style={styles.poster}
            contentFit="cover"
            transition={200}
            cachePolicy="memory-disk"
          />

          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.92)']}
            style={styles.gradient}
          />

          <Animated.View style={[styles.overlayLike, likeOpacity]}>
            <Text style={styles.overlayLikeText}>LIKE ❤️</Text>
          </Animated.View>

          <Animated.View style={[styles.overlayDislike, dislikeOpacity]}>
            <Text style={styles.overlayDislikeText}>NOPE 👎</Text>
          </Animated.View>

          <View style={styles.info}>
            <View style={styles.infoTop}>
              <Text style={styles.title} numberOfLines={2}>
                {displayTitle}
              </Text>
              <View style={styles.ratingBadge}>
                <Text style={styles.ratingText}>⭐ {rating}</Text>
              </View>
            </View>

            <View style={styles.metaRow}>
              {year ? <Text style={styles.metaText}>{year}</Text> : null}
              {genre ? (
                <View style={styles.genreBadge}>
                  <Text style={styles.genreText}>{genre}</Text>
                </View>
              ) : null}
              {movie.runtime ? (
                <Text style={styles.metaText}>{movie.runtime} min</Text>
              ) : null}
              {movie.number_of_seasons ? (
                <Text style={styles.metaText}>
                  {movie.number_of_seasons} saison{movie.number_of_seasons > 1 ? 's' : ''}
                </Text>
              ) : null}
            </View>

            <Text style={styles.hint}>Tap pour plus de détails</Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: borderRadius['2xl'],
    overflow: 'hidden',
    backgroundColor: colors.surface,
    position: 'absolute',
    ...shadows.card,
  },
  backCard: {
    position: 'absolute',
  },
  touchable: {
    flex: 1,
  },
  poster: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  overlayLike: {
    position: 'absolute',
    top: 40,
    left: 20,
    borderWidth: 3,
    borderColor: colors.like,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    transform: [{ rotate: '-15deg' }],
  },
  overlayLikeText: {
    color: colors.like,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.extraBold,
  },
  overlayDislike: {
    position: 'absolute',
    top: 40,
    right: 20,
    borderWidth: 3,
    borderColor: colors.dislike,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    transform: [{ rotate: '15deg' }],
  },
  overlayDislikeText: {
    color: colors.dislike,
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.extraBold,
  },
  info: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    gap: 8,
  },
  infoTop: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    color: colors.textPrimary,
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.extraBold,
    flex: 1,
  },
  ratingBadge: {
    backgroundColor: 'rgba(245,197,24,0.2)',
    borderRadius: borderRadius.md,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ratingText: {
    color: colors.accent,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },
  genreBadge: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: borderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  genreText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
  },
  hint: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    textAlign: 'center',
    marginTop: 4,
  },
});
