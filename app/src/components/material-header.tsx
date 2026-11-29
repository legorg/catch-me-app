import { Icon, IconButton, RNHostView, Text, TopAppBar } from '@expo/ui/jetpack-compose';
import type { NativeStackHeaderProps } from 'expo-router';
import { isValidElement } from 'react';

import NativeHost from './native-host';
import { useT } from '../i18n';
import { colors, nativeStyles, styles } from '../styles';

const BACK_ICON = require('../../assets/icons/arrow_back.xml');

/** The screen's background behind, its text colour for the title, the back arrow and the actions. */
const HEADER_COLORS = {
  containerColor: colors.background,
  titleContentColor: colors.text,
  navigationIconContentColor: colors.text,
  actionIconContentColor: colors.text,
};

/** Android's header: a Material 3 top app bar with the screen's title, a back arrow, and its right-hand items. */
export default function MaterialHeader({ back, options, route, navigation }: NativeStackHeaderProps) {
  const t = useT();
  const title = typeof options.title === 'string' ? options.title : route.name;
  const right = options.headerRight?.({ tintColor: colors.white, canGoBack: !!back });
  return (
    <NativeHost>
      {/* The app's colours, not the Compose theme's: they differ when they don't come from Material (see styles.ts). */}
      <TopAppBar colors={HEADER_COLORS}>
        <TopAppBar.Title>
          <Text maxLines={1} overflow="ellipsis" style={nativeStyles.headerTitle}>{title}</Text>
        </TopAppBar.Title>
        {/* Also on the first screen of a nested stack: going back then leaves that stack. */}
        {back && <TopAppBar.NavigationIcon>
          <IconButton onClick={navigation.goBack}>
            <Icon source={BACK_ICON} contentDescription={t('common.back')} />
          </IconButton>
        </TopAppBar.NavigationIcon>}
        {isValidElement(right) && <TopAppBar.Actions>
          <RNHostView matchContents>{right}</RNHostView>
        </TopAppBar.Actions>}
      </TopAppBar>
    </NativeHost>
  );
}
