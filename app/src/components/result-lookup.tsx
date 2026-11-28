import { router } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import Button from '@/components/button';
import FormSection from '@/components/form-section';
import TextField from '@/components/text-field';
import { gameResultRoute, isValidGameId, normalizeGameId } from '@/game-result';
import { useT } from '@/i18n';
import { styles } from '@/styles';

export default function ResultLookup({ disabled = false }: { disabled?: boolean }) {
  const t = useT();
  const [value, setValue] = useState('');
  const id = normalizeGameId(value);
  const valid = isValidGameId(id);
  return (
    <FormSection title={t('result.open')} footer={t('result.lookupHint')}>
      <TextField label={t('result.gameId')} value={value} onChangeText={setValue} editable={!disabled} capitalize={false} />
      {!!id && !valid && <Text style={[styles.hint, styles.error]}>{t('result.invalidId')}</Text>}
      <Button label={t('result.open')} variant="secondary" disabled={disabled || !valid}
        disabledReason={valid ? null : t('result.invalidId')} onPress={() => router.push(gameResultRoute(id))} />
    </FormSection>
  );
}
