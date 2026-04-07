// =============================================
// Écran détail film (modale)
// =============================================
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList, MovieDetail } from '../types';
import { getMovieDetail, getPosterUrl, getBackdropUrl, getTrailerKey, getWatchProvidersForCountry } from '../services/tmdbApi';

// Deep links pour les apps de streaming (provider_id TMDB → liens)
const PROVIDER_LINKS: Record<number, { appScheme: string; webUrl: string; color: string }> = {
  8:   { appScheme: 'netflix://',           webUrl: 'https://www.netflix.com',          color: '#E50914' },
  337: { appScheme: 'disneyplus://',        webUrl: 'https://www.disneyplus.com',        color: '#0072D2' },
  119: { appScheme: 'aiv://',               webUrl: 'https://www.primevideo.com',         color: '#00A8E1' },
  350: { appScheme: 'videos://',            webUrl: 'https://tv.apple.com',              color: '#555555' },
  384: { appScheme: 'hbomax://',            webUrl: 'https://www.max.com',               color: '#002BE7' },
  381: { appScheme: 'canalplus://',         webUrl: 'https://www.canalplus.com',         color: '#000000' },
  531: { appScheme: 'paramountplus://',     webUrl: 'https://www.paramountplus.com',     color: '#0064FF' },
  283: { appScheme: 'crunchyroll://',       webUrl: 'https://www.crunchyroll.com',       color: '#F47521' },
  15:  { appScheme: 'hulu://',              webUrl: 'https://www.hulu.com',              color: '#1CE783' },
  2:   { appScheme: 'appletv://',           webUrl: 'https://tv.apple.com',              color: '#333333' },
  // Anime
  681: { appScheme: 'adn://',              webUrl: 'https://animationdigitalnetwork.fr', color: '#00AEEF' },
  269: { appScheme: 'funimation://',        webUrl: 'https://www.funimation.com',        color: '#410099' },
  // Autres FR
  56:  { appScheme: 'ocs://',              webUrl: 'https://www.ocs.fr',                color: '#FF6B00' },
  314: { appScheme: 'filmo://',             webUrl: 'https://www.filmotv.fr',            color: '#C8A84B' },
};
import { colors, typography, spacing, borderRadius } from '../theme';

type RouteT = RouteProp<RootStackParamList, 'MovieDetail'>;
const { width, height } = Dimensions.get('window');

