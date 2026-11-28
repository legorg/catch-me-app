import { Ionicons } from '@expo/vector-icons';
import { VStack } from '@expo/ui/swift-ui';
import { Platform, Text, View } from 'react-native';

import { glassNotice } from '@/components/glass-hud';
import NativeHost from '@/components/native-host';
import { colors, overMapScheme, overlay, space, styles } from '@/styles';

type Source = 'location' | 'poll' | 'sketch' | 'timeline';

/** What each error is about, at a glance: the device's location, the connection, the sketch, the timeline. */
const ICONS = { location: 'location-outline', poll: 'cloud-offline-outline', sketch: 'brush-outline', timeline: 'list-outline' } as const;

/** iOS: the same as SF Symbols. */
const SYMBOLS = { location: 'location.slash', poll: 'icloud.slash', sketch: 'pencil.tip', timeline: 'list.bullet' } as const;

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
 * On iOS glass pills, like the HUD.
 */
export default function ErrorPills({ location, poll, sketch, timeline = '' }: ErrorPillsProps) {
  if (Platform.OS === 'ios') {
    const notices = ([['poll', poll], ['location', location], ['sketch', sketch], ['timeline', timeline]] as const)
      .filter(([, message]) => !!message);
    if (notices.length === 0) return null;
    return (
      <View pointerEvents="none">
        <NativeHost colorScheme={overMapScheme}>
          <VStack spacing={space.sm}>{notices.map(([source, message]) => glassNotice(SYMBOLS[source], message))}</VStack>
        </NativeHost>
      </View>
    );
  }
  return (
    <>
      <ErrorNotice source="poll" message={poll} live />
      <ErrorNotice source="location" message={location} />
      <ErrorNotice source="sketch" message={sketch} live />
      <ErrorNotice source="timeline" message={timeline} live />
    </>
  );
}
