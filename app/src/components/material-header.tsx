import { Icon, IconButton, RNHostView, Text, TopAppBar } from '@expo/ui/jetpack-compose';
import type { NativeStackHeaderProps } from 'expo-router';
import { isValidElement } from 'react';

import NativeHost from './native-host';
import { useT } from '../i18n';
import { colors, nativeStyles } from '../styles';

const BACK_ICON = require('../../assets/icons/arrow_back.xml');

/** Android's header: a Material 3 top app bar with the screen's title, a back arrow, and its right-hand items. */
export default function MaterialHeader({ back, options, route, navigation }: NativeStackHeaderProps) {
  const t = useT();
  const title = typeof options.title === 'string' ? options.title : route.name;
  const right = options.headerRight?.({ tintColor: colors.white, canGoBack: !!back });
  return (
    // The bar's colours come from the theme: its surface behind, the content colours on top.
    <NativeHost>
      <TopAppBar>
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
