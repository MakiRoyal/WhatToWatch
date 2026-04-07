// =============================================
// Écran résultat final
// =============================================
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Dimensions,
  Linking,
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
import { RootStackParamList, MovieDetail, WatchProvider } from '../types';
import { useGroupStore } from '../store/useGroupStore';
import { useSwipeStore } from '../store/useSwipeStore';
import { useHistoryStore } from '../store/useHistoryStore';
import { getMovieDetail, getPosterUrl, getBackdropUrl, getWatchProvidersForCountry, getTrailerKey } from '../services/tmdbApi';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Result'>;
type RouteT = RouteProp<RootStackParamList, 'Result'>;
const { width, height } = Dimensions.get('window');

const PLATFORM_COLORS: Record<string, string> = {
  Netflix: '#E50914',
  'Disney Plus': '#0072D2',
  'Amazon Prime Video': '#00A8E1',
  'Apple TV Plus': '#555555',
  Max: '#002BE7',
  'Canal+': '#000000',
};

export default function ResultScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { groupId } = route.params;

  const { matches, currentGroup } = useGroupStore();
  const { detectedMatch: storeMatch } = useSwipeStore();
  const { addToHistory } = useHistoryStore();

  const [detail, setDetail] = useState<MovieDetail | null>(null);
  const [providers, setProviders] = useState<WatchProvider[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showSurprise, setShowSurprise] = useState(currentGroup?.hideMatchMode ?? false);

  const posterScale = useSharedValue(0.8);
  const contentOpacity = useSharedValue(0);
  const surpriseScale = useSharedValue(1);

  // Le premier match ou le match détecté
  const targetMatch = matches[0] ?? (storeMatch ? { movie: storeMatch } : null);
  const movie = targetMatch?.movie;

  useEffect(() => {
    if (!movie) return;

    addToHistory(groupId, movie);

    getMovieDetail(movie.id, movie.media_type ?? 'movie')
      .then((d) => {
        setDetail(d);
        const prov = getWatchProvidersForCountry(d.watch_providers);
        setProviders(prov?.flatrate ?? []);
        setIsLoading(false);

        posterScale.value = withSpring(1, { damping: 8 });
        contentOpacity.value = withDelay(300, withTiming(1, { duration: 600 }));
      })
      .catch(() => setIsLoading(false));
  }, [movie?.id]);

  const posterStyle = useAnimatedStyle(() => ({
    transform: [{ scale: posterScale.value }],
  }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: contentOpacity.value }));

  const handleTrailer = () => {
    const key = getTrailerKey(detail?.videos ?? undefined);
    if (key) {
      Linking.openURL(`https://www.youtube.com/watch?v=${key}`);
    }
  };

  const handleRestart = () => {
    useSwipeStore.getState().reset();
    navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
  };

  if (showSurprise) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={styles.surpriseContainer}>
          <Text style={styles.surpriseEmoji}>🎁</Text>
          <Text style={styles.surpriseTitle}>Votre film surprise est...</Text>
          <TouchableOpacity
            style={styles.revealBtn}
            onPress={() => setShowSurprise(false)}
          >
            <Text style={styles.revealBtnText}>Révéler ! 🎬</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (!movie) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text style={styles.noMatchText}>Aucun match trouvé...</Text>
        <TouchableOpacity style={styles.restartBtn} onPress={handleRestart}>
          <Text style={styles.restartBtnText}>Recommencer</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const title = detail?.title || detail?.name || movie.title || movie.name || '';
  const year = (detail?.release_date || detail?.first_air_date || '').slice(0, 4);
  const rating = (detail?.vote_average ?? movie.vote_average)?.toFixed(1);
  const overview = detail?.overview || movie.overview || '';
  const director = detail?.credits?.crew?.find((c) => c.job === 'Director');
  const cast = detail?.credits?.cast?.slice(0, 4) ?? [];
  const trailerKey = getTrailerKey(detail?.videos ?? undefined);
  const hasMultipleMatches = matches.length > 1;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" translucent />

      {/* Backdrop */}
      <View style={styles.backdropContainer}>
        <Image
          source={{ uri: getBackdropUrl(detail?.backdrop_path ?? movie.backdrop_path, 'w780') }}
          style={styles.backdrop}
          contentFit="cover"
        />
        <LinearGradient
          colors={['transparent', colors.background]}
          style={styles.backdropGradient}
        />
      </View>

      <View style={styles.content}>
        {/* Poster + infos principales */}
        <View style={styles.mainSection}>
          <Animated.View style={[shadows.card, posterStyle]}>
            <Image
              source={{ uri: getPosterUrl(movie.poster_path, 'w342') }}
              style={styles.poster}
              contentFit="cover"
            />
          </Animated.View>

          <Animated.View style={[styles.mainInfo, contentStyle]}>
            {/* Badge match */}
            <View style={styles.matchBadge}>
              <Text style={styles.matchBadgeText}>🎉 MATCH</Text>
            </View>

            <Text style={styles.title}>{title}</Text>

            <View style={styles.metaRow}>
              {year ? <Text style={styles.metaText}>{year}</Text> : null}
              <Text style={styles.metaSep}>·</Text>
              <Text style={styles.metaText}>⭐ {rating}</Text>
              {detail?.runtime ? (
                <>
                  <Text style={styles.metaSep}>·</Text>
                  <Text style={styles.metaText}>{detail.runtime} min</Text>
                </>
              ) : null}
              {detail?.number_of_seasons ? (
                <>
                  <Text style={styles.metaSep}>·</Text>
                  <Text style={styles.metaText}>
                    {detail.number_of_seasons} saison{detail.number_of_seasons > 1 ? 's' : ''}
                  </Text>
                </>
              ) : null}
            </View>

            {/* Genres */}
            {detail?.genres && (
              <View style={styles.genresRow}>
                {detail.genres.slice(0, 3).map((g) => (
                  <View key={g.id} style={styles.genrePill}>
                    <Text style={styles.genrePillText}>{g.name}</Text>
                  </View>
                ))}
              </View>
            )}
          </Animated.View>
        </View>

        <Animated.View style={[styles.detailSection, contentStyle]}>
          {/* Synopsis */}
          {overview ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Synopsis</Text>
              <Text style={styles.overview}>{overview}</Text>
            </View>
          ) : null}

          {/* Réalisateur / Cast */}
          {director && (
            <View style={styles.inlineInfo}>
              <Text style={styles.inlineLabel}>Réalisateur</Text>
              <Text style={styles.inlineValue}>{director.name}</Text>
            </View>
          )}

          {cast.length > 0 && (
            <View style={styles.inlineInfo}>
              <Text style={styles.inlineLabel}>Casting</Text>
              <Text style={styles.inlineValue}>{cast.map((c) => c.name).join(', ')}</Text>
            </View>
          )}

          {/* Où regarder */}
          {providers.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>📺 Où regarder</Text>
              <View style={styles.providersRow}>
                {providers.map((p) => (
                  <View
                    key={p.provider_id}
                    style={[
                      styles.providerBadge,
                      {
                        backgroundColor:
                          `${PLATFORM_COLORS[p.provider_name] ?? colors.surface}22`,
                        borderColor:
                          PLATFORM_COLORS[p.provider_name] ?? colors.border,
                      },
                    ]}
                  >
                    <Image
                      source={{
                        uri: `https://image.tmdb.org/t/p/w45${p.logo_path}`,
                      }}
                      style={styles.providerLogo}
                      contentFit="contain"
                    />
                    <Text style={styles.providerName}>{p.provider_name}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {providers.length === 0 && !isLoading && (
            <View style={styles.noProviders}>
              <Text style={styles.noProvidersText}>
                Disponibilité streaming non trouvée en France
              </Text>
            </View>
          )}

          {/* Bouton trailer */}
          {trailerKey && (
            <TouchableOpacity style={styles.trailerBtn} onPress={handleTrailer}>
              <Text style={styles.trailerBtnText}>▶ Voir le trailer</Text>
            </TouchableOpacity>
          )}
        </Animated.View>

        {/* Actions finales */}
        <View style={styles.actionsSection}>
          {hasMultipleMatches && (
            <TouchableOpacity
              style={styles.otherMatchesBtn}
              onPress={() => {/* Afficher la liste des matchs */}}
            >
              <Text style={styles.otherMatchesBtnText}>
                📋 {matches.length - 1} autre{matches.length > 2 ? 's' : ''} match{matches.length > 2 ? 's' : ''}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.restartBtnFull} onPress={handleRestart}>
            <Text style={styles.restartBtnFullText}>🔄 Relancer une session</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.historyBtn}
            onPress={() => navigation.navigate('History')}
          >
            <Text style={styles.historyBtnText}>📊 Voir mon historique</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centered: { justifyContent: 'center', alignItems: 'center' },
  backdropContainer: {
    height: height * 0.35,
    position: 'relative',
  },
  backdrop: {
    width: '100%',
    height: '100%',
  },
  backdropGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  content: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing['3xl'],
    gap: spacing.xl,
    marginTop: -spacing['3xl'],
  },
  mainSection: {
    flexDirection: 'row',
    gap: spacing.base,
    alignItems: 'flex-end',
  },
  poster: {
    width: 120,
    height: 180,
    borderRadius: borderRadius.lg,
  },
  mainInfo: {
    flex: 1,
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  matchBadge: {
    backgroundColor: `${colors.match}20`,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.match,
  },
  matchBadgeText: {
    color: colors.match,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  title: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  metaText: { color: colors.textSecondary, fontSize: typography.sizes.sm },
  metaSep: { color: colors.textMuted },
  genresRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  genrePill: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
  },
  genrePillText: { color: colors.textSecondary, fontSize: typography.sizes.xs },
  detailSection: { gap: spacing.lg },
  section: { gap: spacing.sm },
  sectionTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  overview: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    lineHeight: 22,
  },
  inlineInfo: { flexDirection: 'row', gap: spacing.md },
  inlineLabel: {
    color: colors.textMuted,
    fontSize: typography.sizes.sm,
    width: 100,
  },
  inlineValue: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    flex: 1,
  },
  providersRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  providerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderWidth: 1,
  },
  providerLogo: { width: 24, height: 24, borderRadius: 4 },
  providerName: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semiBold,
  },
  noProviders: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
  },
  noProvidersText: { color: colors.textMuted, fontSize: typography.sizes.sm },
  trailerBtn: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  trailerBtnText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.semiBold,
  },
  actionsSection: { gap: spacing.md },
  otherMatchesBtn: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  otherMatchesBtnText: { color: colors.textSecondary, fontSize: typography.sizes.sm },
  restartBtnFull: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    alignItems: 'center',
  },
  restartBtnFullText: {
    color: '#fff',
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
  },
  historyBtn: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    alignItems: 'center',
  },
  historyBtnText: { color: colors.textSecondary, fontSize: typography.sizes.base },
  surpriseContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xl,
    paddingHorizontal: spacing.xl,
  },
  surpriseEmoji: { fontSize: 80 },
  surpriseTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  revealBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.base,
    paddingHorizontal: spacing['3xl'],
  },
  revealBtnText: {
    color: '#fff',
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
  },
  noMatchText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.lg,
    marginBottom: spacing.xl,
  },
  restartBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing['2xl'],
  },
  restartBtnText: { color: '#fff', fontWeight: typography.weights.bold, fontSize: typography.sizes.base },
});
