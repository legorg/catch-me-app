import { Ionicons } from '@expo/vector-icons';
import { memo } from 'react';
import { Platform, Text, View } from 'react-native';
import { Marker } from 'react-native-maps';

import { colors, dynamicStyles, mapStyles as styles } from '../styles';
import { useMarkerSnapshot } from '../use-marker-snapshot';
import type { MapMarker } from './playground-map';

// Apple Maps centers the pin on the coordinate; lift it by half its height so the tip lands there. Google Maps already does.
const PIN_OFFSET = Platform.OS === 'ios' ? { x: 0, y: -20 } : undefined;

// A numbered pin is 40 high with its tip at the bottom. iOS works out `anchor` from the view size before the view
// is laid out, which leaves the tip too low, so it gets an explicit offset (half the height) instead.
const NUMBERED_PIN_ANCHOR = Platform.OS === 'ios' ? undefined : { x: 0.5, y: 1 };
const NUMBERED_PIN_OFFSET = Platform.OS === 'ios' ? { x: 0, y: -20 } : undefined;

// A dot's middle is the coordinate: Apple Maps centers custom views already, Google Maps needs the anchor.
const DOT_ANCHOR = Platform.OS === 'ios' ? undefined : { x: 0.5, y: 0.5 };

type Props = Omit<MapMarker, 'id' | 'faded' | 'coordinate'> & {
  latitude: number;
  longitude: number;
  opacity?: number;
};

/**
 * The native pin cannot hold text, so a marker with a number or a symbol is drawn: a round head with it and a
 * pointed tail. Without either it is the native pin; a dot is centered on the coordinate.
 */
function MapPin({ latitude, longitude, title, description, color, label, dot, icon, opacity }: Props) {
  const coordinate = { latitude, longitude };
  const { tracking, onLayout } = useMarkerSnapshot();
  if (dot) {
    return (
      <Marker coordinate={coordinate} title={title} description={description} anchor={DOT_ANCHOR} tracksViewChanges={tracking} opacity={opacity} stopPropagation>
        <View onLayout={onLayout} style={[styles.dot, dynamicStyles.pinHead(color)]}>
          {label !== undefined && <Text style={styles.dotLabel}>{label}</Text>}
        </View>
      </Marker>
    );
  }
  if (label === undefined && icon === undefined) {
    return <Marker coordinate={coordinate} title={title} description={description} pinColor={color} centerOffset={PIN_OFFSET} opacity={opacity} stopPropagation />;
  }
  return (
    <Marker coordinate={coordinate} title={title} description={description} anchor={NUMBERED_PIN_ANCHOR} centerOffset={NUMBERED_PIN_OFFSET} tracksViewChanges={tracking} opacity={opacity} stopPropagation>
      {/* Not collapsable: Android would flatten this background-less view away, and the head and tail laid out
          in it would land outside the marker's bitmap (only the tail's triangles showed). */}
      <View collapsable={false} onLayout={onLayout} style={styles.numberedPin}>
        {/* White triangle behind, colored one in front and over the head's border: together a bordered tail. */}
        <View style={styles.pinTailBorder} />
        <View style={[styles.pinHead, dynamicStyles.pinHead(color)]}>
          {icon ? <Ionicons name={icon} size={18} color={colors.white} /> : <Text style={styles.pinNumber}>{label}</Text>}
        </View>
        <View style={[styles.pinTail, dynamicStyles.pinTail(color)]} />
      </View>
    </Marker>
  );
}

// Clock ticks and polls recreate marker objects even when nothing changed. Keep all props scalar so memo
// can leave the native marker (and its open callout) alone until its displayed data actually changes.
export default memo(MapPin);
