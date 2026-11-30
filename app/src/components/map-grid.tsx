import { Text } from 'react-native';
import { Marker, Polygon, Polyline, type LatLng } from 'react-native-maps';

import type { Playground } from '../api/types';
import { cellCorners, cellLabels, gridLines, playgroundCorners } from '../playground';
import { colors, mapStyles as styles } from '../styles';
import type { CellHighlight } from './playground-map';

type Props = {
  playground: Playground;
  highlights: CellHighlight[];
  onSelect: (coordinate: LatLng) => void;
};

/** The playground's boundary, highlighted cells, grid lines and cell labels. */
export default function MapGrid({ playground, highlights, onSelect }: Props) {
  return (
    <>
      <Polygon coordinates={playgroundCorners(playground)} strokeColor={colors.background} strokeWidth={3} fillColor={colors.playgroundFill} />
      {highlights.map(({ cell, color, faded }, index) => (
        <Polygon key={`${index}-${cell}-${faded ? 'faded' : ''}`} coordinates={cellCorners(playground, cell)} strokeColor={faded ? `${color}66` : color} strokeWidth={3}
          fillColor={`${color}${faded ? '1a' : '55'}`} tappable={false} />
      ))}
      {gridLines(playground).map((coordinates, index) => (
        <Polyline key={index} coordinates={coordinates} strokeColor={colors.background} strokeWidth={1} />
      ))}
      {cellLabels(playground).map(({ label, coordinate }) => (
        <Marker key={label} coordinate={coordinate} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false} stopPropagation onPress={() => onSelect(coordinate)}>
          <Text style={styles.label}>{label}</Text>
        </Marker>
      ))}
    </>
  );
}
