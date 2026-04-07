// =============================================
// Écran profil & paramètres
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
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../store/useAuthStore';
import MemberAvatar from '../components/MemberAvatar';
import { colors, typography, spacing, borderRadius } from '../theme';

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { user, setPseudo } = useAuthStore();

  const [pseudo, setPseudoLocal] = useState(user?.pseudo ?? '');
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!pseudo.trim()) {
      Alert.alert('Pseudo invalide', 'Le pseudo ne peut pas être vide.');
      return;
    }
    setPseudo(pseudo.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (!user) return null;

  const displayUser = { ...user, pseudo: pseudo || user.pseudo };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Profil</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <MemberAvatar user={displayUser} size={80} />
          <Text style={styles.userIdText}>ID: {user.id.slice(0, 8)}...</Text>
        </View>

        {/* Pseudo */}
        <View style={styles.section}>
          <Text style={styles.label}>Ton pseudo</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Ton pseudo"
              placeholderTextColor={colors.textMuted}
              value={pseudo}
              onChangeText={(t) => { setPseudoLocal(t); setSaved(false); }}
              maxLength={20}
            />
            <TouchableOpacity
              style={[styles.saveBtn, saved && styles.saveBtnSuccess]}
              onPress={handleSave}
            >
              <Text style={styles.saveBtnText}>{saved ? '✓ Sauvé' : 'Sauver'}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* API Key TMDB */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>⚙️ Configuration API</Text>
          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>🎬 TMDB API</Text>
            <Text style={styles.infoText}>
              Pour utiliser l'app, vous avez besoin d'une clé API TMDB gratuite.{'\n'}
              Créez un compte sur themoviedb.org et ajoutez votre clé dans le fichier .env.
            </Text>
            <View style={styles.infoKeyRow}>
              <Text style={styles.infoKey}>
                EXPO_PUBLIC_TMDB_API_KEY=votre_clé
              </Text>
            </View>
          </View>
        </View>

        {/* Firebase */}
        <View style={styles.section}>
          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>🔥 Firebase</Text>
            <Text style={styles.infoText}>
              Créez un projet Firebase et activez:{'\n'}
              • Authentication (Anonymous){'\n'}
              • Firestore Database{'\n'}
              • Realtime Database{'\n\n'}
              Ajoutez vos clés Firebase dans le fichier .env.
            </Text>
          </View>
        </View>

        {/* À propos */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>ℹ️ À propos</Text>
          <View style={styles.aboutBox}>
            <Text style={styles.appName}>WhatToWatch</Text>
            <Text style={styles.appVersion}>Version 1.0.0</Text>
            <Text style={styles.appDesc}>
              L'app qui met fin aux disputes pour choisir un film.
              Swipez ensemble, trouvez votre match !
            </Text>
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
  title: { fontSize: typography.sizes['2xl'], fontWeight: typography.weights.extraBold, color: colors.textPrimary },
  scroll: { paddingHorizontal: spacing.xl, paddingBottom: spacing['3xl'], gap: spacing.xl },
  avatarSection: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  userIdText: { color: colors.textMuted, fontSize: typography.sizes.xs },
  section: { gap: spacing.md },
  sectionHeader: { fontSize: typography.sizes.base, fontWeight: typography.weights.bold, color: colors.textPrimary },
  label: { fontSize: typography.sizes.xs, fontWeight: typography.weights.semiBold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 1 },
  inputRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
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
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
  },
  saveBtnSuccess: { backgroundColor: colors.like },
  saveBtnText: { color: '#fff', fontSize: typography.sizes.sm, fontWeight: typography.weights.bold },
  infoBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoTitle: { color: colors.textPrimary, fontSize: typography.sizes.base, fontWeight: typography.weights.bold },
  infoText: { color: colors.textSecondary, fontSize: typography.sizes.sm, lineHeight: 22 },
  infoKeyRow: {
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    padding: spacing.md,
  },
  infoKey: { color: colors.accent, fontSize: typography.sizes.xs, fontFamily: 'monospace' },
  aboutBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  appName: { fontSize: typography.sizes.xl, fontWeight: typography.weights.extraBold, color: colors.primary },
  appVersion: { color: colors.textMuted, fontSize: typography.sizes.xs },
  appDesc: { color: colors.textSecondary, fontSize: typography.sizes.sm, textAlign: 'center', lineHeight: 20 },
});