export default function MovieDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteT>();
  const { movieId, mediaType } = route.params;

  const [detail, setDetail] = useState<MovieDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const openProvider = async (providerId: number) => {
    const link = PROVIDER_LINKS[providerId];
    if (!link) return;
    const canOpen = await Linking.canOpenURL(link.appScheme);
    Linking.openURL(canOpen ? link.appScheme : link.webUrl);
  };

  useEffect(() => {
    getMovieDetail(movieId, mediaType)
      .then((d) => { setDetail(d); setIsLoading(false); })
      .catch(() => setIsLoading(false));
  }, [movieId, mediaType]);

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!detail) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={{ color: colors.textSecondary }}>Film introuvable</Text>
      </View>
    );
  }

  const title = detail.title || detail.name || '';
  const year = (detail.release_date || detail.first_air_date || '').slice(0, 4);
  const trailerKey = getTrailerKey(detail.videos ?? undefined);
  const allProviders = getWatchProvidersForCountry(detail.watch_providers)?.flatrate ?? [];
  const providers = allProviders.filter((p) => p.provider_id in PROVIDER_LINKS);
  const director = detail.credits?.crew?.find((c) => c.job === 'Director');
  const cast = detail.credits?.cast?.slice(0, 6) ?? [];

  return (
    <View style={styles.container}>
      {/* Bouton fermer */}
      <TouchableOpacity
        style={styles.closeBtn}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.closeBtnText}>✕</Text>
      </TouchableOpacity>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Backdrop */}
        <View style={styles.backdropContainer}>
          <Image
            source={{ uri: getBackdropUrl(detail.backdrop_path, 'w780') }}
            style={styles.backdrop}
            contentFit="cover"
          />
          <LinearGradient
            colors={['transparent', colors.background]}
            style={styles.backdropGradient}
          />
        </View>

        <View style={styles.content}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Image
              source={{ uri: getPosterUrl(detail.poster_path, 'w342') }}
              style={styles.poster}
              contentFit="cover"
            />
            <View style={styles.headerInfo}>
              <Text style={styles.title}>{title}</Text>

              {detail.tagline ? (
                <Text style={styles.tagline}>"{detail.tagline}"</Text>
              ) : null}

              <View style={styles.metaRow}>
                {year ? <Text style={styles.metaText}>{year}</Text> : null}
                <Text style={styles.metaSep}>·</Text>
                <Text style={styles.metaText}>⭐ {detail.vote_average?.toFixed(1)}</Text>
                {detail.runtime ? (
                  <>
                    <Text style={styles.metaSep}>·</Text>
                    <Text style={styles.metaText}>{detail.runtime} min</Text>
                  </>
                ) : null}
              </View>

              {detail.genres && (
                <View style={styles.genresRow}>
                  {detail.genres.slice(0, 3).map((g) => (
                    <View key={g.id} style={styles.genrePill}>
                      <Text style={styles.genrePillText}>{g.name}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>

          {/* Synopsis */}
          {detail.overview ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Synopsis</Text>
              <Text style={styles.overview}>{detail.overview}</Text>
            </View>
          ) : null}

          {/* Équipe */}
          {director && (
            <View style={styles.inlineInfo}>
              <Text style={styles.inlineLabel}>Réalisateur</Text>
              <Text style={styles.inlineValue}>{director.name}</Text>
            </View>
          )}

          {cast.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Casting</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.castRow}>
                  {cast.map((actor) => (
                    <View key={actor.id} style={styles.castCard}>
                      {actor.profile_path ? (
                        <Image
                          source={{ uri: `https://image.tmdb.org/t/p/w185${actor.profile_path}` }}
                          style={styles.castPhoto}
                          contentFit="cover"
                        />
                      ) : (
                        <View style={styles.castPhotoPlaceholder}>
                          <Text style={styles.castPhotoPlaceholderText}>
                            {actor.name[0]}
                          </Text>
                        </View>
                      )}
                      <Text style={styles.castName} numberOfLines={2}>{actor.name}</Text>
                      <Text style={styles.castCharacter} numberOfLines={1}>{actor.character}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </View>
          )}

          {/* Où regarder */}
          {providers.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Disponible sur</Text>
              <View style={styles.providersRow}>
                {providers.map((p) => {
                  const link = PROVIDER_LINKS[p.provider_id];
                  return (
                    <TouchableOpacity
                      key={p.provider_id}
                      style={[styles.providerItem, { borderColor: link?.color ?? colors.border }]}
                      onPress={() => openProvider(p.provider_id)}
                      activeOpacity={0.75}
                    >
                      <Image
                        source={{ uri: `https://image.tmdb.org/t/p/w45${p.logo_path}` }}
                        style={styles.providerLogo}
                        contentFit="contain"
                      />
                      <Text style={styles.providerName} numberOfLines={1}>{p.provider_name}</Text>
                      <Text style={[styles.providerOpen, { color: link?.color ?? colors.primary }]}>Ouvrir →</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {/* Trailer */}
          {trailerKey && (
            <TouchableOpacity
              style={styles.trailerBtn}
              onPress={() =>
                Linking.openURL(`https://www.youtube.com/watch?v=${trailerKey}`)
              }
            >
              <Text style={styles.trailerIcon}>▶</Text>
              <Text style={styles.trailerText}>Voir le trailer sur YouTube</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  closeBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 100,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtnText: { color: '#fff', fontSize: 18 },
  backdropContainer: { height: height * 0.3, position: 'relative' },
  backdrop: { width: '100%', height: '100%' },
  backdropGradient: { position: 'absolute', bottom: 0, left: 0, right: 0, height: '70%' },
  content: { paddingHorizontal: spacing.xl, paddingBottom: spacing['3xl'], gap: spacing.lg, marginTop: -spacing['2xl'] },
  headerRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-end' },
  poster: { width: 100, height: 150, borderRadius: borderRadius.lg },
  headerInfo: { flex: 1, gap: spacing.sm, paddingBottom: spacing.sm },
  title: { fontSize: typography.sizes.lg, fontWeight: typography.weights.extraBold, color: colors.textPrimary },
  tagline: { color: colors.textMuted, fontSize: typography.sizes.xs, fontStyle: 'italic' },
  metaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  metaText: { color: colors.textSecondary, fontSize: typography.sizes.xs },
  metaSep: { color: colors.textMuted },
  genresRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  genrePill: { backgroundColor: colors.surfaceVariant, borderRadius: borderRadius.full, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  genrePillText: { color: colors.textSecondary, fontSize: typography.sizes.xs },
  section: { gap: spacing.sm },
  sectionTitle: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semiBold, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 },
  overview: { color: colors.textSecondary, fontSize: typography.sizes.sm, lineHeight: 22 },
  inlineInfo: { flexDirection: 'row', gap: spacing.md },
  inlineLabel: { color: colors.textMuted, fontSize: typography.sizes.sm, width: 100 },
  inlineValue: { color: colors.textSecondary, fontSize: typography.sizes.sm, flex: 1 },
  castRow: { flexDirection: 'row', gap: spacing.md, paddingRight: spacing.xl },
  castCard: { width: 80, alignItems: 'center', gap: 4 },
  castPhoto: { width: 60, height: 80, borderRadius: borderRadius.md },
  castPhotoPlaceholder: { width: 60, height: 80, borderRadius: borderRadius.md, backgroundColor: colors.surfaceVariant, justifyContent: 'center', alignItems: 'center' },
  castPhotoPlaceholderText: { color: colors.textSecondary, fontSize: 24 },
  castName: { color: colors.textPrimary, fontSize: typography.sizes.xs, textAlign: 'center', fontWeight: typography.weights.semiBold },
  castCharacter: { color: colors.textMuted, fontSize: typography.sizes.xs, textAlign: 'center' },
  providersRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  providerItem: {
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    width: 80,
  },
  providerLogo: { width: 40, height: 40, borderRadius: borderRadius.sm },
  providerName: { color: colors.textSecondary, fontSize: 10, textAlign: 'center' },
  providerOpen: { fontSize: 10, fontWeight: '700', textAlign: 'center' },
  trailerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    backgroundColor: '#FF0000',
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.md,
  },
  trailerIcon: { color: '#fff', fontSize: 20 },
  trailerText: { color: '#fff', fontSize: typography.sizes.base, fontWeight: typography.weights.semiBold },
});
