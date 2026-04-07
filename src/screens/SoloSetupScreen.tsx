// =============================================
// Écran de configuration mode solo
// =============================================
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  LayoutAnimation,
  Platform as RNPlatform,
  UIManager,
} from 'react-native';

if (RNPlatform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, ContentType, Platform, PLATFORMS } from '../types';
import { colors, typography, spacing, borderRadius } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'SoloSetup'>;

const CONTENT_TYPES: { id: ContentType; label: string; icon: string }[] = [
  { id: 'movie', label: 'Films', icon: '🎬' },
  { id: 'tv', label: 'Séries', icon: '📺' },
  { id: 'both', label: 'Les deux', icon: '🎭' },
];

const MAX_SWIPES_OPTIONS = [10, 20, 30];

// Genres (IDs TMDB)
const GENRES: { id: number; label: string; emoji: string }[] = [
  { id: 28, label: 'Action', emoji: '💥' },
  { id: 35, label: 'Comédie', emoji: '😂' },
  { id: 18, label: 'Drame', emoji: '🎭' },
  { id: 27, label: 'Horreur', emoji: '👻' },
  { id: 878, label: 'SF', emoji: '🚀' },
  { id: 14, label: 'Fantastique', emoji: '🧙' },
  { id: 53, label: 'Thriller', emoji: '🔪' },
  { id: 10749, label: 'Romance', emoji: '❤️' },
  { id: 16, label: 'Animé', emoji: '⛩️' },
  { id: 12, label: 'Aventure', emoji: '🗺️' },
  { id: 80, label: 'Crime', emoji: '🕵️' },
  { id: 99, label: 'Docu', emoji: '🎥' },
  { id: 9648, label: 'Mystère', emoji: '🔍' },
  { id: 10751, label: 'Famille', emoji: '👨‍👩‍👧' },
  { id: 10752, label: 'Guerre', emoji: '⚔️' },
  { id: 36, label: 'Histoire', emoji: '📜' },
  { id: 10402, label: 'Musique', emoji: '🎵' },
  { id: 37, label: 'Western', emoji: '🤠' },
  { id: 10765, label: 'K-Drama', emoji: '🇰🇷' },
  { id: 10762, label: 'Enfants', emoji: '🧸' },
];

