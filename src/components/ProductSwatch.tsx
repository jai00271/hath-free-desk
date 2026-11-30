import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Polygon, Rect } from 'react-native-svg';
import { SAMPLE_PRODUCT_PHOTO_URI } from '../core/seed';
import { SIZES } from './theme';

interface ProductSwatchProps {
  name: string;
  photoUri?: string | null;
  size?: number;
}

type CraftKind =
  | 'tote'
  | 'pouch'
  | 'cotton'
  | 'cushion'
  | 'runner'
  | 'bangle'
  | 'sling'
  | 'generic';

function resolveCraft(name: string): { kind: CraftKind; bg: string; fg: string; accent: string } {
  const lower = name.toLowerCase();
  if (lower.includes('patchwork') || lower.includes('tote')) {
    return { kind: 'tote', bg: '#FDEBD8', fg: '#B4530A', accent: '#FFD9A8' };
  }
  if (lower.includes('blue') || lower.includes('pouch')) {
    return { kind: 'pouch', bg: '#E4ECF8', fg: '#0B4EA2', accent: '#B7CBEA' };
  }
  if (lower.includes('cotton') || lower.includes('filling')) {
    return { kind: 'cotton', bg: '#EEF0F4', fg: '#4A4F57', accent: '#D3D7DD' };
  }
  if (lower.includes('cushion')) {
    return { kind: 'cushion', bg: '#FFF4D6', fg: '#8A6300', accent: '#F5D571' };
  }
  if (lower.includes('kantha') || lower.includes('runner')) {
    return { kind: 'runner', bg: '#E9F5EE', fg: '#0A7438', accent: '#BFE0CB' };
  }
  if (lower.includes('jute') || lower.includes('bangle')) {
    return { kind: 'bangle', bg: '#F4ECE0', fg: '#7A4E14', accent: '#E0C9A3' };
  }
  if (lower.includes('indigo') || lower.includes('sling')) {
    return { kind: 'sling', bg: '#E8EAF6', fg: '#2F3A8F', accent: '#BCC2E6' };
  }
  return { kind: 'generic', bg: '#EEF0F4', fg: '#1F2E34', accent: '#D3D7DD' };
}

function CraftArt({ kind, fg, accent, size }: { kind: CraftKind; fg: string; accent: string; size: number }) {
  const s = Math.round(size * 0.68);
  switch (kind) {
    case 'tote':
      return (
        <Svg width={s} height={s} viewBox="0 0 28 28">
          <Path d="M9.5 10V7.5a4.5 4.5 0 0 1 9 0V10" stroke={fg} strokeWidth="2" fill="none" strokeLinecap="round" />
          <Rect x="5" y="10" width="18" height="14" rx="3" fill={accent} stroke={fg} strokeWidth="1.8" />
          <Line x1="14" y1="10" x2="14" y2="24" stroke={fg} strokeWidth="1.3" strokeDasharray="2 2" />
          <Line x1="5" y1="17" x2="23" y2="17" stroke={fg} strokeWidth="1.3" strokeDasharray="2 2" />
        </Svg>
      );
    case 'pouch':
      return (
        <Svg width={s} height={s} viewBox="0 0 28 28">
          <Rect x="4" y="8" width="20" height="13" rx="3.5" fill={accent} stroke={fg} strokeWidth="1.8" />
          <Line x1="5" y1="12" x2="23" y2="12" stroke={fg} strokeWidth="1.6" strokeDasharray="2 1.8" />
          <Circle cx="21" cy="12" r="2" fill={fg} />
        </Svg>
      );
    case 'cotton':
      return (
        <Svg width={s} height={s} viewBox="0 0 28 28">
          <Path
            d="M8.5 20h11.5a4.5 4.5 0 0 0 .8-8.9A5.5 5.5 0 0 0 10.2 9.5 4.2 4.2 0 0 0 8.5 20z"
            fill="#FFFFFF"
            stroke={fg}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <Circle cx="12" cy="14.5" r="1.4" fill={accent} />
          <Circle cx="16.5" cy="15.5" r="1.4" fill={accent} />
        </Svg>
      );
    case 'cushion':
      return (
        <Svg width={s} height={s} viewBox="0 0 28 28">
          <Rect x="5" y="5" width="18" height="18" rx="4" fill={accent} stroke={fg} strokeWidth="1.8" />
          <Polygon points="14,9 19,14 14,19 9,14" fill="#FFFFFF" stroke={fg} strokeWidth="1.5" />
          <Circle cx="14" cy="14" r="1.5" fill={fg} />
        </Svg>
      );
    case 'runner':
      return (
        <Svg width={s} height={s} viewBox="0 0 28 28">
          <Rect x="4" y="9" width="20" height="10" rx="2" fill={accent} stroke={fg} strokeWidth="1.8" />
          <Line x1="7" y1="12.5" x2="21" y2="12.5" stroke={fg} strokeWidth="1.5" strokeDasharray="3 2" />
          <Line x1="7" y1="15.5" x2="21" y2="15.5" stroke={fg} strokeWidth="1.5" strokeDasharray="3 2" />
        </Svg>
      );
    case 'bangle':
      return (
        <Svg width={s} height={s} viewBox="0 0 28 28">
          <Circle cx="14" cy="14" r="8.5" fill={accent} stroke={fg} strokeWidth="1.8" />
          <Circle cx="14" cy="14" r="4.5" fill="#FFFFFF" stroke={fg} strokeWidth="1.6" />
        </Svg>
      );
    case 'sling':
      return (
        <Svg width={s} height={s} viewBox="0 0 28 28">
          <Path d="M8 11C8 5.5 20 5.5 20 11" stroke={fg} strokeWidth="1.9" fill="none" strokeLinecap="round" />
          <Rect x="6" y="11" width="16" height="12" rx="4" fill={accent} stroke={fg} strokeWidth="1.8" />
          <Path d="M6 14.5h16" stroke={fg} strokeWidth="1.5" />
          <Circle cx="14" cy="17.5" r="1.6" fill={fg} />
        </Svg>
      );
    default:
      return (
        <Svg width={s} height={s} viewBox="0 0 28 28">
          <Rect x="6" y="6" width="16" height="16" rx="4" fill={accent} stroke={fg} strokeWidth="1.8" />
          <Circle cx="14" cy="14" r="3.5" fill={fg} />
        </Svg>
      );
  }
}

export function ProductSwatch({ name, photoUri, size = 46 }: ProductSwatchProps) {
  const hasRealPhoto = Boolean(photoUri) && photoUri !== SAMPLE_PRODUCT_PHOTO_URI;
  const craft = resolveCraft(name);

  if (hasRealPhoto && photoUri) {
    return (
      <Image
        source={{ uri: photoUri }}
        style={[
          styles.image,
          { width: size, height: size, borderRadius: SIZES.radius },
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
          borderRadius: SIZES.radius,
          backgroundColor: craft.bg,
        },
        photoUri === SAMPLE_PRODUCT_PHOTO_URI && {
          borderWidth: 2,
          borderColor: craft.fg,
        },
      ]}
    >
      <CraftArt kind={craft.kind} fg={craft.fg} accent={craft.accent} size={size} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  image: {
    flexShrink: 0,
  },
});
