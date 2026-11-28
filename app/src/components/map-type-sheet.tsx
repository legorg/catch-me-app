import { BottomSheetModal, BottomSheetView } from '@expo/ui/community/bottom-sheet';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, Text } from 'react-native';

import Segmented from './segmented';
import { useT, type MessageKey } from '../i18n';
import { colors, mapStyles, mapTypeSheet as styles, styles as shared } from '../styles';
import { useMapTypeSheet } from '../use-map-type-sheet';

export type MapType = 'standard' | 'satellite' | 'hybrid';

const OPTIONS: { type: MapType; label: MessageKey }[] = [
  { type: 'standard', label: 'map.typeStandard' },
  { type: 'satellite', label: 'map.typeSatellite' },
  { type: 'hybrid', label: 'map.typeHybrid' },
];

type Props = {
  mapType: MapType;
  onChange: (mapType: MapType) => void;
};

/**
 * A map control that opens a native bottom sheet (a SwiftUI sheet on iOS, Material 3's modal bottom sheet on Android)
 * to switch between the map, satellite and hybrid view. It can be swiped down, and fits its content.
 */
export default function MapTypeSheet({ mapType, onChange }: Props) {
  const t = useT();
  const { sheet, show, choose } = useMapTypeSheet(onChange);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={t('map.type')} onPress={show} style={mapStyles.locateButton}>
        <Ionicons name="layers" size={20} color={colors.background} />
      </Pressable>
      <BottomSheetModal ref={sheet} enablePanDownToClose>
        <BottomSheetView style={styles.content}>
          <Text accessibilityRole="header" style={shared.heading}>{t('map.type')}</Text>
          <Segmented options={OPTIONS.map(({ type, label }) => ({ value: type, label: t(label) }))}
            selected={mapType} onChange={choose} accessibilityLabel={t('map.type')} />
        </BottomSheetView>
      </BottomSheetModal>
    </>
  );
}
