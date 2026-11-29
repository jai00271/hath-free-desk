// Optional native integrations stay behind feature flags without ejecting from Expo.
export const FEATURE_FLAGS = {
  ENABLE_BLUETOOTH_TRIGGER:
    process.env.EXPO_PUBLIC_ENABLE_BLUETOOTH_TRIGGER === 'true',
  ENABLE_ANDROID_SHARE_INTAKE:
    process.env.EXPO_PUBLIC_ENABLE_ANDROID_SHARE_INTAKE === 'true',
} as const;
