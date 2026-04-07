// =============================================
// Mode Date Night (couple)
// =============================================
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StatusBar,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList, ContentType, Platform, PLATFORMS } from '../types';
import { useGroupStore } from '../store/useGroupStore';
import { useAuthStore } from '../store/useAuthStore';
import { colors, typography, spacing, borderRadius } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'DateNight'>;

export default function DateNightScreen() {
  const navigation = useNavigation<Nav>();
  const { createNewGroup, isLoading } = useGroupStore();
  const { user, setPseudo } = useAuthStore();

  const [pseudo1, setPseudo1] = useState(user?.pseudo ?? '');
  const [pseudo2, setPseudo2] = useState('');
  const [contentType, setContentType] = useState<ContentType>('movie');
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(['all']);
  const [hideMatch, setHideMatch] = useState(false);

  const togglePlatform = (p: Platform) => {
    if (p === 'all') { setSelectedPlatforms(['all']); return; }
    setSelectedPlatforms((prev) => {
      const without = prev.filter((x) => x !== 'all');
      if (without.includes(p)) {
        const next = without.filter((x) => x !== p);
        return next.length === 0 ? ['all'] : next;
      }
      return [...without, p];
    });
  };

  const handleStart = async () => {
    if (!pseudo1.trim() || !pseudo2.trim()) {
      Alert.alert('Prénoms requis', 'Entrez les deux prénoms.');
      return;
    }

    setPseudo(pseudo1.trim());

    try {
      const group = await createNewGroup({
        name: `Date Night: ${pseudo1} & ${pseudo2}`,
        contentType,
        platforms: selectedPlatforms,
        hideMatchMode: hideMatch,
      });
      navigation.replace('Waiting', { groupId: group.id });
    } catch (err: any) {
      Alert.alert('Erreur', err.message);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.emoji}>❤️</Text>
        <Text style={styles.title}>Mode Date Night</Text>
        <Text style={styles.subtitle}>Pour les couples qui veulent une soirée parfaite</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Prénoms */}
        <View style={styles.section}>
          <Text style={styles.label}>Vos prénoms</Text>
          <View style={styles.namesRow}>
            <TextInput
              style={[styles.input, styles.inputHalf]}
              placeholder="Ton prénom"
              placeholderTextColor={colors.textMuted}
              value={pseudo1}
              onChangeText={setPseudo1}
              maxLength={15}
            />
            <Text style={styles.andText}>et</Text>
            <TextInput
              style={[styles.input, styles.inputHalf]}
              placeholder="Son prénom"
              placeholderTextColor={colors.textMuted}
              value={pseudo2}
              onChangeText={setPseudo2}
              maxLength={15}
            />
          </View>
        </View>

        {/* Type */}
        <View style={styles.section}>
          <Text style={styles.label}>Envie de...</Text>
          <View style={styles.typeRow}>
            {(['movie', 'tv', 'both'] as ContentType[]).map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.typePill, contentType === t && styles.typePillActive]}
                onPress={() => setContentType(t)}
              >
                <Text style={[styles.typePillText, contentType === t && styles.typePillTextActive]}>
                  {t === 'movie' ? '🎬 Film' : t === 'tv' ? '📺 Série' : '🎭 Les deux'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Plateformes */}
        <View style={styles.section}>
          <Text style={styles.label}>Plateformes</Text>
          <View style={styles.platformsRow}>
            {PLATFORMS.map((p) => {
              const sel = selectedPlatforms.includes(p.id);
              return (
                <TouchableOpacity
                  key={p.id}
                  style={[styles.platformPill, sel && { borderColor: p.color, backgroundColor: `${p.color}22` }]}
                  onPress={() => togglePlatform(p.id)}
                >
                  <Text style={[styles.platformPillText, sel && { color: p.color }]}>{p.name}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Surprise mode */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[styles.toggleRow, hideMatch && styles.toggleRowActive]}
            onPress={() => setHideMatch((v) => !v)}
          >
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>🎁 Mode Surprise</Text>
              <Text style={styles.toggleDesc}>Le film reste caché jusqu'au moment de le regarder ensemble</Text>
            </View>
            <View style={[styles.toggle, hideMatch && styles.toggleOn]}>
              <View style={[styles.toggleThumb, hideMatch && styles.toggleThumbOn]} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Fonctionnalités Date Night */}
        <View style={styles.featuresBox}>
          <Text style={styles.featuresTitle}>✨ Fonctionnalités Date Night</Text>
          <View style={styles.featuresList}>
            {[
              '❤️ Partage le code avec ton/ta partenaire',
              '🎬 Swipez chacun de votre côté',
              '✅ Match = film parfait pour vous deux',
              '📺 Voir où regarder instantanément',
            ].map((f) => (
              <Text key={f} style={styles.featureItem}>{f}</Text>
            ))}
          </View>
        </View>

        {/* Bouton */}
        <TouchableOpacity
          style={[styles.startBtn, isLoading && styles.startBtnDisabled]}
          onPress={handleStart}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.startBtnText}>Créer notre soirée ❤️</Text>
          )}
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
    alignItems: 'center',
    gap: spacing.sm,
  },
  backBtn: { alignSelf: 'flex-start', marginBottom: spacing.sm },
  backText: { color: colors.primary, fontSize: typography.sizes.base },
  emoji: { fontSize: 48 },
  title: { fontSize: typography.sizes['2xl'], fontWeight: typography.weights.extraBold, color: colors.textPrimary },
  subtitle: { color: colors.textSecondary, fontSize: typography.sizes.sm, textAlign: 'center' },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing['3xl'], gap: spacing.xl },
  section: { gap: spacing.md },
  label: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semiBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1 },
  namesRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.sizes.base,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputHalf: { flex: 1 },
  andText: { color: colors.textMuted, fontSize: typography.sizes.sm },
  typeRow: { flexDirection: 'row', gap: spacing.sm },
  typePill: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  typePillActive: { borderColor: colors.primary, backgroundColor: `${colors.primary}15` },
  typePillText: { color: colors.textSecondary, fontSize: typography.sizes.sm },
  typePillTextActive: { color: colors.primary, fontWeight: typography.weights.bold },
  platformsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  platformPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  platformPillText: { color: colors.textSecondary, fontSize: typography.sizes.sm },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  toggleRowActive: { borderColor: colors.primary },
  toggleInfo: { flex: 1, gap: 4 },
  toggleTitle: { color: colors.textPrimary, fontSize: typography.sizes.base, fontWeight: typography.weights.semiBold },
  toggleDesc: { color: colors.textSecondary, fontSize: typography.sizes.xs },
  toggle: { width: 44, height: 24, borderRadius: 12, backgroundColor: colors.border, justifyContent: 'center', paddingHorizontal: 2 },
  toggleOn: { backgroundColor: colors.primary },
  toggleThumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#fff' },
  toggleThumbOn: { alignSelf: 'flex-end' },
  featuresBox: {
    backgroundColor: `${colors.primary}10`,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: `${colors.primary}30`,
  },
  featuresTitle: { color: colors.textPrimary, fontSize: typography.sizes.sm, fontWeight: typography.weights.bold },
  featuresList: { gap: spacing.sm },
  featureItem: { color: colors.textSecondary, fontSize: typography.sizes.sm },
  startBtn: {
    backgroundColor: '#E91E63',
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  startBtnDisabled: { opacity: 0.6 },
  startBtnText: { color: '#fff', fontSize: typography.sizes.lg, fontWeight: typography.weights.bold },
});
