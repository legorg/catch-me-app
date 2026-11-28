import { Text, View } from 'react-native';

import type { JokerSettings } from '@/api/types';
import Segmented from '@/components/segmented';
import { useT } from '@/i18n';
import { HUNTER_JOKER_KINDS, JOKER_ALLOWANCES, JOKER_TITLE_KEYS, RUNNER_JOKER_KINDS, type JokerKind } from '@/joker-settings';
import { styles } from '@/styles';

/** Card for choosing how often each joker may be used in the new game, and whether the zone alert is on. */
export default function JokerSettingsCard({ settings, onChange, onZoneAlertChange, disabled }: {
  settings: JokerSettings;
  onChange: (kind: JokerKind, allowance: number) => void;
  onZoneAlertChange: (enabled: boolean) => void;
  disabled: boolean;
}) {
  const t = useT();
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{t('create.jokers')}</Text>
      <Text style={styles.hint}>{t('create.jokersHint')}</Text>
      <Text style={[styles.text, styles.accentText]}>{t('create.hunterJokers')}</Text>
      {HUNTER_JOKER_KINDS.map((kind) => <AllowanceRow key={kind} kind={kind} settings={settings} onChange={onChange} disabled={disabled} />)}
      <Text style={[styles.text, styles.accentText]}>{t('create.runnerJokers')}</Text>
      {RUNNER_JOKER_KINDS.map((kind) => <AllowanceRow key={kind} kind={kind} settings={settings} onChange={onChange} disabled={disabled} />)}
      <View style={styles.gapTiny}>
        <Text style={styles.text}>{t('joker.zoneAlert.title')}</Text>
        <Text style={styles.hint}>{t('create.zoneAlertHint')}</Text>
        {/* A picker value cannot be a boolean, so on and off are the words. */}
        <Segmented
          options={[{ value: 'on', label: t('create.zoneAlertOn') }, { value: 'off', label: t('create.zoneAlertOff') }]}
          selected={settings.zoneAlert.enabled ? 'on' : 'off'}
          onChange={(value) => onZoneAlertChange(value === 'on')}
          accessibilityLabel={t('joker.zoneAlert.title')} disabled={disabled} />
      </View>
    </View>
  );
}

function AllowanceRow({ kind, settings, onChange, disabled }: {
  kind: JokerKind;
  settings: JokerSettings;
  onChange: (kind: JokerKind, allowance: number) => void;
  disabled: boolean;
}) {
  const t = useT();
  const joker = t(JOKER_TITLE_KEYS[kind]);
  return (
    <View style={styles.gapTiny}>
      <Text style={styles.text}>{joker}</Text>
      <Segmented
        options={JOKER_ALLOWANCES.map((allowance) => ({ value: allowance, label: String(allowance) }))}
        selected={settings[kind].allowance}
        onChange={(allowance) => onChange(kind, allowance)}
        accessibilityLabel={joker} disabled={disabled} />
    </View>
  );
}
