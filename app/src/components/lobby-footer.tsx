import type { ComponentProps } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import LobbyActions from '@/components/lobby-actions';
import { dynamicStyles, styles } from '@/styles';

type Props = ComponentProps<typeof LobbyActions> & {
  /** Why the game has not started yet (see lobbyStatus). */
  status: { text: string; kind: 'starting' | 'you' | 'waiting' };
};

const STATUS_STYLE = { starting: styles.accentText, you: styles.accentText, waiting: null } as const;

/** Pinned below the lobby's content: why the game has not started yet, right above the ready and leave buttons. */
export default function LobbyFooter({ status, ...actions }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bottomBar, dynamicStyles.bottomBarFill(insets.bottom + 10)]}>
      <Text accessibilityLiveRegion="polite" testID="lobby-status" style={[styles.text, STATUS_STYLE[status.kind]]}>{status.text}</Text>
      <LobbyActions {...actions} />
    </View>
  );
}
