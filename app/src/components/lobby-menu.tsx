import { Ionicons } from '@expo/vector-icons';
import { MenuView, type NativeActionEvent } from '@expo/ui/community/menu';
import { Stack } from 'expo-router';
import { View } from 'react-native';

import { inform } from '@/confirm';
import { translate, useT } from '@/i18n';
import { colors, headerItem, homeHeader } from '@/styles';

type Props = { testMode: boolean; onShowCodes: () => void };

const explainTestMode = () => inform(translate('lobby.testMode'), translate('lobby.testModeText'));

/** Runs the picked menu action: showing the join codes, or explaining the test mode. */
function pressHandler(onShowCodes: () => void) {
  return ({ nativeEvent: { event } }: NativeActionEvent) => {
    if (event === 'joinCodes') onShowCodes();
    else if (event === 'testMode') explainTestMode();
  };
}

/**
 * Android: the lobby's overflow menu in the Material header, like the home screen's: the join codes (in a sheet, see
 * JoinCodesSheet), and in a test game what the test mode means.
 */
export default function LobbyMenu({ testMode, onShowCodes }: Props) {
  const t = useT();
  return (
    <MenuView
      onPressAction={pressHandler(onShowCodes)}
      actions={[
        { id: 'joinCodes', title: t('joinCodes.heading') },
        { id: 'testMode', title: t('lobby.testMode'), attributes: { hidden: !testMode } },
      ]}
    >
      <View accessible accessibilityRole="button" accessibilityLabel={t('home.more')} style={homeHeader.more}>
        <Ionicons name="ellipsis-vertical" size={24} color={colors.white} />
      </View>
    </MenuView>
  );
}

/** iOS: the same menu as a native header item. */
export function LobbyToolbar({ testMode, onShowCodes }: Props) {
  const t = useT();
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Menu icon="ellipsis" accessibilityLabel={t('home.more')} {...headerItem}>
        <Stack.Toolbar.MenuAction onPress={onShowCodes}>{t('joinCodes.heading')}</Stack.Toolbar.MenuAction>
        {testMode && <Stack.Toolbar.MenuAction onPress={explainTestMode}>{t('lobby.testMode')}</Stack.Toolbar.MenuAction>}
      </Stack.Toolbar.Menu>
    </Stack.Toolbar>
  );
}
