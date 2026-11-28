import { Text as SwiftUIText } from '@expo/ui/swift-ui';
import { accessibilityIdentifier, animation, Animation, contentTransition, font, foregroundStyle, monospacedDigit } from '@expo/ui/swift-ui/modifiers';
import { Platform, Text, type StyleProp, type TextStyle } from 'react-native';

import NativeHost from './native-host';

type Props = {
  /** What is shown, e.g. "4:59" or "3". */
  text: string;
  /** The number behind the text: each change rolls the digits over. */
  value: number;
  /** iOS: the font size and colour of the SwiftUI text; without a colour the label colour, e.g. on glass. */
  size: number;
  color?: string;
  /** Android: the text's style. */
  style: StyleProp<TextStyle>;
  testID?: string;
};

/**
 * iOS: SwiftUI text whose digits roll over as they count down, like the Clock app's timer, in SF Rounded. For use
 * inside a SwiftUI view; RollingNumber hosts it on its own.
 */
export function rollingText({ text, value, size, color, testID }: Omit<Props, 'style'>) {
  return (
    <SwiftUIText modifiers={[
      font({ size, weight: 'bold', design: 'rounded' }), monospacedDigit(), foregroundStyle(color ?? 'primary'),
      contentTransition('numericText', { countsDown: true }), animation(Animation.default, value),
      ...(testID ? [accessibilityIdentifier(testID)] : []),
    ]}>{text}</SwiftUIText>
  );
}

/** A counting-down number: rolling digits on iOS, plain text on Android. */
export default function RollingNumber({ style, ...props }: Props) {
  if (Platform.OS === 'ios') return <NativeHost fitWidth>{rollingText(props)}</NativeHost>;
  return <Text accessibilityLiveRegion="polite" style={style} testID={props.testID}>{props.text}</Text>;
}
