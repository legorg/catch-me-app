import { MAX_NAME_LENGTH } from '@/api/client';
import TextField from '@/components/text-field';
import { useT } from '@/i18n';

/** Text input for the player's name. */
export default function NameInput({ value, onChange, editable, testID }: {
  value: string;
  onChange: (name: string) => void;
  editable: boolean;
  testID?: string;
}) {
  const t = useT();
  return <TextField label={t('common.yourName')} value={value} onChangeText={onChange} editable={editable} maxLength={MAX_NAME_LENGTH} testID={testID} />;
}
