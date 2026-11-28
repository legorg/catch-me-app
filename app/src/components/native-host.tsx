import { Host as ComposeHost } from '@expo/ui/jetpack-compose';
import { Host as SwiftUIHost } from '@expo/ui/swift-ui';
import type { ReactNode } from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';

import { composeTheme } from '../styles';

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /**
   * Also as wide as the content, e.g. a floating button; otherwise the host takes the width React Native gives it,
   * which a full-width control fills.
   */
  fitWidth?: boolean;
};

/**
 * Hosts native controls (Jetpack Compose on Android, SwiftUI on iOS) with the app's theme, as tall as its content.
 * Every native control goes through it: a Host's theme cannot come from a parent or from an app-wide setting.
 */
export default function NativeHost({ children, style, fitWidth = false }: Props) {
  const matchContents = fitWidth ? true : { vertical: true };
  if (Platform.OS === 'android') {
    return <ComposeHost matchContents={matchContents} style={style} {...composeTheme}>{children}</ComposeHost>;
  }
  // SwiftUI has no palette: the seed colour, when set, becomes the tint instead of the system blue.
  return <SwiftUIHost matchContents={matchContents} style={style} {...composeTheme}>{children}</SwiftUIHost>;
}
