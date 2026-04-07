// =============================================
// Écran match détecté
// =============================================
import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, StatusBar } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import ConfettiCannon from 'react-native-confetti-cannon';
import { RootStackParamList } from '../types';
import { useGroupStore } from '../store/useGroupStore';
import { getPosterUrl } from '../services/tmdbApi';
import { colors, typography, spacing, borderRadius } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'MatchDetected'>;
type RouteT = RouteProp<RootStackParamList, 'MatchDetected'>;
const { width, height } = Dimensions.get('window');

export default function MatchDetectedScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { groupId, matchId } = route.params;
  const { matches } = useGroupStore();

  const confettiRef = useRef<any>(null);
  const match = matches.find((m) => m.movieId === matchId);

  const scale = useSharedValue(0);
  const titleY = useSharedValue(50);
  const btnOpacity = useSharedValue(0);

  useEffect(() => {
    scale.value = withSpring(1, { damping: 8, stiffness: 80 });
    titleY.value = withDelay(300, withSpring(0));
    btnOpacity.value = withDelay(600, withTiming(1, { duration: 500 }));

    setTimeout(() => confettiRef.current?.shoot(), 200);
  }, []);

  const posterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));
  const titleStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: titleY.value }],
    opacity: titleY.value === 0 ? 1 : 0.5,
  }));
  const btnStyle = useAnimatedStyle(() => ({ opacity: btnOpacity.value }));

  if (!match) return null;

  const movie = match.movie;
  const title = movie.title || movie.name || '';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ConfettiCannon
        ref={confettiRef}
        count={200}
        origin={{ x: width / 2, y: -10 }}
        autoStart={false}
        fadeOut
        colors={['#E50914', '#FFD700', '#4CAF50', '#2196F3', '#FF9800', '#9C27B0']}
      />

      {/* Poster en fond */}
      <Image
        source={{ uri: getPosterUrl(movie.poster_path, 'w500') }}
        style={styles.backdrop}
        contentFit="cover"
        blurRadius={20}
      />
      <LinearGradient
        colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0.95)']}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.content}>
        {/* Badge match */}
        <View style={styles.matchBadge}>
          <Text style={styles.matchEmoji}>🎉</Text>
          <Text style={styles.matchLabel}>MATCH !</Text>
          <Text style={styles.matchEmoji}>🎉</Text>
        </View>

        <Text style={styles.subtitle}>Tout le monde a aimé</Text>

        {/* Affiche */}
        <Animated.View style={[styles.posterContainer, posterStyle]}>
          <Image
            source={{ uri: getPosterUrl(movie.poster_path, 'w342') }}
            style={styles.poster}
            contentFit="cover"
          />
        </Animated.View>

        {/* Titre */}
        <Animated.View style={[styles.titleSection, titleStyle]}>
          <Text style={styles.movieTitle}>{title}</Text>
          <Text style={styles.movieYear}>
            {(movie.release_date || movie.first_air_date || '').slice(0, 4)}
          </Text>
        </Animated.View>

        {/* Boutons */}
        <Animated.View style={[styles.buttons, btnStyle]}>
          <TouchableOpacity
            style={styles.watchBtn}
            onPress={() => navigation.replace('Result', { groupId })}
          >
            <Text style={styles.watchBtnText}>▶ Où regarder ?</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.continueBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.continueBtnText}>Continuer à swiper</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  backdrop: { ...StyleSheet.absoluteFillObject },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing['3xl'],
    gap: spacing.lg,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: `${colors.match}20`,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderWidth: 2,
    borderColor: colors.match,
  },
  matchEmoji: { fontSize: 24 },
  matchLabel: {
    color: colors.match,
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.extraBold,
    letterSpacing: 4,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.base,
  },
  posterContainer: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
    shadowColor: colors.match,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 30,
    elevation: 20,
  },
  poster: {
    width: width * 0.55,
    height: (width * 0.55) * 1.5,
    borderRadius: borderRadius.xl,
  },
  titleSection: { alignItems: 'center', gap: 4 },
  movieTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  movieYear: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
  },
  buttons: { width: '100%', gap: spacing.md, marginTop: spacing.md },
  watchBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    alignItems: 'center',
  },
  watchBtnText: {
    color: '#fff',
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
  },
  continueBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    alignItems: 'center',
  },
  continueBtnText: { color: colors.textSecondary, fontSize: typography.sizes.base },
});
