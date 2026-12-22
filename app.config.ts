import type { ConfigContext, ExpoConfig } from 'expo/config';

const font = (name: string) => `./node_modules/@expo-google-fonts/anek-latin/${name}`;

/** Development builds load code from a computer over the network. Every other build is offline. */
const isDevelopment = process.env.APP_VARIANT === 'development';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'Hazri',
  slug: 'hazri',
  version: '1.0.0',
  scheme: 'hazri',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  platforms: ['android'],
  android: {
    package: 'io.github.ayush0305.hazri',
    versionCode: 1,
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-foreground.png',
      backgroundImage: './assets/adaptive-background.png',
      monochromeImage: './assets/adaptive-monochrome.png',
    },
    // Otherwise Android copies the database to the student's Google account.
    allowBackup: false,
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      // Pulled in by libraries for push messages and install tracking, which Hazri doesn't do.
      'com.google.android.c2dm.permission.RECEIVE',
      'com.google.android.finsky.permission.BIND_GET_INSTALL_REFERRER_SERVICE',
      ...(isDevelopment
        ? []
        : ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE']),
    ],
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-status-bar',
    'expo-sharing',
    '@react-native-community/datetimepicker',
    ['expo-notifications', { icon: './assets/notification.png', color: '#15224A' }],
    [
      'expo-splash-screen',
      {
        image: './assets/splash.png',
        imageWidth: 220,
        backgroundColor: '#F7FAFC',
        dark: { image: './assets/splash-dark.png', backgroundColor: '#131C31' },
      },
    ],
    [
      'expo-font',
      {
        android: {
          fonts: [
            {
              fontFamily: 'AnekLatin',
              fontDefinitions: [
                { path: font('400Regular/AnekLatin_400Regular.ttf'), weight: 400 },
                { path: font('500Medium/AnekLatin_500Medium.ttf'), weight: 500 },
                { path: font('700Bold/AnekLatin_700Bold.ttf'), weight: 700 },
              ],
            },
          ],
        },
      },
    ],
  ],
});
