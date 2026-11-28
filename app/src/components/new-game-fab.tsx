import { ExtendedFloatingActionButton, Icon, Text } from '@expo/ui/jetpack-compose';
import { testID } from '@expo/ui/jetpack-compose/modifiers';
import { router } from 'expo-router';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import NativeHost from './native-host';
import { useT } from '../i18n';
import { dynamicStyles, homeStyles } from '../styles';

const ADD_ICON = require('../../assets/icons/add.xml');

/** Android: "New game" as a Material 3 extended floating action button; iOS has a "+" in the header instead. */
export default function NewGameFab({ disabled = false }: { disabled?: boolean }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  if (Platform.OS !== 'android' || disabled) return null;
  return (
    // Floats in the corner, so nothing else gives it a width: it takes its content's.
    <NativeHost fitWidth style={[homeStyles.fab, dynamicStyles.fab(insets)]}>
      <ExtendedFloatingActionButton onClick={() => router.push('/create')} modifiers={[testID('home-create')]}>
        <ExtendedFloatingActionButton.Icon><Icon source={ADD_ICON} /></ExtendedFloatingActionButton.Icon>
        <ExtendedFloatingActionButton.Text><Text>{t('home.create')}</Text></ExtendedFloatingActionButton.Text>
      </ExtendedFloatingActionButton>
    </NativeHost>
  );
}
