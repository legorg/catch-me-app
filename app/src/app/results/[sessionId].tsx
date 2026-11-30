import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Text } from 'react-native';

import { ApiError } from '@/api/client';
import type { GameResultResponse } from '@/api/types';
import Button from '@/components/button';
import Card from '@/components/card';
import FormSection from '@/components/form-section';
import { replayMap, ReplaySection } from '@/components/game-replay';
import GameResultSummary from '@/components/game-result-summary';
import KeyboardScrollView from '@/components/keyboard-scroll-view';
import MapScrollView from '@/components/map-scroll-view';
import { isValidGameId, normalizeGameId } from '@/game-result';
import { useT } from '@/i18n';
import { colors, styles } from '@/styles';
import { returnFromResult, useGameResult } from '@/use-game-result';
import { useReplay } from '@/use-replay';

/** The game's ID to look the result up again, selectable to copy it, with why to keep it to oneself. */
function GameIdSection({ sessionId }: { sessionId: string }) {
  const t = useT();
  return (
    <FormSection title={t('result.gameId')} footer={t('result.keepIdPrivate')}>
      <Text selectable style={styles.text} testID="result-game-id">{sessionId}</Text>
    </FormSection>
  );
}

/** The loaded result, led by its map like the lobby: the replay on the map, its controls and the summary below. */
function LoadedResult({ result, sessionId }: { result: GameResultResponse; sessionId: string }) {
  const t = useT();
  const replay = useReplay(result);
  return (
    <MapScrollView map={replayMap(result, replay)}>
      <ReplaySection replay={replay} startsAt={result.startsAt} />
      <GameResultSummary result={result} />
      <GameIdSection sessionId={sessionId} />
      <Button label={t('result.home')} variant="secondary" onPress={returnFromResult} testID="result-home" />
    </MapScrollView>
  );
}

function ResultContent({ sessionId }: { sessionId: string }) {
  const t = useT();
  const { result, error, busy, retry } = useGameResult(sessionId);
  const valid = isValidGameId(sessionId);
  const message = !valid ? t('result.invalidId')
    : error instanceof ApiError && error.status === 404 ? t('result.unavailable')
      : error instanceof Error ? error.message : t('common.backendUnreachable');
  if (result) return <LoadedResult result={result} sessionId={sessionId} />;
  return (
    <KeyboardScrollView>
      {busy && <Card>
        <ActivityIndicator size="large" color={colors.accent} />
        <Text accessibilityLiveRegion="polite" style={[styles.text, styles.centerText]}>{t('result.loading')}</Text>
      </Card>}
      {!!error && <Card>
        <Text accessibilityLiveRegion="polite" style={[styles.text, styles.error]}>{message}</Text>
        {valid && <Button label={t('result.retry')} onPress={retry} />}
      </Card>}
      <GameIdSection sessionId={sessionId} />
      <Button label={t('result.home')} variant="secondary" onPress={returnFromResult} testID="result-home" />
    </KeyboardScrollView>
  );
}

/** Direct entry and automatic game-end navigation use exactly this screen. */
export default function GameResultScreen() {
  const { sessionId } = useLocalSearchParams<{ sessionId?: string | string[] }>();
  const id = normalizeGameId(typeof sessionId === 'string' ? sessionId : '');
  return <ResultContent key={id} sessionId={id} />;
}
