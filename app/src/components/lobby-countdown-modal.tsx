import { Modal, Text, View } from 'react-native';

import RollingNumber from '@/components/rolling-number';
import { useT } from '@/i18n';
import { noop } from '@/lobby';
import { colors, displaySize, styles } from '@/styles';

/** Covers everything until the game screen replaces the lobby; un-readying or leaving closes it. */
export default function LobbyCountdownModal({ countdown }: { countdown: number | null }) {
  const t = useT();
  return (
    <Modal visible={countdown !== null && countdown > 0} animationType="fade" statusBarTranslucent onRequestClose={noop}>
      <View style={[styles.screen, styles.countdownScreen]}>
        <Text style={styles.heading}>{t('lobby.countdownTitle')}</Text>
        <RollingNumber text={String(countdown)} value={countdown ?? 0} size={displaySize.countdown} color={colors.accent}
          style={styles.countdown} testID="lobby-countdown" />
      </View>
    </Modal>
  );
}
