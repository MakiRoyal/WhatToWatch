import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withSequence,
} from 'react-native-reanimated';
import ConfettiCannon from 'react-native-confetti-cannon';
import { colors, typography } from '../theme';

const { width, height } = Dimensions.get('window');

interface Props {
  movieTitle: string;
  visible: boolean;
}

export default function MatchAnimation({ movieTitle, visible }: Props) {
  const confettiRef = useRef<any>(null);
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);
  const textScale = useSharedValue(0.5);

  useEffect(() => {
    if (visible) {
      scale.value = withSpring(1, { damping: 8, stiffness: 100 });
      opacity.value = withTiming(1, { duration: 300 });
      textScale.value = withDelay(
        200,
        withSequence(
          withSpring(1.2, { damping: 6 }),
          withSpring(1, { damping: 10 })
        )
      );
      setTimeout(() => {
        confettiRef.current?.shoot();
      }, 100);
    } else {
      scale.value = withTiming(0);
      opacity.value = withTiming(0);
    }
  }, [visible]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const textStyle = useAnimatedStyle(() => ({
    transform: [{ scale: textScale.value }],
  }));

  if (!visible) return null;

  return (
    <>
      <ConfettiCannon
        ref={confettiRef}
        count={150}
        origin={{ x: width / 2, y: -10 }}
        autoStart={false}
        fadeOut
        colors={['#E50914', '#FFD700', '#4CAF50', '#2196F3', '#FF9800', '#9C27B0']}
      />
      <Animated.View style={[styles.container, containerStyle]}>
        <Text style={styles.emoji}>🎉</Text>
        <Animated.Text style={[styles.matchText, textStyle]}>MATCH !</Animated.Text>
        <Text style={styles.movieTitle} numberOfLines={2}>
          {movieTitle}
        </Text>
        <Text style={styles.subtitle}>Tout le monde aime ce film !</Text>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -150 }, { translateY: -120 }],
    width: 300,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.85)',
    borderRadius: 24,
    padding: 32,
    gap: 8,
    zIndex: 1000,
    borderWidth: 2,
    borderColor: colors.match,
  },
  emoji: {
    fontSize: 56,
  },
  matchText: {
    fontSize: typography.sizes['3xl'],
    fontWeight: typography.weights.extraBold,
    color: colors.match,
    letterSpacing: 4,
  },
  movieTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: 4,
  },
  subtitle: {
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
