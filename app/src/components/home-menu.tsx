import { Ionicons } from '@expo/vector-icons';
import { MenuView, type NativeActionEvent } from '@expo/ui/community/menu';
import { router, Stack } from 'expo-router';
import { View } from 'react-native';

import { API_URL } from '../api/client';
import { inform } from '../confirm';
import { getLanguage, isLanguage, LANGUAGES, setLanguage, translate, useT, type Language } from '../i18n';
import { colors, headerItem, homeHeader } from '../styles';

// Each language's name in that language.
const LANGUAGE_NAMES: Record<Language, string> = { de: 'Deutsch', en: 'English' };

const LANGUAGE_PREFIX = 'language:';

const languages = Object.keys(LANGUAGES).filter(isLanguage);

const openResult = () => router.push('/results');

const showDevInfo = () => inform(translate('home.devInfo'), `${translate('home.devHint')}\n\n${translate('home.apiUrl', { url: API_URL })}`);

/** Runs the picked menu action: a language, the result lookup, or (in development) the server info. */
function onPressAction({ nativeEvent: { event } }: NativeActionEvent) {
  const language = event.startsWith(LANGUAGE_PREFIX) ? event.slice(LANGUAGE_PREFIX.length) : null;
  if (isLanguage(language)) setLanguage(language);
  else if (event === 'result') openResult();
  else if (event === 'dev') showDevInfo();
}

/**
 * Android: the home screen's overflow menu in the Material header, with the rarely needed things: the language, a
 * finished game's result, and development info. A new game is the floating button.
 */
export default function HomeMenu() {
  const t = useT();
  const current = getLanguage();

  return (
    <MenuView
      onPressAction={onPressAction}
      actions={[
        {
          id: 'language', title: t('language.switch'),
          subactions: languages.map((language) => ({
            id: LANGUAGE_PREFIX + language, title: LANGUAGE_NAMES[language], state: language === current ? 'on' : 'off',
          })),
        },
        { id: 'result', title: t('result.open') },
        { id: 'dev', title: t('home.devInfo'), attributes: { hidden: !__DEV__ } },
      ]}
    >
      <View accessible accessibilityRole="button" accessibilityLabel={t('home.more')} style={homeHeader.more} testID="home-more">
        <Ionicons name="ellipsis-vertical" size={24} color={colors.white} />
      </View>
    </MenuView>
  );
}

/** iOS: the home screen's header as native items: "+" for a new game, and the same overflow menu as on Android. */
export function HomeToolbar() {
  const t = useT();
  const current = getLanguage();
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button icon="plus" accessibilityLabel={t('home.create')} onPress={() => router.push('/create')} {...headerItem} />
      <Stack.Toolbar.Menu icon="ellipsis" accessibilityLabel={t('home.more')} {...headerItem}>
        <Stack.Toolbar.Menu title={t('language.switch')}>
          {languages.map((language) => (
            <Stack.Toolbar.MenuAction key={language} isOn={language === current} onPress={() => setLanguage(language)}>
              {LANGUAGE_NAMES[language]}
            </Stack.Toolbar.MenuAction>
          ))}
        </Stack.Toolbar.Menu>
        <Stack.Toolbar.MenuAction onPress={openResult}>{t('result.open')}</Stack.Toolbar.MenuAction>
        {__DEV__ && <Stack.Toolbar.MenuAction onPress={showDevInfo}>{t('home.devInfo')}</Stack.Toolbar.MenuAction>}
      </Stack.Toolbar.Menu>
    </Stack.Toolbar>
  );
}
