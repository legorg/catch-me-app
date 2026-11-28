import { BlurView } from 'expo-blur';
import type { ComponentProps } from 'react';
import { Platform, Text, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import LobbyActions from '@/components/lobby-actions';
import { cardMaterial, cardStyles, dynamicStyles, styles } from '@/styles';

type Props = ComponentProps<typeof LobbyActions> & {
  /** Why the game has not started yet (see lobbyStatus). */
  status: { text: string; kind: 'starting' | 'you' | 'waiting' };
  /** iOS: the footer's height, for the content to leave room below its end. */
  onHeight?: (height: number) => void;
};

const STATUS_STYLE = { starting: styles.accentText, you: styles.accentText, waiting: null } as const;

/** Reports the laid-out height, if anyone listens. */
const reportHeight = (onHeight?: (height: number) => void) =>
  onHeight && (({ nativeEvent }: LayoutChangeEvent) => onHeight(nativeEvent.layout.height));

/**
 * Pinned below the lobby's content: why the game has not started yet, right above the ready and leave buttons.
 * On iOS frosted and floating, the content scrolling under it; on Android a solid bar below the content.
 */
export default function LobbyFooter({ status, onHeight, ...actions }: Props) {
  const insets = useSafeAreaInsets();
  const content = <>
    <Text accessibilityLiveRegion="polite" testID="lobby-status" style={[styles.text, STATUS_STYLE[status.kind]]}>{status.text}</Text>
    <LobbyActions {...actions} />
  </>;
  const style = [styles.bottomBar, dynamicStyles.bottomBarFill(insets.bottom + 10)];
  if (Platform.OS === 'ios') {
    return (
      <BlurView {...cardMaterial} style={[style, cardStyles.blurred, styles.floatingBottomBar]}
        onLayout={reportHeight(onHeight)}>
        {content}
      </BlurView>
    );
  }
  return <View style={style}>{content}</View>;
}
