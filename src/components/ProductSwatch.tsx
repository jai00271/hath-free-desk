import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { SAMPLE_PRODUCT_PHOTO_URI } from '../core/seed';

interface SwatchTheme {
  bg: string;
  fg: string;
  initials: string;
}

function getSwatchTheme(name: string): SwatchTheme {
  const lower = name.toLowerCase();
  if (lower.includes('patchwork') || lower.includes('tote')) {
    return { bg: '#FFEDD5', fg: '#C2410C', initials: 'PT' };
  }
  if (lower.includes('blue') || lower.includes('pouch')) {
    return { bg: '#DBEAFE', fg: '#1D4ED8', initials: 'BP' };
  }
  if (lower.includes('cotton') || lower.includes('filling')) {
    return { bg: '#F1F5F9', fg: '#334155', initials: 'CF' };
  }
  if (lower.includes('cushion')) {
    return { bg: '#FEF3C7', fg: '#B45309', initials: 'CC' };
  }
  if (lower.includes('kantha') || lower.includes('runner')) {
    return { bg: '#D1FAE5', fg: '#047857', initials: 'KR' };
  }
  if (lower.includes('jute') || lower.includes('bangle')) {
    return { bg: '#FDE68A', fg: '#92400E', initials: 'JB' };
  }
  if (lower.includes('indigo') || lower.includes('sling')) {
    return { bg: '#E0E7FF', fg: '#3730A3', initials: 'IS' };
  }
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');
  return { bg: '#E6F4F1', fg: '#075E54', initials: letters || 'IT' };
}

interface ProductSwatchProps {
  name: string;
  photoUri?: string | null;
  size?: number;
}

export function ProductSwatch({ name, photoUri, size = 44 }: ProductSwatchProps) {
  const hasRealPhoto = Boolean(photoUri) && photoUri !== SAMPLE_PRODUCT_PHOTO_URI;
  const theme = getSwatchTheme(name);

  if (hasRealPhoto && photoUri) {
    return (
      <Image
        source={{ uri: photoUri }}
        style={[
          styles.image,
          { width: size, height: size, borderRadius: Math.round(size * 0.27) },
        ]}
      />
    );
  }

  return (
    <View
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.27),
          backgroundColor: theme.bg,
        },
        photoUri === SAMPLE_PRODUCT_PHOTO_URI && {
          borderWidth: 2,
          borderColor: theme.fg,
        },
      ]}
    >
      <Text
        style={[
          styles.initials,
          { color: theme.fg, fontSize: Math.round(size * 0.36) },
        ]}
      >
        {theme.initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  initials: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  image: {
    flexShrink: 0,
  },
});