export default function SoloSetupScreen() {
  const navigation = useNavigation<Nav>();
  const [contentType, setContentType] = useState<ContentType>('both');
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(['all']);
  const [maxSwipes, setMaxSwipes] = useState(20);
  const [selectedGenres, setSelectedGenres] = useState<number[]>([]);
  const [genresExpanded, setGenresExpanded] = useState(false);

  const togglePlatform = (platform: Platform) => {
    if (platform === 'all') {
      setSelectedPlatforms(['all']);
      return;
    }
    setSelectedPlatforms((prev) => {
      const without = prev.filter((p) => p !== 'all');
      if (without.includes(platform)) {
        const next = without.filter((p) => p !== platform);
        return next.length === 0 ? ['all'] : next;
      }
      return [...without, platform];
    });
  };

  const toggleGenre = (id: number) => {
    setSelectedGenres((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  };

  const toggleGenresExpanded = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setGenresExpanded((v) => !v);
  };

  const handleStart = () => {
    navigation.replace('SoloSwipe', {
      contentType,
      platforms: selectedPlatforms,
      maxSwipes,
      genres: selectedGenres,
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Mode Solo 🎯</Text>
        <Text style={styles.subtitle}>Swipe seul et découvre ton film du soir</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Type de contenu */}
        <View style={styles.section}>
          <Text style={styles.label}>Que veux-tu regarder ?</Text>
          <View style={styles.optionsRow}>
            {CONTENT_TYPES.map((ct) => (
              <TouchableOpacity
                key={ct.id}
                style={[styles.optionCard, contentType === ct.id && styles.optionCardActive]}
                onPress={() => setContentType(ct.id)}
              >
                <Text style={styles.optionIcon}>{ct.icon}</Text>
                <Text
                  style={[
                    styles.optionLabel,
                    contentType === ct.id && styles.optionLabelActive,
                  ]}
                >
                  {ct.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Genres — menu déroulant */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.dropdownHeader} onPress={toggleGenresExpanded} activeOpacity={0.7}>
            <View style={{ gap: 2 }}>
              <Text style={styles.label}>Genres</Text>
              <Text style={styles.labelHint}>
                {selectedGenres.length === 0
                  ? 'Tous les genres'
                  : `${selectedGenres.length} sélectionné${selectedGenres.length > 1 ? 's' : ''}`}
              </Text>
            </View>
            <Text style={[styles.chevron, genresExpanded && styles.chevronUp]}>
              ▼
            </Text>
          </TouchableOpacity>

          {genresExpanded && (
            <View style={styles.genresGrid}>
              {GENRES.map((g) => {
                const isSelected = selectedGenres.includes(g.id);
                return (
                  <TouchableOpacity
                    key={g.id}
                    style={[styles.genreBtn, isSelected && styles.genreBtnActive]}
                    onPress={() => toggleGenre(g.id)}
                  >
                    <Text style={styles.genreEmoji}>{g.emoji}</Text>
                    <Text style={[styles.genreLabel, isSelected && styles.genreLabelActive]}>
                      {g.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Nombre de films */}
        <View style={styles.section}>
          <Text style={styles.label}>Nombre de films à swiper</Text>
          <View style={styles.optionsRow}>
            {MAX_SWIPES_OPTIONS.map((n) => (
              <TouchableOpacity
                key={n}
                style={[styles.countCard, maxSwipes === n && styles.countCardActive]}
                onPress={() => setMaxSwipes(n)}
              >
                <Text style={[styles.countText, maxSwipes === n && styles.countTextActive]}>
                  {n}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Plateformes */}
        <View style={styles.section}>
          <Text style={styles.label}>Plateformes (optionnel)</Text>
          <View style={styles.platformsGrid}>
            {PLATFORMS.map((p) => {
              const isSelected = selectedPlatforms.includes(p.id);
              return (
                <TouchableOpacity
                  key={p.id}
                  style={[
                    styles.platformBtn,
                    isSelected && { borderColor: p.color, backgroundColor: `${p.color}22` },
                  ]}
                  onPress={() => togglePlatform(p.id)}
                >
                  <Text
                    style={[
                      styles.platformText,
                      isSelected && { color: p.color, fontWeight: typography.weights.bold },
                    ]}
                  >
                    {p.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <TouchableOpacity style={styles.startBtn} onPress={handleStart}>
          <Text style={styles.startBtnText}>C'est parti 🚀</Text>
        </TouchableOpacity>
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
  subtitle: { color: colors.textSecondary, fontSize: typography.sizes.base },
  scroll: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing['3xl'],
    gap: spacing.xl,
  },
  section: { gap: spacing.md },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  labelHint: {
    color: colors.textMuted,
    fontWeight: typography.weights.regular,
    textTransform: 'none',
    letterSpacing: 0,
  },
  optionsRow: { flexDirection: 'row', gap: spacing.md },
  optionCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionCardActive: { borderColor: colors.primary, backgroundColor: `${colors.primary}15` },
  optionIcon: { fontSize: 28 },
  optionLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
  },
  optionLabelActive: { color: colors.primary },
  dropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  chevron: {
    color: colors.textMuted,
    fontSize: 12,
  },
  chevronUp: {
    transform: [{ rotate: '180deg' }],
  },
  genresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingTop: spacing.sm },
  genreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  genreBtnActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}20`,
  },
  genreEmoji: { fontSize: 14 },
  genreLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
  },
  genreLabelActive: { color: colors.primary, fontWeight: typography.weights.semiBold },
  countCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.base,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  countCardActive: { borderColor: colors.primary, backgroundColor: `${colors.primary}15` },
  countText: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
  },
  countTextActive: { color: colors.primary },
  platformsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  platformBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  platformText: { color: colors.textSecondary, fontSize: typography.sizes.sm },
  startBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  startBtnText: {
    color: '#fff',
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
  },
});
