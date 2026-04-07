import React, { useEffect } from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { colors, borderRadius } from '../theme';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export function CardSkeleton() {
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(1, { duration: 800 }),
      -1,
      true
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View style={[styles.card, animStyle]}>
      <View style={styles.shimmer} />
      <View style={styles.infoBlock}>
        <View style={[styles.line, { width: '70%', height: 24 }]} />
        <View style={[styles.line, { width: '40%', height: 16 }]} />
        <View style={[styles.line, { width: '55%', height: 16 }]} />
      </View>
    </Animated.View>
  );
}

export function TextSkeleton({ width = 120, height = 14 }: { width?: number; height?: number }) {
  const opacity = useSharedValue(0.4);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
  }, []);

  const animStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <Animated.View
      style={[
        animStyle,
        {
          width,
          height,
          backgroundColor: colors.shimmer,
          borderRadius: borderRadius.sm,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    width: SCREEN_WIDTH * 0.88,
    height: SCREEN_HEIGHT * 0.62,
    borderRadius: borderRadius['2xl'],
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  shimmer: {
    flex: 1,
    backgroundColor: colors.shimmer,
  },
  infoBlock: {
    padding: 20,
    gap: 10,
    backgroundColor: colors.surface,
  },
  line: {
    backgroundColor: colors.border,
    borderRadius: borderRadius.sm,
  },
});
