import '../safe-area.css';
import 'react-native-reanimated';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router/react-navigation';
import { StatusBar } from 'expo-status-bar';
import { StoreProvider, useStoreEffect } from 'kiss-for-react';
import { createAppStore } from '../src/core/create-app-store';
import { Environment } from '../src/core/environment';
import { AppFrame } from '../src/core/ui/AppFrame';
import { useIsDarkTheme } from '../src/features/theme/ui/useTheme';

// Change to Environment.simulation to run the app with fake cards.
const store = createAppStore(Environment.production);

export default function RootLayout() {

  const [loaded] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  if (!loaded) {
    // Async font loading only occurs in development.
    return null;
  }

  return (
    <StoreProvider store={store}>
      <MainAppLayout />
    </StoreProvider>
  );
}

function MainAppLayout() {

  const isDarkTheme = useIsDarkTheme();

  // The app may be killed while in the background, before the persistor's throttle
  // period ends. So we save the state as soon as the app goes to the background.
  useStoreEffect({
    onBlur: (store) => store.persistAndPausePersistor(),
    onFocus: (store) => store.resumePersistor(),
  });

  return (
    <AppFrame>
      <ThemeProvider value={isDarkTheme ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="card" options={{ headerShown: false }} />
          <Stack.Screen name="+not-found" />
        </Stack>
        <StatusBar style={isDarkTheme ? 'light' : 'dark'} />
      </ThemeProvider>
    </AppFrame>
  );
}
