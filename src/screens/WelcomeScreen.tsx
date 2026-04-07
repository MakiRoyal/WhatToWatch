// =============================================
// Écran d'accueil
// =============================================
import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
} from 'react-native-reanimated';
import { RootStackParamList } from '../types';
import { useAuthStore } from '../store/useAuthStore';
import { colors, typography, spacing, borderRadius } from '../theme';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Welcome'>;

const { height } = Dimensions.get('window');

export default function WelcomeScreen() {
  console.log('[WelcomeScreen] 🎬 Rendu WelcomeScreen');
  const navigation = useNavigation<Nav>();
  const { init, isInitialized, user } = useAuthStore();

  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(30);
  const subtitleOpacity = useSharedValue(0);
  const buttonsOpacity = useSharedValue(0);
  const buttonsY = useSharedValue(40);

  useEffect(() => {
    const unsub = init();
    return unsub;
  }, []);

  useEffect(() => {
    if (isInitialized) {
      titleOpacity.value = withDelay(200, withTiming(1, { duration: 600 }));
      titleY.value = withDelay(200, withSpring(0));
      subtitleOpacity.value = withDelay(500, withTiming(1, { duration: 600 }));
      buttonsOpacity.value = withDelay(800, withTiming(1, { duration: 600 }));
      buttonsY.value = withDelay(800, withSpring(0));
    }
  }, [isInitialized]);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ translateY: titleY.value }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  const buttonsStyle = useAnimatedStyle(() => ({
    opacity: buttonsOpacity.value,
    transform: [{ translateY: buttonsY.value }],
  }));

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />

      <LinearGradient
        colors={['#1a0000', '#0F0F0F', '#0F0F0F']}
        style={StyleSheet.absoluteFill}
      />

      {/* Décor */}
      <View style={styles.decorCircle1} />
      <View style={styles.decorCircle2} />

      {/* Contenu */}
      <View style={styles.content}>
        {/* Logo + Titre */}
        <Animated.View style={[styles.titleSection, titleStyle]}>
          <Text style={styles.logoEmoji}>🎬</Text>
          <Text style={styles.appName}>WhatToWatch</Text>
          <Animated.Text style={[styles.tagline, subtitleStyle]}>
            Finis les disputes pour choisir un film.{'\n'}Swipe, matche, regarde.
          </Animated.Text>
        </Animated.View>

        {/* Boutons */}
        <Animated.View style={[styles.buttonsSection, buttonsStyle]}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => navigation.navigate('CreateGroup')}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={[colors.primary, colors.primaryDark]}
              style={styles.buttonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              <Text style={styles.buttonIcon}>🎭</Text>
              <View>
                <Text style={styles.primaryButtonText}>Créer un groupe</Text>
                <Text style={styles.buttonSubtext}>Tu deviens l'administrateur</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => navigation.navigate('JoinGroup')}
            activeOpacity={0.85}
          >
            <Text style={styles.buttonIcon}>🔗</Text>
            <View>
              <Text style={styles.secondaryButtonText}>Rejoindre un groupe</Text>
              <Text style={styles.buttonSubtextDark}>Entre le code à 6 chiffres</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>ou</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.tertiaryRow}>
            <TouchableOpacity
              style={styles.tertiaryButton}
              onPress={() => navigation.navigate('SoloSetup')}
              activeOpacity={0.85}
            >
              <Text style={styles.tertiaryText}>🎯 Mode Solo</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tertiaryButton}
              onPress={() => navigation.navigate('DateNight')}
              activeOpacity={0.85}
            >
              <Text style={styles.tertiaryText}>❤️ Date Night</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.tertiaryButton}
              onPress={() => navigation.navigate('Search')}
              activeOpacity={0.85}
            >
              <Text style={styles.tertiaryText}>🔍 Rechercher</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Footer */}
        <View style={styles.footer}>
          <TouchableOpacity onPress={() => navigation.navigate('History')}>
            <Text style={styles.footerLink}>📊 Mon historique</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
            <Text style={styles.footerLink}>⚙️ Profil</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  decorCircle1: {
    position: 'absolute',
    top: -100,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(229,9,20,0.08)',
  },
  decorCircle2: {
    position: 'absolute',
    bottom: -150,
    left: -80,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(229,9,20,0.05)',
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: height * 0.12,
    paddingBottom: spacing['2xl'],
  },
  titleSection: {
    alignItems: 'center',
    gap: spacing.md,
  },
  logoEmoji: {
    fontSize: 64,
  },
  appName: {
    fontSize: typography.sizes['4xl'],
    fontWeight: typography.weights.extraBold,
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  tagline: {
    fontSize: typography.sizes.base,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginTop: spacing.sm,
  },
  buttonsSection: {
    gap: spacing.md,
  },
  primaryButton: {
    borderRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
  },
  buttonIcon: {
    fontSize: 28,
  },
  primaryButtonText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
  },
  buttonSubtext: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: typography.sizes.sm,
    marginTop: 2,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
    gap: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryButtonText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
  },
  buttonSubtextDark: {
    color: colors.textSecondary,
    fontSize: typography.sizes.sm,
    marginTop: 2,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginVertical: spacing.xs,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    color: colors.textMuted,
    fontSize: typography.sizes.sm,
  },
  tertiaryRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xl,
  },
  tertiaryButton: {
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  tertiaryText: {
    color: colors.primary,
    fontSize: typography.sizes.base,
    fontWeight: typography.weights.semiBold,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing['2xl'],
  },
  footerLink: {
    color: colors.textMuted,
    fontSize: typography.sizes.sm,
  },
});
