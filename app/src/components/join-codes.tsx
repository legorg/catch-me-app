import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, Text, View } from 'react-native';

import type { JoinCodes as Codes } from '@/api/client';
import FormSection from '@/components/form-section';
import { useT } from '@/i18n';
import { TEAM_LABELS } from '@/lobby';
import { colors, formStyles, styles } from '@/styles';
import { useShareJoinCode } from '@/use-share-join-code';

const TEAMS = ['runner', 'hunter', 'spectator'] as const;

/** The platform's own share symbol: iOS's box with an arrow, Android's three connected dots. */
const SHARE_ICON = Platform.OS === 'ios' ? 'share-outline' : 'share-social-outline';

/** All three invitations, one form row each; sharing one never includes the other invitation codes. */
export default function JoinCodes({ codes }: { codes: Codes }) {
  const t = useT();
  const { busy, error, share } = useShareJoinCode(codes);
  return (
    <FormSection title={t('joinCodes.heading')}>
      {TEAMS.map((team) => (
        <View key={team} style={formStyles.inlineRow}>
          <View style={styles.flex}>
            <Text style={styles.hint}>{t(TEAM_LABELS[team])}</Text>
            <Text selectable accessibilityLabel={`${t(TEAM_LABELS[team])}: ${codes[team]}`} style={styles.code}>{codes[team]}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t('joinCodes.share', { team: t(TEAM_LABELS[team]) })}
            disabled={busy} onPress={() => void share(team)} hitSlop={8} style={[formStyles.trailingButton, busy && styles.dimmed]}>
            <Ionicons name={SHARE_ICON} size={24} color={colors.accent} />
          </Pressable>
        </View>
      ))}
      {!!error && <Text accessibilityLiveRegion="polite" style={[styles.text, styles.error]}>{error}</Text>}
    </FormSection>
  );
}
