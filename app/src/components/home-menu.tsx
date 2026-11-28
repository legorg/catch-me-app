import { Ionicons } from '@expo/vector-icons';
import { MenuView, type NativeActionEvent } from '@expo/ui/community/menu';
import { router } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';

import { API_URL } from '../api/client';
import { inform } from '../confirm';
import { getLanguage, isLanguage, LANGUAGES, setLanguage, translate, useT, type Language } from '../i18n';
import { colors, homeHeader } from '../styles';

// Each language's name in that language.
const LANGUAGE_NAMES: Record<Language, string> = { de: 'Deutsch', en: 'English' };

const LANGUAGE_PREFIX = 'language:';

/** Runs the picked menu action: a language, the result lookup, or (in development) the server info. */
function onPressAction({ nativeEvent: { event } }: NativeActionEvent) {
  const language = event.startsWith(LANGUAGE_PREFIX) ? event.slice(LANGUAGE_PREFIX.length) : null;
  if (isLanguage(language)) setLanguage(language);
  else if (event === 'result') router.push('/results');
  else if (event === 'dev') inform(translate('home.devInfo'), `${translate('home.devHint')}\n\n${translate('home.apiUrl', { url: API_URL })}`);
}

/**
 * The home screen's header actions: on iOS a "+" for a new game (Android has the floating button), and the
 * overflow menu with the rarely needed things: the language, a finished game's result, and development info.
 */
export default function HomeMenu() {
  const t = useT();
  const current = getLanguage();
  return (
    <View style={homeHeader.actions}>
      {Platform.OS === 'ios' && (
        <Pressable accessibilityRole="button" accessibilityLabel={t('home.create')} hitSlop={8} onPress={() => router.push('/create')} testID="home-create">
          <Ionicons name="add" size={28} color={colors.white} />
        </Pressable>
      )}
      <MenuView
        onPressAction={onPressAction}
        actions={[
          {
            id: 'language', title: t('language.switch'),
            subactions: Object.keys(LANGUAGES).filter(isLanguage).map((language) => ({
              id: LANGUAGE_PREFIX + language, title: LANGUAGE_NAMES[language], state: language === current ? 'on' : 'off',
            })),
          },
          { id: 'result', title: t('result.open') },
          { id: 'dev', title: t('home.devInfo'), attributes: { hidden: !__DEV__ } },
        ]}
      >
        <View accessible accessibilityRole="button" accessibilityLabel={t('home.more')} style={homeHeader.more} testID="home-more">
          <Ionicons name={Platform.OS === 'ios' ? 'ellipsis-horizontal-circle' : 'ellipsis-vertical'} size={24} color={colors.white} />
        </View>
      </MenuView>
    </View>
  );
}
