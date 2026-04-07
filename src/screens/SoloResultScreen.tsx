// =============================================
// Résultat mode solo — liste des films likés
// =============================================
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { RootStackParamList, Movie } from '../types';
import { getPosterUrl, getBackdropUrl, GENRE_MAP } from '../services/tmdbApi';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'SoloResult'>;
type RouteT = RouteProp<RootStackParamList, 'SoloResult'>;

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - spacing.xl * 2 - spacing.md) / 2;

export default function SoloResultScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const raw = route.params?.likedMovies;
  const movies: Movie[] = raw && raw !== 'undefined' ? JSON.parse(raw) : [];

  const headerOpacity = useSharedValue(0);
  const listOpacity = useSharedValue(0);

  const headerStyle = useAnimatedStyle(() => ({ opacity: headerOpacity.value }));
  const listStyle = useAnimatedStyle(() => ({ opacity: listOpacity.value }));

  useEffect(() => {
    headerOpacity.value = withTiming(1, { duration: 500 });
    listOpacity.value = withDelay(300, withTiming(1, { duration: 500 }));
  }, []);

  const handleRestart = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
  };

  const handleMoviePress = (movie: Movie) => {
    navigation.navigate('MovieDetail', {
      movieId: movie.id,
      mediaType: movie.media_type ?? 'movie',
    });
  };

  const handleNewSolo = () => {
    navigation.replace('SoloSetup');
  };

  if (movies.length === 0) {
    return (
      <View style={[styles.container, styles.centered]}>
        <StatusBar barStyle="light-content" />
        <Text style={styles.emptyEmoji}>😅</Text>
        <Text style={styles.emptyTitle}>Aucun film liké</Text>
        <Text style={styles.emptySubtitle}>T'es vraiment difficile...</Text>
        <TouchableOpacity style={styles.primaryBtn} onPress={handleNewSolo}>
          <Text style={styles.primaryBtnText}>Réessayer avec d'autres filtres</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.ghostBtn} onPress={handleRestart}>
          <Text style={styles.ghostBtnText}>Retour à l'accueil</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Hero — premier film en avant */}
      <Animated.View style={headerStyle}>
        <View style={styles.heroContainer}>
          <Image
            source={{ uri: getBackdropUrl(movies[0].backdrop_path, 'w780') }}
            style={styles.heroBackdrop}
            contentFit="cover"
          />
          <LinearGradient
            colors={['transparent', colors.background]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroContent}>
            <View style={styles.heroTextBlock}>
              <Text style={styles.heroLabel}>🎯 Mode Solo · {movies.length} film{movies.length > 1 ? 's' : ''} aimé{movies.length > 1 ? 's' : ''}</Text>
              <Text style={styles.heroTitle} numberOfLines={2}>
                {movies[0].title || movies[0].name}
              </Text>
              <View style={styles.heroMeta}>
                <Text style={styles.heroRating}>⭐ {movies[0].vote_average.toFixed(1)}</Text>
                {movies[0].genre_ids.slice(0, 2).map((id) =>
                  GENRE_MAP[id] ? (
                    <View key={id} style={styles.genrePill}>
                      <Text style={styles.genrePillText}>{GENRE_MAP[id]}</Text>
                    </View>
                  ) : null
                )}
              </View>
            </View>
            <TouchableOpacity
              style={styles.heroBtn}
              onPress={() => handleMoviePress(movies[0])}
            >
              <Text style={styles.heroBtnText}>Voir les détails →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>

      {/* Liste en grille */}
      <Animated.View style={[{ flex: 1 }, listStyle]}>
        <FlatList
          data={movies.slice(1)} // Premier déjà affiché en hero
          keyExtractor={(item) => String(item.id)}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.gridRow}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            movies.length > 1 ? (
              <Text style={styles.sectionLabel}>Autres films aimés</Text>
            ) : null
          }
          ListFooterComponent={
            <View style={styles.footer}>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleNewSolo}>
                <Text style={styles.primaryBtnText}>🎯 Nouvelle session solo</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.ghostBtn} onPress={handleRestart}>
                <Text style={styles.ghostBtnText}>Retour à l'accueil</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item, index }) => (
            <TouchableOpacity
              style={styles.gridCard}
              onPress={() => handleMoviePress(item)}
              activeOpacity={0.85}
            >
              <Image
                source={{ uri: getPosterUrl(item.poster_path, 'w342') }}
                style={styles.gridPoster}
                contentFit="cover"
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.85)']}
                style={styles.gridGradient}
              />
              <View style={styles.gridInfo}>
                <Text style={styles.gridTitle} numberOfLines={2}>
                  {item.title || item.name}
                </Text>
                <Text style={styles.gridRating}>⭐ {item.vote_average.toFixed(1)}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { justifyContent: 'center', alignItems: 'center', gap: spacing.lg, paddingHorizontal: spacing.xl },
  emptyEmoji: { fontSize: 64 },
  emptyTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  emptySubtitle: { color: colors.textSecondary, fontSize: typography.sizes.base },

  // Hero
  heroContainer: {
    height: 280,
    position: 'relative',
  },
  heroBackdrop: { width: '100%', height: '100%' },
  heroContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.xl,
    gap: spacing.md,
  },
  heroTextBlock: { gap: spacing.sm },
  heroLabel: {
    color: colors.primary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
    lineHeight: 30,
  },
  heroMeta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' },
  heroRating: { color: colors.accent, fontSize: typography.sizes.sm, fontWeight: typography.weights.semiBold },
  genrePill: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  genrePillText: { color: colors.textPrimary, fontSize: typography.sizes.xs },
  heroBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  heroBtnText: {
    color: '#fff',
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },

  // Grid
  sectionLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  grid: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing['3xl'],
  },
  gridRow: { gap: spacing.md, marginBottom: spacing.md },
  gridCard: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.5,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.md,
  },
  gridPoster: { width: '100%', height: '100%' },
  gridGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '55%',
  },
  gridInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.sm,
    gap: 2,
  },
  gridTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    lineHeight: 14,
  },
  gridRating: { color: colors.accent, fontSize: typography.sizes.xs },

  // Footer buttons
  footer: { gap: spacing.md, paddingTop: spacing.lg },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
  },
  ghostBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    alignItems: 'center',
  },
  ghostBtnText: { color: colors.textSecondary, fontSize: typography.sizes.base },
});
