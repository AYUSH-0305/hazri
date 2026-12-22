import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { Message } from '@/components/message';
import { AppDataProvider } from '@/state/app-data';
import { FONT_FAMILY } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const theme = useTheme();
  const dark = useColorScheme() === 'dark';
  const navigationTheme = useMemo(() => {
    const base = dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.ink,
        background: theme.page,
        card: theme.page,
        text: theme.ink,
        border: theme.rule,
      },
    };
  }, [dark, theme]);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style="auto" />
        <AppDataProvider
          onReady={SplashScreen.hide}
          renderError={(message) => (
            <SafeAreaView style={{ flex: 1, backgroundColor: theme.page }}>
              <Message title="Can't open your register" body={message} />
            </SafeAreaView>
          )}
        >
          <Stack
            screenOptions={{
              headerTitleStyle: { fontFamily: FONT_FAMILY, fontWeight: '700', fontSize: 20 },
              headerShadowVisible: false,
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="subject/[id]" options={{ title: '' }} />
            <Stack.Screen name="subject/edit" options={{ title: 'Subject' }} />
            <Stack.Screen name="extra-class" options={{ title: 'Add extra class' }} />
            <Stack.Screen name="holidays" options={{ title: 'Holidays' }} />
            <Stack.Screen name="timetable" options={{ title: 'Weekly timetable' }} />
          </Stack>
        </AppDataProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
