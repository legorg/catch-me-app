import { router } from 'expo-router';

import Button from '@/components/button';
import FormSection from '@/components/form-section';
import JokerSettings from '@/components/joker-settings-card';
import KeyboardScrollView from '@/components/keyboard-scroll-view';
import Slider from '@/components/slider';
import { useCreateGameContext } from '@/create-game-context';
import { useT } from '@/i18n';
import { MAX_REVEAL_INTERVAL_MINUTES, REVEAL_INTERVAL_STEP_MINUTES } from '@/playground';

/** Step 2: how often runners are revealed and which jokers the hunters get. */
export default function CreateRulesScreen() {
  const t = useT();
  const game = useCreateGameContext();
  return (
    <KeyboardScrollView>
      <FormSection title={t('create.revealInterval')} footer={t('create.revealIntervalHint')}>
        <Slider title={t('create.revealIntervalLabel')} label={t('create.revealIntervalLabel')} valueText={t('create.minutes', { minutes: game.revealInterval })}
          value={game.revealInterval} min={REVEAL_INTERVAL_STEP_MINUTES} max={MAX_REVEAL_INTERVAL_MINUTES} step={REVEAL_INTERVAL_STEP_MINUTES}
          onChange={game.setRevealInterval} disabled={game.busy} />
      </FormSection>
      <JokerSettings settings={game.jokers} onChange={game.setJokerAllowance} onZoneAlertChange={game.setZoneAlert} disabled={game.busy} />
      <Button label={t('create.next')} onPress={() => router.push('/create/route')} />
    </KeyboardScrollView>
  );
}
