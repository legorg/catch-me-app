import { ActivityIndicator, Platform, Text, View } from 'react-native';

import Button from '@/components/button';
import FormSection from '@/components/form-section';
import KeyboardScrollView from '@/components/keyboard-scroll-view';
import NameInput from '@/components/name-input';
import NewGameFab from '@/components/new-game-fab';
import TextField from '@/components/text-field';
import { useT } from '@/i18n';
import { colors, homeStyles, styles } from '@/styles';
import { useJoinGame } from '@/use-join-game';
import { useResumeGame } from '@/use-resume-game';

/**
 * Joining is the screen's one task. Starting a game is the floating button (Android) or the header's "+" (iOS);
 * a game's result, the language and development info are in the header's menu.
 */
export default function HomeScreen() {
  const t = useT();
  const { code, setCode, name, setName, busy, error, canJoin, joinBlocker, join } = useJoinGame();
  const resuming = useResumeGame();

  if (resuming) {
    return <View style={styles.screen}><ActivityIndicator color={colors.accent} /></View>;
  }

  return (
    <>
      <KeyboardScrollView>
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
