import { Text } from 'react-native';

import IconButton from './icon-button';
import { useT } from '../i18n';
import { mapStyles as styles } from '../styles';

type Props = {
  locating: boolean;
  error: string;
  onLocate: () => void;
};

/** The "my location" button with its error; placed in the map's control column. */
export default function MapLocateButton({ locating, error, onLocate }: Props) {
  const t = useT();
  return (
    <>
      {!!error && <Text style={styles.locateError}>{error}</Text>}
      <IconButton icon="locate" symbol="location" label={t('map.myLocation')} disabled={locating} busy={locating} onPress={onLocate} />
    </>
  );
}
