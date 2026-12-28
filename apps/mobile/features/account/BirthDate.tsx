import { Button, ListGroup, ListRow, Sheet, size, useTheme } from '@log/design';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { localDateOf } from '@log/core';
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { t } from '../../lib/i18n';
import { useFormat } from '../../lib/use';

const noon = (date: string) => new Date(`${date}T12:00:00`);
const OLDEST = noon('1901-01-01');

/** The system's own date picker: in a sheet on iOS, in its dialog on Android. */
export function BirthDate({ value, onChange }: { value: string | null; onChange: (date: string) => void }) {
  const f = useFormat();
  const { scheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('2000-01-01');
  const show = () => {
    const from = value ?? draft;
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value: noon(from), mode: 'date', minimumDate: OLDEST, maximumDate: new Date(), onChange: (e, date) => { if (e.type === 'set' && date) onChange(localDateOf(date)); } });
    } else {
      setDraft(from);
      setOpen(true);
    }
  };
  return (
    <>
      <ListGroup><ListRow title={t('account.born')} value={value ? f.date(value) : t('account.born.choose')} onPress={show} /></ListGroup>
      {open && (
        <Sheet open title={t('account.born')} onClose={() => setOpen(false)} footer={<Button label={t('common.done')} full onPress={() => { onChange(draft); setOpen(false); }} />}>
          <View style={{ alignItems: 'center', paddingHorizontal: size.gutter }}>
            <DateTimePicker value={noon(draft)} mode="date" display="spinner" themeVariant={scheme} minimumDate={OLDEST} maximumDate={new Date()} onChange={(_e, date) => { if (date) setDraft(localDateOf(date)); }} />
          </View>
        </Sheet>
      )}
    </>
  );
}
