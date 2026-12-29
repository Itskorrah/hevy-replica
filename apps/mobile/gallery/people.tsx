import { MediaCarousel, MediaTiles, PlanCard, sampleFigures, ShareCard, StatRow, WorkoutPost } from '@log/design';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { finished } from './sample';
import { Section } from './Section';

const nop = () => {};
const stats = [{ label: 'Time', value: '58 min' }, { label: 'Volume', value: '7,420 kg' }, { label: 'Sets', value: '18' }];
const exercises = [{ name: 'Barbell bench press', sets: '4 sets', figure: sampleFigures.benchPress, record: true }, { name: 'Dumbbell shoulder press', sets: '3 sets', figure: sampleFigures.overheadPress }, { name: 'Cable fly', sets: '3 sets' }];

export function Social() {
  const [liked, setLiked] = useState(false);
  return (
    <>
      <Section title="In the feed" flush><WorkoutPost author="Morgan Reyes" when="Yesterday at 18:20" title="Push day" text="Pauses felt better today." stats={stats} muscles={{ chest: 4, triceps: 2, shoulders: 2 }} musclesLabel="Chest, triceps and shoulders" exercises={exercises} more={2} liked={liked} likes={liked ? 13 : 12} comments={3} onLike={() => setLiked(!liked)} onOpen={nop} onAuthor={nop} onComment={nop} onShare={nop} onMenu={nop} /></Section>
      <Section title="With photos" flush><WorkoutPost author="Sam" when="Monday" title="Legs" stats={stats} muscles={{ chest: 4, triceps: 2, shoulders: 2 }} musclesLabel="Chest, triceps and shoulders" exercises={exercises.slice(1)} likes={0} comments={0} media={[{ id: '1', kind: 'photo', alt: 'Photo' }, { id: '2', kind: 'video', alt: 'Video' }, { id: '3', kind: 'photo', state: 'failed', alt: 'Photo' }]} /></Section>
      <Section title="In your own history" flush><WorkoutPost plain isPrivate author="" when="Saturday 26 December" title="Pull day" stats={stats} muscles={{ chest: 4, triceps: 2, shoulders: 2 }} musclesLabel="Chest, triceps and shoulders" exercises={exercises.slice(0, 2)} likes={0} comments={0} onOpen={nop} /></Section>
      <Section title="Figures with change"><StatRow big stats={[{ label: 'Workouts', value: '14', change: { direction: 'up', text: '3' } }, { label: 'Hours', value: '12.5', change: { direction: 'down', text: '1.5' } }, { label: 'Records', value: '6', change: { direction: 'same', text: 'same' } }]} /></Section>
      <Section title="Media" flush><MediaCarousel items={[{ id: '1', kind: 'photo', state: 'loading', alt: 'Photo' }]} height={120} /></Section>
      <Section title="Media while saving" flush>
        <MediaTiles items={[]} addLabel="Photo or video" onAdd={() => {}} onOpen={() => {}} onRemove={() => {}} />
        <MediaTiles items={[{ id: '1', kind: 'photo', alt: 'Photo 1' }, { id: '2', kind: 'video', alt: 'Video' }, { id: '3', kind: 'photo', state: 'failed', alt: 'Photo 2' }]} addLabel="Photo or video" full="Three is the most for one workout." onAdd={() => {}} onOpen={() => {}} onRemove={() => {}} />
      </Section>
    </>
  );
}
export function Money() {
  const [plan, setPlan] = useState('year');
  return (
    <>
      <Section title="Share cards" flush plain>
        <ScrollView horizontal contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
          {(['light', 'dark', 'clear'] as const).map((tone) => <ShareCard key={tone} tone={tone} title="Heaviest bench press" hero="82.5" unit="kg" detail="8 reps, 2.5 kg up" strip={finished} mark="Training log" />)}
        </ScrollView>
      </Section>
      <Section title="Plans (sample prices, not decided)" plain>
        <PlanCard name="Yearly" price="€0.00" perMonth="€0.00" badge="Best value" selected={plan === 'year'} onPress={() => setPlan('year')} />
        <PlanCard name="Monthly" price="€0.00" note="Cancel any time" selected={plan === 'month'} onPress={() => setPlan('month')} />
        <PlanCard name="Lifetime" price="€0.00" note="Pay once" selected={plan === 'life'} onPress={() => setPlan('life')} />
      </Section>
    </>
  );
}
