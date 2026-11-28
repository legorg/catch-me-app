import { router, Stack } from 'expo-router';
import { Platform } from 'react-native';

import { CreateGameContext } from '@/create-game-context';
import { useT } from '@/i18n';
import { stackScreenOptions } from '@/stack-options';
import { headerItem } from '@/styles';
import { useCreateGame } from '@/use-create-game';

const ios = Platform.OS === 'ios';

/**
 * iOS: closes the create modal from a screen with no step before it, where the native header has no back button.
 * Android's Material header already leaves the nested stack with its back arrow.
 */
function CloseModal({ label }: { label: string }) {
  return (
    <Stack.Toolbar placement="left">
      <Stack.Toolbar.Button onPress={() => router.back()} {...headerItem}>{label}</Stack.Toolbar.Button>
    </Stack.Toolbar>
  );
}

/** Creating a game, one step per screen; the draft lives here, so going back and forth keeps it. */
export default function CreateLayout() {
  const t = useT();
  const game = useCreateGame();
  return (
    <CreateGameContext value={game}>
      <Stack screenOptions={stackScreenOptions}>
        <Stack.Screen name="index" options={{ title: t('create.chooseTitle') }}>
          {ios && <CloseModal label={t('common.cancel')} />}
        </Stack.Screen>
        <Stack.Screen name="rules" options={{ title: t('create.rulesTitle') }} />
        <Stack.Screen name="route" options={{ title: t('create.routeTitle') }} />
        {/* Replaces the steps once the game exists, so it is the modal's first screen too. */}
        <Stack.Screen name="created" options={{ title: t('create.createdTitle') }}>
          {ios && <CloseModal label={t('common.close')} />}
        </Stack.Screen>
      </Stack>
    </CreateGameContext>
  );
}
