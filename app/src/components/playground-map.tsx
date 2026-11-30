import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Circle, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';

import type { Coordinates, Playground } from '../api/types';
import { SKETCH_COLOR, type MarkerIcon } from '../lobby';
import { DEFAULT_CENTER } from '../playground';
import { dynamicStyles, mapStyles as styles } from '../styles';
import { useMapDrawing } from '../use-map-drawing';
import { useMapHeading } from '../use-map-heading';
import { useMapLocate } from '../use-map-locate';
import { useMapRegion } from '../use-map-region';
import MapControls, { type MapType } from './map-controls';
import MapCrosshair from './map-crosshair';
import MapDrawingOverlay from './map-drawing-overlay';
import MapGrid from './map-grid';
import MapPin from './map-pin';

export type CellHighlight = { cell: string; title: string; color: string; faded?: boolean };

export type MapMarker = {
  id: string;
  coordinate: Coordinates;
  title: string;
  description: string;
  color: string;
  /** A number or short text shown inside the pin. */
  label?: string;
  /** A small dot centered on the coordinate instead of a pin, e.g. a moving player in the replay. */
  dot?: boolean;
  /** A symbol in the pin's head instead of a number, telling kinds of joker results apart. */
  icon?: MarkerIcon;
  /** Drawn pale, e.g. a replayed joker result that is over and about to disappear. */
  faded?: boolean;
};

export type MapLine = { id: string; coordinates: Coordinates[]; color: string; dashed?: boolean; faded?: boolean };

export type MapCircle = { id: string; center: Coordinates; radius: number; color: string; faded?: boolean };

/** Hex alpha of faded map objects' outlines and fills. */
const FADED_ALPHA = '66';
const FADED_FILL_ALPHA = '1a';
/** Opacity of faded markers. */
const FADED_OPACITY = 0.45;
/** Dash and gap lengths of dashed lines, in points. */
const DASH_PATTERN = [8, 6];

export type PlaygroundMapProps = {
  playground: Playground | null;
  editable: boolean;
  onSelect: (center: Coordinates) => void;
  highlights?: CellHighlight[];
  markers?: MapMarker[];
  /** Lines drawn over the grid, e.g. the team's sketches. */
  lines?: MapLine[];
  /** Circles drawn over the grid, e.g. the team's trap; radius in meters. */
  circles?: MapCircle[];
  /**
   * While set, finger moves draw a line instead of moving the map. Called with the line (at least two points)
   * when the finger lifts; the line stays visible until the returned promise settles.
   */
  onDraw?: (points: Coordinates[]) => Promise<void>;
  /** While set, the grid stays where it is and the point under the crosshair is picked whenever the map comes to rest. */
  onPick?: (point: Coordinates) => void;
  /** While set, a tap on the map reports the tapped point instead of moving the grid. */
  onTap?: (point: Coordinates) => void;
  /** Fill the parent instead of using the default height. */
  fullscreen?: boolean;
  /** Extra space around the location button, e.g. safe-area insets under a fullscreen map. */
  controlsInset?: { bottom?: number; right?: number };
  /** Disable the device location dot and locate button for caught spectators. */
  locationEnabled?: boolean;
  /** Allow turning the map with two fingers; a north button then turns it back. */
  rotatable?: boolean;
  /** Keep the map turned so that the grid's row 1 is on top, also after it refits; implies rotatable. */
  alignToGrid?: boolean;
  /** Called when the user turns the map, with where its top now points (degrees clockwise from north). */
  onHeadingChange?: (heading: number) => void;
};

/** On a turned map, the control that turns it straight: first the grid's row 1 to the top (on a turned grid), then north. */
function orientationControl(heading: ReturnType<typeof useMapHeading>, rotatable: boolean, gridRotation: number) {
  const north = rotatable && !heading.pointsTo(0);
  const grid = rotatable && gridRotation !== 0 && !heading.pointsTo(gridRotation);
  if (!north && !grid) return null;
  return { heading: heading.heading, next: grid ? 'grid' as const : 'north' as const, onPress: () => heading.turnTo(grid ? gridRotation : 0) };
}

