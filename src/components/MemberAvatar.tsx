import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { User } from '../types';
import { typography, borderRadius } from '../theme';

interface Props {
  user: User;
  size?: number;
  showPseudo?: boolean;
}

export default function MemberAvatar({ user, size = 48, showPseudo = false }: Props) {
  const initials = user.pseudo
    .split(' ')
    .map((w) => w[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.avatar,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: user.avatarColor,
          },
        ]}
      >
        <Text style={[styles.initials, { fontSize: size * 0.35 }]}>{initials}</Text>
      </View>
      {showPseudo && (
        <Text style={styles.pseudo} numberOfLines={1}>
          {user.pseudo}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 4,
  },
  avatar: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  initials: {
    color: '#FFFFFF',
    fontWeight: typography.weights.bold,
  },
  pseudo: {
    color: '#AAAAAA',
    fontSize: typography.sizes.xs,
    maxWidth: 60,
    textAlign: 'center',
  },
});
