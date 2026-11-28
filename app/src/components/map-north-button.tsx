import IconButton from './icon-button';
import { useT } from '../i18n';
import { colors } from '../styles';

type Props = {
  /** Where the top of the map points, in degrees clockwise from north. */
  heading: number;
  onPress: () => void;
};

/** Shown on a turned map: the arrow points north, a tap turns the map back to north-up. */
export default function MapNorthButton({ heading, onPress }: Props) {
  const t = useT();
  return <IconButton icon="arrow-up" symbol="location.north.fill" label={t('map.north')} color={colors.game.north} rotation={-heading} onPress={onPress} />;
}
