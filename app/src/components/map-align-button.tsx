import IconButton from './icon-button';
import { useT } from '../i18n';

/** Shown on a map whose grid is turned: a tap turns the map so that row 1 is on top and the grid looks straight. */
export default function MapAlignButton({ onPress }: { onPress: () => void }) {
  const t = useT();
  return <IconButton icon="grid-outline" symbol="square.grid.3x3" size={20} label={t('map.alignGrid')} onPress={onPress} />;
}