export default function PlaygroundMap({ playground, editable, onSelect, highlights = [], markers = [], lines = [], circles = [], onDraw, onPick, onTap, fullscreen = false, controlsInset, locationEnabled = true, rotatable: rotatableProp = false, alignToGrid = false, onHeadingChange }: PlaygroundMapProps) {
  const center = playground?.center ?? DEFAULT_CENTER;
  const bounds = playground?.bounds;
  const rotatable = rotatableProp || alignToGrid;
  // On a turned grid, turning the map by the grid's rotation puts row 1 on top.
  const gridRotation = playground?.rotationDegrees ?? 0;
  const { map, anchor, select, onPress, onLayout, onMapReady, onRegionChangeComplete, isMuted } = useMapRegion({ playground, editable, onSelect, onPick, heading: alignToGrid ? gridRotation : undefined });
  const { drawing, stroke, responder } = useMapDrawing(map, onDraw);
  const { locationGranted, locating, locateError, locate } = useMapLocate(map, editable, select);
  const heading = useMapHeading(map, { rotatable, onRegionChangeComplete, isMuted, onHeadingChange });
  const [mapType, setMapType] = useState<MapType>('standard');  return (
    <View style={fullscreen ? styles.fullscreen : styles.map} onLayout={onLayout} testID={onPick ? 'joker-point-map' : undefined}>
      <MapView
        ref={map}
        onMapReady={onMapReady}
        style={StyleSheet.absoluteFill}
        // iOS uses Apple Maps, which works in Expo Go without a Google key.
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={{
          ...center,
          latitudeDelta: bounds ? (bounds.north - bounds.south) * 2 : 0.03,
          longitudeDelta: bounds ? (bounds.east - bounds.west) * 2 : 0.03,
        }}
        // The grid colors are made for a light map, so ignore the phone's dark mode.
        userInterfaceStyle="light"
        mapType={mapType}
        rotateEnabled={rotatable && !drawing}
        // Our own north button looks the same on both platforms.
        showsCompass={false}
        pitchEnabled={false}
        // While drawing, the finger draws and the map stays where it is.
        scrollEnabled={!drawing}
        zoomEnabled={!drawing}
        // The blue dot, once the user has allowed location.
        showsUserLocation={locationEnabled && locationGranted}
        showsMyLocationButton={false}
        toolbarEnabled={false}
        // Panning moves the grid: it stays centered on the map.
        onRegionChangeComplete={heading.onRegionChangeComplete}
        onPress={onTap ? (event) => onTap(event.nativeEvent.coordinate) : onPress}
      >
        {playground && <MapGrid playground={playground} highlights={highlights} onSelect={onTap ?? select} />}
        {circles.map(({ id, center: circleCenter, radius, color, faded }) => (
          // The key includes the color so a status change redraws the native circle.
          <Circle key={`${id}-${color}-${faded ? 'faded' : ''}`} center={circleCenter} radius={radius} strokeColor={faded ? `${color}${FADED_ALPHA}` : color}
            strokeWidth={3} fillColor={`${color}${faded ? FADED_FILL_ALPHA : '40'}`} />
        ))}
        {lines.map(({ id, coordinates, color, dashed, faded }) => (
          <Polyline key={`${id}-${faded ? 'faded' : ''}`} coordinates={coordinates} strokeColor={faded ? `${color}${FADED_ALPHA}` : color} strokeWidth={dashed ? 3 : 4}
            lineDashPattern={dashed ? DASH_PATTERN : undefined} lineCap="round" lineJoin="round" />
        ))}
        {stroke.length >= 2 && <Polyline coordinates={stroke} strokeColor={SKETCH_COLOR} strokeWidth={4} lineCap="round" lineJoin="round" />}
        {markers.map(({ id, faded, coordinate, ...marker }) => (
          <MapPin key={[id, marker.label, marker.icon, faded && 'faded'].filter(Boolean).join('-')} {...marker} latitude={coordinate.latitude} longitude={coordinate.longitude} opacity={faded ? FADED_OPACITY : undefined} />
        ))}
      </MapView>
      {(editable || onPick) && <MapCrosshair anchor={anchor} />}
      {drawing && <MapDrawingOverlay {...responder} />}
      <MapControls style={dynamicStyles.locate(controlsInset)} mapType={mapType} onMapTypeChange={setMapType}
        orientation={orientationControl(heading, rotatable, gridRotation)}
        locate={locationEnabled ? { locating, error: locateError, onPress: locate } : null} />
    </View>
  );
}
