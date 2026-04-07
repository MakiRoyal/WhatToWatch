// =============================================
// Écran historique & statistiques
// =============================================
import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { useHistoryStore } from '../store/useHistoryStore';
import { getPosterUrl } from '../services/tmdbApi';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

const { width } = Dimensions.get('window');

export default function HistoryScreen() {
  const navigation = useNavigation();
  const { history, stats, isLoading, loadHistory, loadStats, getTopGenres } = useHistoryStore();

  useEffect(() => {
    loadHistory();
    loadStats();
  }, []);

  const topGenres = getTopGenres();
  const maxGenreCount = topGenres[0]?.count ?? 1;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Mon Historique</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Stats globales */}
        {stats && (
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalSwipes}</Text>
              <Text style={styles.statLabel}>Swipes</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalMatches}</Text>
              <Text style={styles.statLabel}>Matchs</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalSessions}</Text>
              <Text style={styles.statLabel}>Sessions</Text>
            </View>
          </View>
        )}

        {/* Badges */}
        {stats && stats.badges.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🏆 Badges débloqués</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.badgesRow}>
                {stats.badges.map((badge) => (
                  <View key={badge.id} style={styles.badgeCard}>
                    <Text style={styles.badgeIcon}>{badge.icon}</Text>
                    <Text style={styles.badgeName}>{badge.name}</Text>
                    <Text style={styles.badgeDesc}>{badge.description}</Text>
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Genres préférés */}
        {topGenres.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🎭 Tes genres préférés</Text>
            <View style={styles.genresList}>
              {topGenres.map((genre, idx) => (
                <View key={genre.name} style={styles.genreRow}>
                  <Text style={styles.genreRank}>#{idx + 1}</Text>
                  <Text style={styles.genreName}>{genre.name}</Text>
                  <View style={styles.genreBarContainer}>
                    <View
                      style={[
                        styles.genreBar,
                        {
                          width: `${(genre.count / maxGenreCount) * 100}%`,
                          backgroundColor: [
                            colors.primary,
                            '#9C27B0',
                            '#2196F3',
                            '#009688',
                            '#FF9800',
                          ][idx],
                        },
                      ]}
                    />
                  </View>
                  <Text style={styles.genreCount}>{genre.count}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Historique des films */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎬 Films regardés</Text>

          {history.length === 0 && (
            <View style={styles.emptyState}>
              <Text style={styles.emptyEmoji}>🍿</Text>
              <Text style={styles.emptyText}>
                Aucun film regardé pour l'instant. Lance une session !
              </Text>
            </View>
          )}

          <View style={styles.historyGrid}>
            {history.map((entry, idx) => (
              <TouchableOpacity
                key={`${entry.groupId}-${entry.movie.id}-${idx}`}
                style={styles.historyItem}
                onPress={() =>
                  navigation.navigate('MovieDetail' as any, {
                    movieId: entry.movie.id,
                    mediaType: entry.movie.media_type ?? 'movie',
                  })
                }
              >
                <Image
                  source={{ uri: getPosterUrl(entry.movie.poster_path, 'w185') }}
                  style={styles.historyPoster}
                  contentFit="cover"
                />
                <View style={styles.historyInfo}>
                  <Text style={styles.historyTitle} numberOfLines={2}>
                    {entry.movie.title || entry.movie.name}
                  </Text>
                  <Text style={styles.historyDate}>
                    {new Date(entry.watchedAt).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingTop: 60,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.base,
    gap: spacing.sm,
  },
  backBtn: { alignSelf: 'flex-start' },
  backText: { color: colors.primary, fontSize: typography.sizes.base },
  title: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing['3xl'],
    gap: spacing.xl,
  },
  statsGrid: { flexDirection: 'row', gap: spacing.md },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontSize: typography.sizes['3xl'],
    fontWeight: typography.weights.extraBold,
    color: colors.primary,
  },
  statLabel: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  section: { gap: spacing.md },
  sectionTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  badgesRow: { flexDirection: 'row', gap: spacing.md, paddingRight: spacing.xl },
  badgeCard: {
    width: 120,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeIcon: { fontSize: 36 },
  badgeName: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  badgeDesc: {
    fontSize: typography.sizes.xs,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  genresList: { gap: spacing.sm },
  genreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  genreRank: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    width: 24,
    textAlign: 'right',
  },
  genreName: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    width: 80,
  },
  genreBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  genreBar: { height: '100%', borderRadius: borderRadius.full },
  genreCount: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    width: 30,
    textAlign: 'right',
  },
  emptyState: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing['2xl'],
  },
  emptyEmoji: { fontSize: 48 },
  emptyText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
  },
  historyGrid: { gap: spacing.md },
  historyItem: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.sm,
  },
  historyPoster: { width: 60, height: 90 },
  historyInfo: {
    flex: 1,
    padding: spacing.md,
    justifyContent: 'center',
    gap: 4,
  },
  historyTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
    color: colors.textPrimary,
  },
  historyDate: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
  },
});
