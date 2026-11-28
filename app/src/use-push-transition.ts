import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

/** How far a page slides in, in points: a hint of the platforms' push, not the whole width. */
const OFFSET = 48;

/**
 * A drill-down's page change animated like a navigation push: a detail (`page` set) slides in from the end, the list
 * (`page` null) from the start, fading in. The first page shows without animation, as the sheet itself animates in.
 */
export function usePushTransition(page: string | null) {
  const [progress] = useState(() => new Animated.Value(1));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    progress.setValue(0);
    Animated.timing(progress, { toValue: 1, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [page, progress]);
  const from = page === null ? -OFFSET : OFFSET;
  return { opacity: progress, transform: [{ translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] };
}
