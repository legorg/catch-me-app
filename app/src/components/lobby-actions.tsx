import { View } from 'react-native';

import Button from '@/components/button';
import { useT } from '@/i18n';
import { styles } from '@/styles';

/** The ready toggle and the leave button, stacked. */
export default function LobbyActions({ ready, busy, readyBlocker, spectator, onToggleReady, onLeave }: {
  ready: boolean;
  busy: boolean;
  /** Why the player cannot get ready yet, or null. */
  readyBlocker: string | null;
  spectator: boolean;
  onToggleReady: () => void;
  onLeave: () => void;
}) {
  const t = useT();
  return (
    <View style={styles.gapSmall}>
      {!spectator && <Button
        label={t(ready ? 'lobby.notReadyButton' : 'lobby.readyButton')}
        variant={ready ? 'secondary' : 'primary'}
        disabled={busy || readyBlocker !== null}
        disabledReason={readyBlocker}
        onPress={onToggleReady}
        testID="lobby-ready"
      />}
      <Button label={t('lobby.leave')} variant="secondary" disabled={busy} onPress={onLeave} />
    </View>
  );
}
