import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { colors, overlay, styles } from '@/styles';

type Source = 'location' | 'poll' | 'sketch' | 'timeline';

/** What each error is about, at a glance: the device's location, the connection, the sketch, the timeline. */
const ICONS = { location: 'location-outline', poll: 'cloud-offline-outline', sketch: 'brush-outline', timeline: 'list-outline' } as const;

function ErrorNotice({ source, message, live = false }: { source: Source; message: string; live?: boolean }) {
  if (!message) return null;
  return (
    <View pointerEvents="none" style={overlay.notice}>
      <Ionicons name={ICONS[source]} size={18} color={colors.error} />
      <Text accessibilityLiveRegion={live ? 'polite' : undefined} style={[styles.hint, styles.error, styles.flex]}>{message}</Text>
    </View>
  );
}

type ErrorPillsProps = { location: string; poll: string; sketch: string; timeline?: string };

/**
 * Location, polling, sketch and timeline errors below the HUD, where the screen's status is, clear of the action bar
 * and the sheets; quieter than the red banners, which are for news about the game. Empty ones are left out.
 */
export default function ErrorPills({ location, poll, sketch, timeline = '' }: ErrorPillsProps) {
  return (
    <>
      <ErrorNotice source="poll" message={poll} live />
      <ErrorNotice source="location" message={location} />
      <ErrorNotice source="sketch" message={sketch} live />
      <ErrorNotice source="timeline" message={timeline} live />
    </>
  );
}
