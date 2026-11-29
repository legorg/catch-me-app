import { getLocales } from 'expo-localization';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Registers the background location task before any screen renders.
import '@/background-location';
// Starts loading the icon font before any map marker needs it.
import '@/icon-font';
import HomeMenu from '@/components/home-menu';
import { isLanguage, setLanguage, useT } from '@/i18n';
import { stackScreenOptions } from '@/stack-options';
import { dynamicStyles } from '@/styles';

// Start in the first device language the app supports, otherwise English.
const deviceLanguage = getLocales().map((locale) => locale.languageCode).find(isLanguage);
if (deviceLanguage) setLanguage(deviceLanguage);

export default function RootLayout() {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <>
      {/* Light text on the dark screens. Not the Stack's statusBarStyle: on iOS that needs
          UIViewControllerBasedStatusBarAppearance, which Expo (and Expo Go) leave off. */}
      <StatusBar style="light" />
      <Stack screenOptions={stackScreenOptions}>
        {/* iOS's header items are native ones, see HomeToolbar on the screen itself. */}
        <Stack.Screen name="index" options={{ title: 'Catch me!', headerRight: Platform.OS === 'android' ? () => <HomeMenu /> : undefined }} />
        <Stack.Screen name="results/index" options={{ title: t('result.open') }} />
        {/* The create steps are a stack of their own, which shows the headers; on iOS a modal, as iOS creates things. */}
        <Stack.Screen name="create" options={{ headerShown: false, presentation: Platform.OS === 'ios' ? 'modal' : 'card' }} />
        {/* Joining replaces the previous screen, so there is nothing to go back to. */}
        <Stack.Screen name="lobby" options={{ title: t('lobby.title'), headerBackVisible: false, gestureEnabled: false }} />
        {/* The map fills the screen under its own overlay, so no header; leaving goes through the exit button. */}
        <Stack.Screen name="game" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="results/[sessionId]" options={{ title: t('result.title'), headerBackVisible: false, gestureEnabled: false }} />
      </Stack>
      {/* Android draws edge-to-edge and ignores a navigation bar colour, so a solid strip sits behind its buttons. */}
      {Platform.OS === 'android' && <View pointerEvents="none" style={dynamicStyles.navigationBar(insets.bottom)} />}
    </>
  );
}
