import { Animated, Platform, Text, View } from 'react-native';

import { glassBanner } from '@/components/glass-hud';
import NativeHost from '@/components/native-host';
import { useT } from '@/i18n';
import { overMapScheme, overlay, styles } from '@/styles';
import { useDismissedAlerts, useSwipeToDismiss } from '@/use-swipe-to-dismiss';

/** One alert: a glass card on iOS, the HUD's surface on Android, like the HUD above it; swiped sideways, it goes. */
function AlertBanner({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  const t = useT();
  const { style, handlers } = useSwipeToDismiss(onDismiss);
  return (
    // Screen readers dismiss it with the dismiss action instead of the swipe.
    <Animated.View accessible accessibilityHint={t('alert.swipeHint')} accessibilityActions={[{ name: 'dismiss', label: t('alert.dismiss') }]}
      onAccessibilityAction={onDismiss} style={style} {...handlers}>
      {Platform.OS === 'ios'
        ? <NativeHost colorScheme={overMapScheme}>{glassBanner(text)}</NativeHost>
        : <View style={overlay.banner}><Text accessibilityLiveRegion="assertive" style={overlay.bannerText}>{text}</Text></View>}
    </Animated.View>
  );
}

/**
 * Urgent news below the HUD (a hunter in the runner's zone, the runner located, a trap triggered), a banner each,
 * newest first: each stays until swiped away, or until it is too old (see recentAlerts).
 */
export default function AlertBanners({ alerts }: { alerts: string[] }) {
  const { visible, dismiss } = useDismissedAlerts(alerts);
  if (visible.length === 0) return null;
  return (
    <View pointerEvents="box-none" style={styles.gapSmall}>
      {visible.map((text) => <AlertBanner key={text} text={text} onDismiss={() => dismiss(text)} />)}
    </View>
  );
}
