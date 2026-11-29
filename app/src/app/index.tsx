import { ActivityIndicator, Platform, Text, View } from 'react-native';

import Button from '@/components/button';
import FormSection from '@/components/form-section';
import { HomeToolbar } from '@/components/home-menu';
import KeyboardScrollView from '@/components/keyboard-scroll-view';
import NameInput from '@/components/name-input';
import NewGameFab from '@/components/new-game-fab';
import TextField from '@/components/text-field';
import { useT } from '@/i18n';
import { colors, homeStyles, styles } from '@/styles';
import { useJoinGame } from '@/use-join-game';
import { useResumeGame } from '@/use-resume-game';
import { useRunningGame } from '@/use-running-game';
import {router} from "expo-router"
/**
 * Joining is the screen's one task. Starting a game is the floating button (Android) or the header's "+" (iOS);
 * a game's result, the language and development info are in the header's menu.
 */
export default function HomeScreen() {
  const t = useT();
  const { code, setCode, name, setName, busy, error, canJoin, joinBlocker, join } = useJoinGame();
  const resuming = useResumeGame();
  const running = useRunningGame();

    router.push('/results/71dac347f804aef2ff86173cba8b974b');
  if (resuming) {
    return <View style={styles.screen}><ActivityIndicator color={colors.accent} /></View>;
  }

  return (
    <>
      {Platform.OS === 'ios' && <HomeToolbar />}
      <KeyboardScrollView>
        {/* Back on this screen with a game still going (e.g. after an accidental back): a way back in. */}
        {running.destination && <FormSection title={t('home.runningHeading')}>
          <Text style={styles.text}>{t(running.destination === '/game' ? 'home.runningGame' : 'home.runningLobby')}</Text>
          <Button label={t('home.resume')} onPress={running.resume} testID="home-resume" />
        </FormSection>}
        <FormSection title={t('home.joinHeading')} footer={t('home.codeHint')}>
          <TextField label={t('home.joinCode')} value={code} onChangeText={setCode} editable={!busy} keyboard="number" capitalize={false}
            maxLength={6} testID="home-join-code" />
          <NameInput value={name} onChange={setName} editable={!busy} testID="home-name" />
          {!!error && <Text accessibilityLiveRegion="polite" style={[styles.text, styles.error]}>{error}</Text>}
          {busy && <ActivityIndicator color={colors.accent} />}
          <Button label={t('home.join')} onPress={join} disabled={busy || !canJoin} disabledReason={joinBlocker} testID="home-join" />
        </FormSection>
        {/* The floating button covers the end of the content otherwise. */}
        {Platform.OS === 'android' && <View style={homeStyles.fabSpace} />}
      </KeyboardScrollView>
      <NewGameFab disabled={busy} />
    </>
  );
}
