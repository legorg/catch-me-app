import { Ionicons } from '@expo/vector-icons';
import { Children, Fragment, type ReactNode } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

import Card from './card';
import { inform } from '../confirm';
import { useT } from '../i18n';
import { colors, formStyles as styles } from '../styles';

type Props = {
  title: string;
  /** Explains the section, shown as `footerAs` says. */
  footer?: string;
  /**
   * How the footer shows: `text` below the rows, like a native form's footer (the default), or `info`, an ⓘ button
   * beside the title that shows it in an alert, for long explanations that would crowd the rows.
   */
  footerAs?: 'text' | 'info';
  /** One row per child; `false` and `null` children (conditional rows) are left out. */
  children: ReactNode;
};

/**
 * A titled group of rows in the native form look, without being a native form (so it scrolls in our own views):
 * on Android a Material 3 list section (separate tiles, rounded more at the group's ends), on iOS an inset
 * grouped section (one rounded block with separators).
 */
export default function FormSection({ title, footer, footerAs = 'text', children }: Props) {
  const t = useT();
  const rows = Children.toArray(children);
  const android = Platform.OS === 'android';
  return (
    <View style={styles.section}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={[styles.title, styles.titleText]}>{android ? title : title.toUpperCase()}</Text>
        {!!footer && footerAs === 'info' && <Pressable accessibilityRole="button" accessibilityLabel={t('common.moreInfo', { title })}
          hitSlop={12} onPress={() => inform(title, footer)} style={styles.info}>
          <Ionicons name="information-circle-outline" size={20} color={colors.accent} />
        </Pressable>}
      </View>
      {/* iOS: one blurred block; Android: only the tiles' container, each tile a surface of its own. */}
      <Card style={styles.group}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {!android && index > 0 && <View style={styles.separator} />}
            <View style={[styles.row, android && index === 0 && styles.first, android && index === rows.length - 1 && styles.last]}>{row}</View>
          </Fragment>
        ))}
      </Card>
      {!!footer && footerAs === 'text' && <Text style={styles.footer}>{footer}</Text>}
    </View>
  );
}
