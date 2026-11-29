import { Platform } from 'react-native';

export const COLORS = {
  // Consumer-grade WhatsApp / GPay surface palette
  brandBar: '#075E54',
  brandBarDeep: '#054640',
  brandGlass: 'rgba(255, 255, 255, 0.14)',
  brandGlassBorder: 'rgba(255, 255, 255, 0.22)',
  brandSubtitle: '#CCFBF1',

  webBackdrop: '#DCE3EA',
  bg: '#F2F4F7',
  surface: '#FFFFFF',
  surfaceSubtle: '#F8FAFC',
  surfaceTrack: '#E4E8EE',

  ink: '#0F172A',
  inkSecondary: '#475569',
  inkMuted: '#64748B',
  hairline: '#E2E8F0',
  hairlineStrong: '#CBD5E1',

  // Primary voice & checkout actions (WhatsApp / UPI Emerald)
  primary: '#008069',
  primaryPressed: '#006654',
  primarySoft: '#E6F4F1',
  primaryTextOnDark: '#FFFFFF',

  // Paid / Shop Memory / WhatsApp Green
  success: '#15803D',
  successDark: '#065F46',
  successSoft: '#ECFDF5',
  successBorder: '#A7F3D0',
  whatsappBubble: '#E7FCEB',
  whatsappBubbleBorder: '#B7E8C3',

  // Baaki / Filtered Side-talk / Mic Live
  danger: '#DC2626',
  dangerDark: '#991B1B',
  dangerSoft: '#FEF2F2',
  dangerBorder: '#FECACA',

  // Draft SKU pending photo
  warning: '#B45309',
  warningSoft: '#FFFBEB',
  warningBorder: '#FDE68A',
} as const;

export const SIZES = {
  minTarget: 56,
  pttHeight: 64,
  radiusSm: 10,
  radius: 16,
  radiusLg: 22,
  radiusPill: 999,
  padSm: 10,
  padMd: 14,
  padLg: 18,
} as const;

export const TYPE = {
  storeTitle: 20,
  heading: 20,
  body: 20,
  bodyLarge: 22,
  amount: 24,
  label: 16,
  badge: 14,
} as const;

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.06,
      shadowRadius: 10,
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: -3 },
      shadowOpacity: 0.08,
      shadowRadius: 12,
    },
    android: {
      elevation: 8,
    },
    default: {
      shadowColor: '#0F172A',
      shadowOffset: { width: 0, height: -3 },
      shadowOpacity: 0.08,
      shadowRadius: 14,
    },
  }),
  cta: Platform.select({
    ios: {
      shadowColor: '#008069',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.24,
      shadowRadius: 10,
    },
    android: {
      elevation: 4,
    },
    default: {
      shadowColor: '#008069',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.22,
      shadowRadius: 12,
    },
  }),
} as const;
