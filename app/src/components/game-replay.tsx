import { Text, View } from 'react-native';

import type { GameResultResponse } from '@/api/types';
import Button from '@/components/button';
import FormSection from '@/components/form-section';
import type { FullscreenMapProps } from '@/components/fullscreen-map';
import Segmented from '@/components/segmented';
import Slider from '@/components/slider';
import { useT } from '@/i18n';
import { formatDuration, noop } from '@/lobby';
import { formatReplayTime, REPLAY_SPEEDS } from '@/replay';
import { dynamicStyles, replayStyles, styles } from '@/styles';
import type { useReplay } from '@/use-replay';

type Replay = ReturnType<typeof useReplay>;

/** Whole seconds: the slider moves the replay clock second by second. */
const SECOND = 1000;

/** A dot per team in its colour on the map: the runners, then each hunter team. */
function ReplayLegend({ replay }: { replay: Replay }) {
  const t = useT();
  return (
    <View style={replayStyles.legend}>
      {replay.legend.map((entry) => (
        <View key={entry.key} style={replayStyles.legendItem}>
          <View style={[replayStyles.legendDot, dynamicStyles.pinHead(entry.color)]} />
          <Text style={styles.text}>{entry.team === 'runner' ? t('team.runners') : entry.hunterTeam ?? t('result.noHunterTeam')}</Text>
        </View>
      ))}
    </View>
  );
}

/** The replay clock on a native slider: the time of day above it, how far into the game at its end. */
function ReplayClock({ replay, startsAt }: { replay: Replay; startsAt: string }) {
  const t = useT();
  const { at, duration, seek } = replay;
  return (
    <Slider title={t('replay.clockTime', { time: formatReplayTime(startsAt, at) })} label={t('replay.scrubber')}
      valueText={t('replay.time', { at: formatDuration(Math.floor(at / SECOND)), total: formatDuration(Math.floor(duration / SECOND)) })}
      value={at} min={0} max={duration} step={SECOND} continuous onChange={seek} testID="result-replay-clock" />
  );
}

/** How fast the replay runs, as a native segmented control, and the one button to play or pause it. */
function ReplayButtons({ replay }: { replay: Replay }) {
  const t = useT();
  const { running, speed, setSpeed, toggle } = replay;
  return (
    <View style={styles.gapMedium}>
      <Segmented options={REPLAY_SPEEDS.map((option) => ({ value: option, label: t('replay.speed', { speed: option }) }))}
        selected={speed} onChange={setSpeed} accessibilityLabel={t('replay.speedLabel')} />
      <Button label={t(running ? 'replay.pause' : 'replay.play')} onPress={toggle} />
    </View>
  );
}

/** The replay's controls below the map, a row each; the clock stays in the screen, so fullscreen shares it. */
export function ReplaySection({ replay, startsAt }: { replay: Replay; startsAt: string }) {
  const t = useT();
  return (
    <FormSection title={t('replay.title')} footer={t('replay.legend')}>
      <ReplayLegend replay={replay} />
      <ReplayClock replay={replay} startsAt={startsAt} />
      <ReplayButtons replay={replay} />
    </FormSection>
  );
}

/** The same controls below the fullscreen map. */
function ReplayFooter({ replay, startsAt }: { replay: Replay; startsAt: string }) {
  return (
    <View style={styles.gapMedium}>
      <ReplayLegend replay={replay} />
      <ReplayClock replay={replay} startsAt={startsAt} />
      <ReplayButtons replay={replay} />
    </View>
  );
}

/** The result screen's map: the playground with every player where they were at the replay's time, and their trails. */
export function replayMap(result: GameResultResponse, replay: Replay): FullscreenMapProps {
  return {
    playground: result.playground, editable: false, onSelect: noop, markers: replay.markers, lines: replay.lines, circles: replay.circles,
    highlights: replay.highlights, locationEnabled: false, rotatable: true,
    fullscreenFooter: <ReplayFooter replay={replay} startsAt={result.startsAt} />,
  };
}
