import type { NativeStackHeaderProps, Stack } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform } from 'react-native';

import MaterialHeader from './components/material-header';
import { colors } from './styles';

/** Android: rendered as an element, so the header's hooks run in a component of their own. */
const materialHeader = (props: NativeStackHeaderProps) => <MaterialHeader {...props} />;

/** The header look of every stack, so the nested create stack matches the root one. */
export const stackScreenOptions: ComponentProps<typeof Stack>['screenOptions'] = {
  // Android gets a Material 3 top app bar; the options below style iOS's native header.
  header: Platform.OS === 'android' ? materialHeader : undefined,
  headerBlurEffect: 'dark',
  headerTintColor: colors.white,
  headerBackButtonDisplayMode: 'minimal',
  headerTitleStyle: { fontWeight: '700' },
  headerShadowVisible: false,
  headerLargeTitle: true,
  headerLargeTitleShadowVisible: false,
  headerLargeTitleStyle: { color: colors.white },
  contentStyle: { backgroundColor: colors.background },
};
