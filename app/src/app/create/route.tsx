import { ActivityIndicator } from 'react-native';

import Button from '@/components/button';
import CreateMessage from '@/components/create-message';
import MapScrollView from '@/components/map-scroll-view';
import RouteChoiceCard, { routeChoiceMap, routeChoiceMapKey } from '@/components/route-choice-card';
import { useCreateGameContext } from '@/create-game-context';
import { useT } from '@/i18n';
import { colors } from '@/styles';

/** Step 3: where the runners start and stop, tapped on the map above; then the game is created. */
export default function CreateRouteScreen() {
  const t = useT();
  const game = useCreateGameContext();
  const { busy, playground } = game;
  const map = routeChoiceMap({
    mode: game.routeMode, playground, points: game.routePoints, onTap: game.tapRoutePoint, disabled: busy,
    titles: { start: t('lobby.start'), stop: t('lobby.target') },
  });
  return (
    <MapScrollView key={routeChoiceMapKey(playground)} map={map}>
      <RouteChoiceCard mode={game.routeMode} onModeChange={game.setRouteMode} playground={playground}
        points={game.routePoints} tapMissed={game.routeTapMissed} disabled={busy} />
      <CreateMessage />
      {busy && <ActivityIndicator color={colors.accent} />}
      <Button label={t('create.create')} onPress={game.create} disabled={busy || game.cannotCreate} disabledReason={game.createBlocker} />
    </MapScrollView>
  );
}
