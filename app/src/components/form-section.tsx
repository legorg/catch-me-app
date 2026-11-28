import { Children, Fragment, type ReactNode } from 'react';
import { Platform, Text, View } from 'react-native';

import { formStyles as styles } from '../styles';

type Props = {
  title: string;
  /** Explains the section, below its rows, like a native form's footer. */
  footer?: string;
  /** One row per child; `false` and `null` children (conditional rows) are left out. */
  children: ReactNode;
};

/**
 * A titled group of rows in the native form look, without being a native form (so it scrolls in our own views):
 * on Android a Material 3 list section (separate tiles, rounded more at the group's ends), on iOS an inset
 * grouped section (one rounded block with separators).
 */
export default function FormSection({ title, footer, children }: Props) {
  const rows = Children.toArray(children);
  const android = Platform.OS === 'android';
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.title}>{android ? title : title.toUpperCase()}</Text>
      <View style={styles.group}>
        {rows.map((row, index) => (
          <Fragment key={index}>
            {!android && index > 0 && <View style={styles.separator} />}
            <View style={[styles.row, android && index === 0 && styles.first, android && index === rows.length - 1 && styles.last]}>{row}</View>
          </Fragment>
        ))}
      </View>
      {!!footer && <Text style={styles.footer}>{footer}</Text>}
    </View>
  );
}
