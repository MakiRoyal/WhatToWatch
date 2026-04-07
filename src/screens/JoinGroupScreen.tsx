// =============================================
// Rejoindre un groupe
// =============================================
import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types';
import { useGroupStore } from '../store/useGroupStore';
import { useAuthStore } from '../store/useAuthStore';
import { colors, typography, spacing, borderRadius } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'JoinGroup'>;

export default function JoinGroupScreen() {
  const navigation = useNavigation<Nav>();
  const { joinGroupByCode, isLoading } = useGroupStore();
  const { user, setPseudo } = useAuthStore();

  const [code, setCode] = useState('');
  const [pseudo, setPseudoLocal] = useState(user?.pseudo ?? '');
  const codeInputRef = useRef<TextInput>(null);

  const handleCodeChange = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, 6);
    setCode(cleaned);
  };

  const handleJoin = async () => {
    if (code.length !== 6) {
      Alert.alert('Code invalide', 'Le code doit contenir exactement 6 chiffres.');
      return;
    }
    if (!pseudo.trim()) {
      Alert.alert('Pseudo requis', 'Entre ton pseudo.');
      return;
    }

    Keyboard.dismiss();
    setPseudo(pseudo.trim());

    try {
      const group = await joinGroupByCode(code);
      if (group.status === 'swiping') {
        navigation.replace('Swipe', { groupId: group.id });
      } else {
        navigation.replace('Waiting', { groupId: group.id });
      }
    } catch (err: any) {
      Alert.alert('Erreur', err.message);
    }
  };

  // Affichage du code formaté: 3 chiffres - 3 chiffres
  const displayCode = code.length <= 3 ? code : `${code.slice(0, 3)} ${code.slice(3)}`;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backText}>← Retour</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Rejoindre un groupe</Text>
        <Text style={styles.subtitle}>Entre le code partagé par l'admin du groupe</Text>
      </View>

      <View style={styles.content}>
        {/* Pseudo */}
        <View style={styles.section}>
          <Text style={styles.label}>Ton pseudo</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Bob"
            placeholderTextColor={colors.textMuted}
            value={pseudo}
            onChangeText={setPseudoLocal}
            maxLength={20}
            returnKeyType="next"
            onSubmitEditing={() => codeInputRef.current?.focus()}
          />
        </View>

        {/* Code */}
        <View style={styles.section}>
          <Text style={styles.label}>Code du groupe</Text>
          <TextInput
            ref={codeInputRef}
            style={styles.codeInput}
            placeholder="000 000"
            placeholderTextColor={colors.textMuted}
            value={displayCode}
            onChangeText={handleCodeChange}
            keyboardType="numeric"
            maxLength={7}
            textAlign="center"
            returnKeyType="go"
            onSubmitEditing={handleJoin}
          />
          <Text style={styles.codeHint}>6 chiffres – demande à l'admin</Text>
        </View>

        {/* Bouton rejoindre */}
        <TouchableOpacity
          style={[
            styles.joinBtn,
            (isLoading || code.length < 6 || !pseudo.trim()) && styles.joinBtnDisabled,
          ]}
          onPress={handleJoin}
          disabled={isLoading || code.length < 6 || !pseudo.trim()}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.joinBtnText}>Rejoindre la session 🎬</Text>
          )}
        </TouchableOpacity>

        {/* Illustration */}
        <View style={styles.illustrationBox}>
          <Text style={styles.illustrationEmoji}>👥</Text>
          <Text style={styles.illustrationText}>
            Tu rejoindras automatiquement le salon d'attente et tu pourras discuter avec le
            groupe avant de commencer à swiper.
          </Text>
        </View>
      </View>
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
  subtitle: {
    fontSize: typography.sizes.base,
    color: colors.textSecondary,
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing['2xl'],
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
  codeInput: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.xl,
    color: colors.textPrimary,
    fontSize: 40,
    fontWeight: typography.weights.extraBold,
    borderWidth: 2,
    borderColor: colors.primary,
    letterSpacing: 8,
  },
  codeHint: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
    textAlign: 'center',
  },
  joinBtn: {
    backgroundColor: colors.primary,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
  joinBtnDisabled: { opacity: 0.4 },
  joinBtnText: {
    color: '#fff',
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
  },
  illustrationBox: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  illustrationEmoji: { fontSize: 40 },
  illustrationText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    textAlign: 'center',
    lineHeight: 20,
  },
});
