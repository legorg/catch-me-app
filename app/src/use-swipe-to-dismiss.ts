import { useState } from 'react';
import { Animated, Dimensions, PanResponder } from 'react-native';

/** How far, in points, or how fast a release must throw the banner to dismiss it. */
const DISMISS_DISTANCE = 96;
const DISMISS_VELOCITY = 0.6;

/**
 * A sideways swipe that dismisses: the view follows the finger and fades; released far or fast enough, it flies out
 * and onDismiss runs, otherwise it springs back. Vertical moves are left to what is below.
 */
export function useSwipeToDismiss(onDismiss: () => void) {
  const [offset] = useState(() => new Animated.Value(0));
  const [responder] = useState(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, { dx, dy }) => Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy),
    onPanResponderMove: Animated.event([null, { dx: offset }], { useNativeDriver: false }),
    onPanResponderRelease: (_, { dx, vx }) => {
      if (Math.abs(dx) < DISMISS_DISTANCE && Math.abs(vx) < DISMISS_VELOCITY) {
        Animated.spring(offset, { toValue: 0, useNativeDriver: false }).start();
        return;
      }
      const away = Math.sign(dx || vx) * Dimensions.get('window').width;
      Animated.timing(offset, { toValue: away, duration: 180, useNativeDriver: false }).start(() => onDismiss());
    },
    onPanResponderTerminate: () => Animated.spring(offset, { toValue: 0, useNativeDriver: false }).start(),
  }));
  const width = Dimensions.get('window').width;
  const style = {
    transform: [{ translateX: offset }],
    opacity: offset.interpolate({ inputRange: [-width, 0, width], outputRange: [0, 1, 0] }),
  };
  return { style, handlers: responder.panHandlers };
}

/** The alerts not swiped away yet in this game screen; an alert's text (with its time) tells it apart. */
export function useDismissedAlerts(alerts: string[]) {
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() => new Set());
  const dismiss = (text: string) => setDismissed((previous) => new Set(previous).add(text));
  return { visible: alerts.filter((text) => !dismissed.has(text)), dismiss };
}
