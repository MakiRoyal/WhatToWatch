// =============================================
// Création de groupe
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

type Nav = NativeStackNavigationProp<RootStackParamList, 'CreateGroup'>;

const CONTENT_TYPES: { id: ContentType; label: string; icon: string; desc: string }[] = [
  { id: 'movie', label: 'Films', icon: '🎬', desc: 'Films uniquement' },
  { id: 'tv', label: 'Séries', icon: '📺', desc: 'Séries uniquement' },
  { id: 'both', label: 'Les deux', icon: '🎭', desc: 'Films et séries' },
];

export default function CreateGroupScreen() {
  const navigation = useNavigation<Nav>();
  const { createNewGroup, isLoading } = useGroupStore();
  const { user, setPseudo } = useAuthStore();

  const [groupName, setGroupName] = useState('');
  const [pseudo, setPseudoLocal] = useState(user?.pseudo ?? '');
  const [contentType, setContentType] = useState<ContentType>('both');
  const [selectedPlatforms, setSelectedPlatforms] = useState<Platform[]>(['all']);
  const [hideMatchMode, setHideMatchMode] = useState(false);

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

  const handleCreate = async () => {
    if (!groupName.trim()) {
      Alert.alert('Nom requis', 'Donne un nom à ton groupe.');
      return;
    }
    if (!pseudo.trim()) {
      Alert.alert('Pseudo requis', 'Entre ton pseudo.');
      return;
    }

    setPseudo(pseudo.trim());

    try {
      const group = await createNewGroup({
        name: groupName.trim(),
        contentType,
        platforms: selectedPlatforms,
        hideMatchMode,
      });
      navigation.replace('Waiting', { groupId: group.id });
    } catch (err: any) {
      Alert.alert('Erreur', err.message);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Créer un groupe</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Pseudo */}
        <View style={styles.section}>
          <Text style={styles.label}>Ton pseudo</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Alice"
            placeholderTextColor={colors.textMuted}
            value={pseudo}
            onChangeText={setPseudoLocal}
            maxLength={20}
          />
        </View>

        {/* Nom du groupe */}
        <View style={styles.section}>
          <Text style={styles.label}>Nom du groupe</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Soirée pizza du samedi 🍕"
            placeholderTextColor={colors.textMuted}
            value={groupName}
            onChangeText={setGroupName}
            maxLength={40}
          />
        </View>

        {/* Type de contenu */}
        <View style={styles.section}>
          <Text style={styles.label}>Que voulez-vous regarder ?</Text>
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
                <Text style={styles.optionDesc}>{ct.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Plateformes */}
        <View style={styles.section}>
          <Text style={styles.label}>Plateformes disponibles (optionnel)</Text>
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

        {/* Options avancées */}
        <View style={styles.section}>
          <Text style={styles.label}>Options</Text>

          <TouchableOpacity
            style={[styles.toggleRow, hideMatchMode && styles.toggleRowActive]}
            onPress={() => setHideMatchMode((v) => !v)}
          >
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleTitle}>🙈 Je ne veux pas savoir</Text>
              <Text style={styles.toggleDesc}>
                Le match est caché jusqu'à la fin des swipes. Effet surprise garanti !
              </Text>
            </View>
            <View style={[styles.toggle, hideMatchMode && styles.toggleOn]}>
              <View style={[styles.toggleThumb, hideMatchMode && styles.toggleThumbOn]} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Bouton créer */}
        <TouchableOpacity
          style={[styles.createBtn, isLoading && styles.createBtnDisabled]}
          onPress={handleCreate}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.createBtnText}>Créer le groupe 🚀</Text>
          )}
        </TouchableOpacity>

        {isLoading && (
          <Text style={styles.loadingText}>
            Chargement des films... Ça peut prendre quelques secondes.
          </Text>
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
  section: { gap: spacing.md },
  label: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.semiBold,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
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
  optionsRow: { flexDirection: 'row', gap: spacing.md },
  optionCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    alignItems: 'center',
    gap: 4,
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
  optionDesc: { color: colors.textMuted, fontSize: typography.sizes.xs, textAlign: 'center' },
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
  toggleTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.semiBold,
  },
  toggleDesc: { color: colors.textSecondary, fontSize: typography.sizes.xs },
  toggle: {
    width: 44,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.border,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleOn: { backgroundColor: colors.primary },
  toggleThumb: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#fff',
  },
  toggleThumbOn: { alignSelf: 'flex-end' },
  createBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  createBtnDisabled: { opacity: 0.6 },
  createBtnText: {
    color: '#fff',
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
  },
  loadingText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
    marginTop: -spacing.md,
  },
});
