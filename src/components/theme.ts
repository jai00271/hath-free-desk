export const COLORS = {
  bg: '#FAF8F4',
  surface: '#FFFFFF',
  surfaceMuted: '#F2EEE6',
  ink: '#111318',
  inkSecondary: '#3F4652',
  border: '#C9C1B4',
  borderStrong: '#1F242D',

  // Primary action (workshop vermilion / terracotta — high contrast on ivory & white)
  primary: '#C2410C',
  primaryPressed: '#9A3412',
  primarySoft: '#FFEDD5',
  primaryTextOnDark: '#FFFFFF',

  // Paid / Shop Memory / WhatsApp Confirm
  success: '#15803D',
  successDark: '#065F46',
  successSoft: '#DCFCE7',
  successBorder: '#16A34A',

  // Baaki / Filtered Side-talk / Recording active
  danger: '#B91C1C',
  dangerDark: '#7F1D1D',
  dangerSoft: '#FEE2E2',
  dangerBorder: '#DC2626',

  // Draft / Attention
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  warningBorder: '#D97706',
} as const;

export const SIZES = {
  minTarget: 56,
  pttHeight: 64,
  radius: 12,
  radiusPill: 999,
  padSm: 10,
  padMd: 14,
  padLg: 18,
} as const;

export const TYPE = {
  storeTitle: 22,
  heading: 21,
  body: 20,
  bodyLarge: 22,
  amount: 24,
  label: 16,
  badge: 15,
} as const;
