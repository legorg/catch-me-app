import { BlurView } from 'expo-blur';
import type { ReactNode } from 'react';
import { Platform, View, type StyleProp, type ViewStyle } from 'react-native';

import { cardMaterial, cardStyles, styles } from '../styles';

type Props = {
  children: ReactNode;
  /** The card's shape and padding; a padded rounded card by default. */
  style?: StyleProp<ViewStyle>;
};

/** Content raised over the screen: a frosted blur on iOS, a solid Material surface on Android. */
export default function Card({ children, style = styles.card }: Props) {
  if (Platform.OS === 'ios') {
    return <BlurView {...cardMaterial} style={[style, cardStyles.blurred]}>{children}</BlurView>;
  }
  return <View style={style}>{children}</View>;
}
