// =============================================
// Thème sombre WhatToWatch (style Netflix/Disney+)
// =============================================

export const colors = {
  // Backgrounds
  background: '#0F0F0F',
  surface: '#1A1A1A',
  surfaceVariant: '#242424',
  card: '#1E1E1E',

  // Brand
  primary: '#E50914',      // Rouge Netflix
  primaryDark: '#B20710',
  accent: '#F5C518',       // Jaune IMDB (ratings)
  accentBlue: '#4FC3F7',

  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#AAAAAA',
  textMuted: '#666666',

  // Status
  like: '#4CAF50',         // Vert like
  dislike: '#F44336',      // Rouge dislike
  match: '#FFD700',        // Or match

  // UI
  border: '#2A2A2A',
  overlay: 'rgba(0,0,0,0.8)',
  shimmer: '#2A2A2A',

  // Platforms
  netflix: '#E50914',
  disney: '#0072D2',
  prime: '#00A8E1',
  apple: '#555555',
  hbo: '#002BE7',
  canal: '#000000',

  // Avatar colors pool
  avatarColors: [
    '#E91E63', '#9C27B0', '#3F51B5', '#2196F3',
    '#009688', '#4CAF50', '#FF9800', '#FF5722',
  ],
};

export const typography = {
  fontFamily: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
  },
  sizes: {
    xs: 10,
    sm: 12,
    md: 14,
    base: 16,
    lg: 18,
    xl: 22,
    '2xl': 26,
    '3xl': 32,
    '4xl': 40,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
    extraBold: '800' as const,
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
  '5xl': 64,
};

export const borderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  full: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 6,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 12,
  },
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 16,
  },
};

export const paperTheme = {
  dark: true,
  colors: {
    primary: colors.primary,
    onPrimary: colors.textPrimary,
    primaryContainer: colors.primaryDark,
    onPrimaryContainer: colors.textPrimary,
    secondary: colors.accent,
    onSecondary: '#000000',
    secondaryContainer: '#3A2E00',
    onSecondaryContainer: colors.accent,
    tertiary: colors.accentBlue,
    onTertiary: '#000000',
    tertiaryContainer: '#00344A',
    onTertiaryContainer: colors.accentBlue,
    error: '#CF6679',
    onError: '#680012',
    errorContainer: '#93000A',
    onErrorContainer: '#FFB4AB',
    background: colors.background,
    onBackground: colors.textPrimary,
    surface: colors.surface,
    onSurface: colors.textPrimary,
    surfaceVariant: colors.surfaceVariant,
    onSurfaceVariant: colors.textSecondary,
    outline: colors.border,
    outlineVariant: colors.border,
    shadow: '#000000',
    scrim: '#000000',
    inverseSurface: colors.textPrimary,
    inverseOnSurface: colors.background,
    inversePrimary: colors.primaryDark,
    elevation: {
      level0: 'transparent',
      level1: colors.surface,
      level2: colors.surfaceVariant,
      level3: colors.surfaceVariant,
      level4: colors.surfaceVariant,
      level5: colors.surfaceVariant,
    },
    surfaceDisabled: 'rgba(255,255,255,0.12)',
    onSurfaceDisabled: 'rgba(255,255,255,0.38)',
    backdrop: 'rgba(0,0,0,0.7)',
  },
};
