// =============================================
// Écran de recherche (films, séries, animés…)
// =============================================
import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  FlatList,
  StatusBar,
  Dimensions,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, Movie } from '../types';
import { searchContent, getPosterUrl } from '../services/tmdbApi';
import { colors, typography, spacing, borderRadius, shadows } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Search'>;

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - spacing.xl * 2 - spacing.md) / 2;

const SUGGESTIONS = [
  { label: 'Animé', query: 'anime' },
  { label: 'K-Drama', query: 'korean drama' },
  { label: 'Marvel', query: 'Marvel' },
  { label: 'Netflix', query: 'Netflix original' },
  { label: 'Disney', query: 'Disney' },
  { label: 'Horreur', query: 'horror' },
];

export default function SearchScreen() {
  const navigation = useNavigation<Nav>();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Movie[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<TextInput>(null);

  const runSearch = useCallback(async (text: string) => {
    if (!text.trim()) {
      setResults([]);
      setIsLoading(false);
      setHasSearched(false);
      return;
    }
    setIsLoading(true);
    try {
      const r = await searchContent(text);
      setResults(r);
      setHasSearched(true);
    } catch {
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleChange = (text: string) => {
    setQuery(text);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!text.trim()) {
      setResults([]);
      setIsLoading(false);
      setHasSearched(false);
      return;
    }
    setIsLoading(true);
    debounceRef.current = setTimeout(() => runSearch(text), 400);
  };

  const handleSuggestion = (q: string) => {
    setQuery(q);
    Keyboard.dismiss();
    runSearch(q);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setHasSearched(false);
    inputRef.current?.focus();
  };

  const handleMoviePress = (movie: Movie) => {
    Keyboard.dismiss();
    navigation.navigate('MovieDetail', {
      movieId: movie.id,
      mediaType: movie.media_type ?? 'movie',
    });
  };

  const renderItem = ({ item }: { item: Movie }) => {
    const year = (item.release_date || item.first_air_date || '').slice(0, 4);
    const isTV = item.media_type === 'tv';
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => handleMoviePress(item)}
        activeOpacity={0.85}
      >
        <Image
          source={{ uri: getPosterUrl(item.poster_path, 'w342') }}
          style={styles.poster}
          contentFit="cover"
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.9)']}
          style={styles.gradient}
        />
        <View style={styles.cardInfo}>
          <View style={[styles.badge, isTV ? styles.badgeTV : styles.badgeMovie]}>
            <Text style={styles.badgeText}>{isTV ? 'Série' : 'Film'}</Text>
          </View>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {item.title || item.name}
          </Text>
          <View style={styles.cardMeta}>
            {year ? <Text style={styles.cardYear}>{year}</Text> : null}
            {item.vote_average > 0 ? (
              <Text style={styles.cardRating}>⭐ {item.vote_average.toFixed(1)}</Text>
            ) : null}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>←</Text>
        </TouchableOpacity>

        <View style={styles.inputWrapper}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder="Film, série, animé…"
            placeholderTextColor={colors.textMuted}
            value={query}
            onChangeText={handleChange}
            autoFocus
            returnKeyType="search"
            onSubmitEditing={() => runSearch(query)}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Contenu */}
      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.loadingText}>Recherche en cours…</Text>
        </View>
      ) : !hasSearched ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyEmoji}>🎬</Text>
          <Text style={styles.emptyTitle}>Que cherches-tu ?</Text>
          <Text style={styles.emptySubtitle}>Films, séries, animés, K-dramas…</Text>
          <View style={styles.suggestions}>
            {SUGGESTIONS.map((s) => (
              <TouchableOpacity
                key={s.query}
                style={styles.suggestionChip}
                onPress={() => handleSuggestion(s.query)}
              >
                <Text style={styles.suggestionText}>{s.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : results.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.emptyEmoji}>😕</Text>
          <Text style={styles.emptyTitle}>Aucun résultat</Text>
          <Text style={styles.emptySubtitle}>Essaie un autre titre ou mot-clé</Text>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={(item) => `${item.id}-${item.media_type}`}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.gridRow}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <Text style={styles.resultsCount}>
              {results.length} résultat{results.length > 1 ? 's' : ''} pour "{query}"
            </Text>
          }
          renderItem={renderItem}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 56,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {
    color: colors.textPrimary,
    fontSize: 22,
  },
  inputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  searchIcon: { fontSize: 16 },
  input: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: typography.sizes.base,
    paddingVertical: spacing.md,
  },
  clearBtn: {
    padding: 4,
  },
  clearText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    paddingTop: spacing['3xl'],
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
  emptyEmoji: { fontSize: 56 },
  emptyTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  emptySubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.base,
    textAlign: 'center',
  },
  suggestions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  suggestionChip: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.full,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  suggestionText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
  },
  resultsCount: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semiBold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    paddingBottom: spacing.md,
  },
  grid: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing['3xl'],
  },
  gridRow: { gap: spacing.md, marginBottom: spacing.md },
  card: {
    width: CARD_WIDTH,
    height: CARD_WIDTH * 1.55,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.md,
  },
  poster: { width: '100%', height: '100%' },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  cardInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.sm,
    gap: 3,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: borderRadius.sm,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginBottom: 2,
  },
  badgeMovie: { backgroundColor: 'rgba(229,9,20,0.85)' },
  badgeTV: { backgroundColor: 'rgba(0,114,210,0.85)' },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    lineHeight: 14,
  },
  cardMeta: { flexDirection: 'row', gap: spacing.sm },
  cardYear: { color: colors.textMuted, fontSize: 10 },
  cardRating: { color: colors.accent, fontSize: 10 },
});
