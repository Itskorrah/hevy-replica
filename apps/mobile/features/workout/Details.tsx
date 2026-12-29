import { lengthS, localDateIn, MAX_LENGTH_S, sessionTotals, type Media, type Session } from '@log/core';
import { Banner, Button, ListGroup, ListRow, MediaTiles, Sheet, size, space, TextField, WorkoutFigures } from '@log/design';
import { useState } from 'react';
import { View } from 'react-native';
import { settings } from '../../lib/boot';
import { today } from '../../lib/data';
import { t } from '../../lib/i18n';
import { useResource } from '../../lib/live';
import { MAX_MEDIA } from '../../lib/media';
import { notify } from '../../lib/notice';
import { useFormat } from '../../lib/use';
import { MediaViewer, useMedia } from '../shared/MediaViewer';
import { TimePad } from '../shared/TimePad';
import { useMediaPicker } from '../shared/useMediaPicker';
import { useWhen } from '../shared/useWhen';
import { useDesk } from './desk';

/** What a workout says about itself, on S23 before it is saved and on S26 afterwards: name, length, day, pictures and words. */
export function Details({ session, suggested, bodyWeightKg }: { session: Session; suggested: string; bodyWeightKg: number | null }) {
  const f = useFormat();
  const { live } = useDesk();
  const { countWarmups } = useResource(settings);
  const [title, setTitle] = useState(session.title || suggested);
  const [length, setLength] = useState(false);
  const totals = sessionTotals(session, { countWarmups, bodyWeightKg });
  const end = session.finishing?.at ?? session.startedAt;
  const seconds = lengthS(session, end);
  const when = useWhen({ title: t('save.when'), value: session.startedAt, timeZone: session.timeZone, onChange: (startedAt) => void live.send({ type: 'edit_workout', values: { startedAt } }) });
  return (
    <View style={{ gap: space[4], paddingTop: space[2] }}>
      <View style={{ paddingHorizontal: size.gutter }}>
        <TextField label={t('save.name')} value={title} placeholder={suggested} maxLength={120} onChange={(text) => { setTitle(text); live.send({ type: 'edit_workout', values: { title: text } }); }} />
      </View>
      <WorkoutFigures
        figures={[
          { key: 'time', label: t('workout.time'), value: f.length(seconds), spoken: f.spokenTime(seconds), onPress: () => setLength(true) },
          { key: 'volume', label: t('workout.volume'), value: f.totalKg(totals.volumeKg) },
          { key: 'sets', label: t('workout.sets'), value: String(totals.sets) },
        ]}
      />
      <ListGroup>
        <ListRow title={t('save.when')} icon="calendar" value={t('day.at', { day: f.day(localDateIn(session.startedAt, session.timeZone), today()), time: f.time(session.startedAt, session.timeZone) })} onPress={when.open} />
        <ListRow title={t('save.length')} icon="clock" value={f.length(seconds)} onPress={() => setLength(true)} />
      </ListGroup>
      <Pictures media={session.media} />
      <View style={{ paddingHorizontal: size.gutter }}>
        <TextField label={t('save.note')} value={session.note} multiline maxLength={4000} onChange={(note) => void live.send({ type: 'edit_workout', values: { note } })} />
      </View>
      {when.sheet}
      {length && (
        <Sheet open title={t('save.length')} onClose={() => setLength(false)}>
          <TimePad title={t('save.length')} seconds={seconds} unit="h:m" max={MAX_LENGTH_S} done={t('common.done')} onClose={() => setLength(false)} onDone={(durationS) => { if (durationS > 0) live.send({ type: 'edit_length', durationS }); setLength(false); }} />
        </Sheet>
      )}
    </View>
  );
}

function Pictures({ media }: { media: Media[] }) {
  const { live } = useDesk();
  const items = useMedia(media);
  const [open, setOpen] = useState<string | null>(null);
  const room = MAX_MEDIA - media.length;
  const change = (next: Media[]) => live.send({ type: 'edit_workout', values: { media: next } });
  const picker = useMediaPicker({
    room, hasVideo: media.some((m) => m.kind === 'video'),
    // Asked again, because picking takes its time.
    onPicked: (more) => void change([...(live.get().session?.media ?? []), ...more].slice(0, MAX_MEDIA)),
  });
  return (
    <View style={{ gap: space[2] }}>
      <MediaTiles items={items} busy={picker.busy} addLabel={t('media.add')} full={room === 0 ? t('media.full') : undefined} onAdd={picker.open} onOpen={setOpen} onRemove={(id) => { if (change(media.filter((m) => m.id !== id))) notify(t('media.removed'), () => void change(media)); }} />
      {picker.sheets}
      <MediaViewer media={media} id={open} onClose={() => setOpen(null)} />
    </View>
  );
}

/** The two answers when saving did not work: again, or look at it later. Everything stays on the screen. */
export const SaveFailed = ({ onRetry }: { onRetry: () => void }) => (
  <View style={{ paddingHorizontal: space[2] }}><Banner kind="error" title={t('save.failed')} action={{ label: t('failure.retry'), onPress: onRetry }} /></View>
);
export const SaveButton = ({ onPress }: { onPress: () => void }) => <View style={{ paddingHorizontal: space[2] }}><Button label={t('common.save')} small onPress={onPress} /></View>;
