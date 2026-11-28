import { Text, View } from 'react-native';

import type { RunnerStatus } from '@/api/types';
import { useT } from '@/i18n';
import { formatDuration } from '@/lobby';
import { overlay, styles } from '@/styles';

type GameHudProps = {
  /** Seconds until the next reveal, if one is scheduled. */
  nextReveal: number | null;
  outside: boolean;
  drawing: boolean;
  runnerStatus?: RunnerStatus;
  spectator: boolean;
  /** The runner's recent alerts about hunters, newest first. */
  alerts: string[];
  /** The runner is told about hunters, but the system does not allow notifications. */
  notificationsOff: boolean;
};

/**
 * The top of the game screen: a bar with the time to the next reveal and how the player's run ended,
 * then urgent news as banners of their own (hunters nearby, outside the playground), then quiet hints.
 */
export default function GameHud({ nextReveal, outside, drawing, runnerStatus, spectator, alerts, notificationsOff }: GameHudProps) {
  const t = useT();
  const ended = !spectator && (runnerStatus === 'caught' || runnerStatus === 'finished');
  return (
    <View pointerEvents="none" style={styles.gapSmall}>
      <View style={overlay.hud}>
        <View style={overlay.hudMain}>
          {nextReveal !== null && <View accessible accessibilityLabel={t('lobby.nextReveal', { time: formatDuration(nextReveal) })} style={overlay.hudTimer}>
            <Text style={styles.hint}>{t('game.nextReveal')}</Text>
            <Text style={overlay.timer}>{formatDuration(nextReveal)}</Text>
          </View>}
        </View>
        {ended && <Text style={styles.hint}>{t(runnerStatus === 'caught' ? 'catch.spectating' : 'finish.spectating')}</Text>}
        {spectator && <>
          {(runnerStatus === 'caught' || runnerStatus === 'finished') && <Text style={styles.text}>{t(runnerStatus === 'caught' ? 'catch.status' : 'finish.status')}</Text>}
          <View style={overlay.legend}>
            <Text style={[styles.hint, styles.runnerText]}>{t('spectator.runnerLegend')}</Text>
            <Text style={[styles.hint, styles.hunterText]}>{t('spectator.hunterLegend')}</Text>
            <Text style={styles.hint}>{t('spectator.outcomeLegend')}</Text>
          </View>
        </>}
        {notificationsOff && <Text style={styles.hint}>{t('notification.denied')}</Text>}
        {drawing && <Text style={styles.hint}>{t('sketch.hint')}</Text>}
      </View>
      {alerts.map((alert) => <View key={alert} style={overlay.banner}>
        <Text accessibilityLiveRegion="assertive" style={overlay.bannerText}>{alert}</Text>
      </View>)}
      {outside && <View style={overlay.banner}>
        <Text accessibilityLiveRegion="assertive" style={overlay.bannerText}>{t('lobby.outside')}</Text>
      </View>}
    </View>
  );
}
