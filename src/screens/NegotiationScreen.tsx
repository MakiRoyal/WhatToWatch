// =============================================
// Écran de négociation (pas de match unanime)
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
} from 'react-native-reanimated';
import { RootStackParamList } from '../types';
import { useSwipeStore } from '../store/useSwipeStore';
import { useGroupStore } from '../store/useGroupStore';
import { useAuthStore } from '../store/useAuthStore';
import { getPosterUrl } from '../services/tmdbApi';
import { updateGroupStatus, saveMatch } from '../services/firebaseService';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Negotiation'>;
type RouteT = RouteProp<RootStackParamList, 'Negotiation'>;
const { width } = Dimensions.get('window');

export default function NegotiationScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteT>();
  const { groupId } = route.params;

  const { compromises } = useSwipeStore();
  const { currentGroup, addMatch } = useGroupStore();
  const { user } = useAuthStore();

  const [votes, setVotes] = useState<Record<number, string[]>>({});
  const [selected, setSelected] = useState<number | null>(null);

  const isAdmin = user?.id === currentGroup?.adminId;

  const handleVote = async (movieId: number) => {
    if (!user || !currentGroup) return;

    setVotes((prev) => {
      const existing = prev[movieId] ?? [];
      if (existing.includes(user.id)) return prev;
      return { ...prev, [movieId]: [...existing, user.id] };
    });

    // Vote majoritaire: si > 50% ont voté pour ce film
    const total = currentGroup.members.length;
    const currentVotes = (votes[movieId]?.length ?? 0) + 1;

    if (currentVotes > total / 2) {
      setSelected(movieId);
      const compromise = compromises.find((c) => c.movie.id === movieId);
      if (compromise) {
        await addMatch(compromise.movie, compromise.likedBy);
        await updateGroupStatus(groupId, 'finished');
        setTimeout(() => navigation.replace('Result', { groupId }), 1500);
      }
    }
  };

  const handleAdminPick = async (movieId: number) => {
    const compromise = compromises.find((c) => c.movie.id === movieId);
    if (!compromise) return;

    setSelected(movieId);
    await addMatch(compromise.movie, compromise.likedBy);
    await updateGroupStatus(groupId, 'finished');
    setTimeout(() => navigation.replace('Result', { groupId }), 1000);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.emoji}>🤝</Text>
        <Text style={styles.title}>Mode Négociation</Text>
        <Text style={styles.subtitle}>
          Aucun match unanime. Voici les meilleurs compromis basés sur vos goûts.
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {compromises.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>😅</Text>
            <Text style={styles.emptyText}>
              Vraiment pas d'accord... Essayez avec moins de filtres !
            </Text>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => navigation.replace('Welcome' as any)}
            >
              <Text style={styles.retryBtnText}>Recommencer</Text>
            </TouchableOpacity>
          </View>
        ) : (
          compromises.map((compromise, idx) => {
            const movieId = compromise.movie.id;
            const voteCount = votes[movieId]?.length ?? 0;
            const totalMembers = currentGroup?.members.length ?? 1;
            const votePercent = Math.round((voteCount / totalMembers) * 100);
            const hasVoted = votes[movieId]?.includes(user?.id ?? '') ?? false;
            const isWinner = selected === movieId;

            const title = compromise.movie.title || compromise.movie.name || '';
            const year = (compromise.movie.release_date || compromise.movie.first_air_date || '').slice(0, 4);

            return (
              <View
                key={movieId}
                style={[styles.card, isWinner && styles.cardWinner]}
              >
                {/* Rang */}
                <View style={styles.rankBadge}>
                  <Text style={styles.rankText}>{['🥇', '🥈', '🥉'][idx] ?? `#${idx + 1}`}</Text>
                </View>

                <View style={styles.cardContent}>
                  {/* Affiche */}
                  <Image
                    source={{ uri: getPosterUrl(compromise.movie.poster_path, 'w185') }}
                    style={styles.poster}
                    contentFit="cover"
                  />

                  {/* Infos */}
                  <View style={styles.info}>
                    <Text style={styles.movieTitle} numberOfLines={2}>{title}</Text>
                    <Text style={styles.movieYear}>{year}</Text>

                    {/* Score de compatibilité */}
                    <View style={styles.scoreRow}>
                      <View style={styles.scoreBar}>
                        <View
                          style={[
                            styles.scoreFill,
                            { width: `${compromise.compatibilityScore}%` },
                            compromise.compatibilityScore > 70
                              ? styles.scoreHigh
                              : compromise.compatibilityScore > 40
                              ? styles.scoreMid
                              : styles.scoreLow,
                          ]}
                        />
                      </View>
                      <Text style={styles.scoreText}>{compromise.compatibilityScore}%</Text>
                    </View>

                    <Text style={styles.reason} numberOfLines={2}>
                      💡 {compromise.reason}
                    </Text>

                    {/* Votes */}
                    <View style={styles.voteRow}>
                      <Text style={styles.voteCount}>
                        {voteCount}/{totalMembers} vote{voteCount > 1 ? 's' : ''}
                      </Text>
                      {votePercent > 0 && (
                        <View style={styles.voteBar}>
                          <View style={[styles.voteFill, { width: `${votePercent}%` }]} />
                        </View>
                      )}
                    </View>
                  </View>
                </View>

                {/* Boutons vote */}
                <View style={styles.cardActions}>
                  {isAdmin ? (
                    <TouchableOpacity
                      style={[styles.voteBtn, isWinner && styles.voteBtnWinner]}
                      onPress={() => handleAdminPick(movieId)}
                      disabled={!!selected}
                    >
                      <Text style={styles.voteBtnText}>
                        {isWinner ? '✓ Sélectionné !' : 'Choisir ce film'}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      style={[
                        styles.voteBtn,
                        hasVoted && styles.voteBtnVoted,
                        isWinner && styles.voteBtnWinner,
                      ]}
                      onPress={() => handleVote(movieId)}
                      disabled={hasVoted || !!selected}
                    >
                      <Text style={styles.voteBtnText}>
                        {isWinner ? '🎉 Ce film a gagné !' : hasVoted ? '✓ Voté' : 'Voter pour ce film'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    paddingTop: 60,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  emoji: { fontSize: 48 },
  title: {
    fontSize: typography.sizes['2xl'],
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing['3xl'],
    gap: spacing.lg,
  },
  emptyState: { alignItems: 'center', gap: spacing.lg, marginTop: spacing['3xl'] },
  emptyEmoji: { fontSize: 64 },
  emptyText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.base,
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing['2xl'],
  },
  retryBtnText: { color: '#fff', fontWeight: typography.weights.bold, fontSize: typography.sizes.base },
  card: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    ...shadows.md,
  },
  cardWinner: { borderColor: colors.match, borderWidth: 2 },
  rankBadge: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    zIndex: 1,
  },
  rankText: { fontSize: 24 },
  cardContent: {
    flexDirection: 'row',
    padding: spacing.base,
    gap: spacing.md,
  },
  poster: {
    width: 80,
    height: 120,
    borderRadius: borderRadius.md,
    marginTop: spacing.lg,
  },
  info: { flex: 1, gap: spacing.sm, justifyContent: 'center' },
  movieTitle: {
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  movieYear: { color: colors.textSecondary, fontSize: typography.sizes.xs },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  scoreBar: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  scoreFill: { height: '100%', borderRadius: borderRadius.full },
  scoreHigh: { backgroundColor: colors.like },
  scoreMid: { backgroundColor: colors.accent },
  scoreLow: { backgroundColor: colors.dislike },
  scoreText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    minWidth: 36,
  },
  reason: { color: colors.textSecondary, fontSize: typography.sizes.xs, lineHeight: 16 },
  voteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  voteCount: { color: colors.textMuted, fontSize: typography.sizes.xs, minWidth: 60 },
  voteBar: {
    flex: 1,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  voteFill: { height: '100%', backgroundColor: colors.accentBlue, borderRadius: borderRadius.full },
  cardActions: { paddingHorizontal: spacing.base, paddingBottom: spacing.base },
  voteBtn: {
    backgroundColor: colors.surfaceVariant,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  voteBtnVoted: { backgroundColor: `${colors.like}20`, borderColor: colors.like },
  voteBtnWinner: { backgroundColor: `${colors.match}20`, borderColor: colors.match },
  voteBtnText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
  },
});
