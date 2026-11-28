import { Ionicons } from '@expo/vector-icons';
import { MenuView, type NativeActionEvent } from '@expo/ui/community/menu';
import { Platform, View } from 'react-native';

import { inform } from '@/confirm';
import { translate, useT } from '@/i18n';
import { colors, homeHeader } from '@/styles';

/** Runs the picked menu action: showing the join codes, or explaining the test mode. */
function pressHandler(onShowCodes: () => void) {
  return ({ nativeEvent: { event } }: NativeActionEvent) => {
    if (event === 'joinCodes') onShowCodes();
    else if (event === 'testMode') inform(translate('lobby.testMode'), translate('lobby.testModeText'));
  };
}

/**
 * The lobby's overflow menu, like the home screen's: the join codes (in a sheet, see JoinCodesSheet), and in a
 * test game what the test mode means.
 */
export default function LobbyMenu({ testMode, onShowCodes }: { testMode: boolean; onShowCodes: () => void }) {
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
        <Ionicons name={Platform.OS === 'ios' ? 'ellipsis-horizontal-circle' : 'ellipsis-vertical'} size={24} color={colors.white} />
      </View>
    </MenuView>
  );
}
