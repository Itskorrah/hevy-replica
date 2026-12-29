import {
  Avatar, Banner, Button, Chip, ConfirmDialog, EmptyState, ExerciseRow, Header, Icon, IconButton, iconPaths, ListGroup, ListRow, Linked, OptionCard, sampleFigures, SearchField, Segmented, Sheet, Skeleton, Stepper, T, TabBar, TextField, type, useTheme,
  type Colors, type IconName, type Tab, type TypeRole,
} from '@log/design';
import { useState } from 'react';
import { View } from 'react-native';
import { Section } from './Section';

const nop = () => {};
const tabs: Tab[] = [{ key: 'home', label: 'Home', icon: 'home' }, { key: 'train', label: 'Train', icon: 'train' }, { key: 'you', label: 'You', icon: 'you', badge: 2 }];
const wrap = { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' } as const;

export function Actions() {
  const [tab, setTab] = useState('train');
  const [seg, setSeg] = useState<'routines' | 'trainer'>('routines');
  const [chip, setChip] = useState(true);
  return (
    <>
      <Section title="Buttons">
        <View style={wrap}><Button label="Start workout" /><Button label="New routine" variant="neutral" icon="plus" /><Button label="Skip" variant="text" /><Button label="Discard workout" variant="danger" /></View>
      </Section>
      <Section title="Disabled and working">
        <View style={wrap}><Button label="Save" disabled /><Button label="Save" busy /><Button label="Later" variant="text" disabled /></View>
      </Section>
      <Section title="Small, and icons alone">
        <View style={wrap}><Button label="Follow" small /><Button label="Following" small variant="neutral" /><IconButton icon="search" label="Search" /><IconButton icon="settings" label="Settings" /><IconButton icon="bell" label="Notifications" /></View>
      </Section>
      <Section title="Chips">
        <View style={wrap}><Chip label="2:30" icon="timer" /><Chip label="Chest" selected={chip} onPress={() => setChip(true)} onClear={() => setChip(false)} /><Chip label="Equipment" opens /><Chip label="Locked" disabled /></View>
      </Section>
      <Section title="Segments"><Segmented options={[{ key: 'routines', label: 'Routines' }, { key: 'trainer', label: 'Trainer' }]} value={seg} onChange={setSeg} /></Section>
      <Section title="Headers" flush plain>
        <Header title="Train" big end={<><IconButton icon="search" label="Search" /><IconButton icon="folderPlus" label="New folder" /></>} />
        <Header title="Exercise" onBack={nop} scrolled end={<IconButton icon="more" label="More" />} />
        <Header title="New routine" start={<Button label="Cancel" variant="text" small />} end={<Button label="Save" variant="text" small />} />
      </Section>
      <Section title="Tab bar" flush><TabBar tabs={tabs} active={tab} onSelect={setTab} /></Section>
      <Section title="Tab rail, for wide screens" flush><View style={{ height: 260 }}><TabBar rail tabs={tabs} active={tab} onSelect={setTab} /></View></Section>
      <Section title="Exercise rows" flush>
        <ExerciseRow id="a" name="Barbell bench press" detail="Chest" figure={sampleFigures.benchPress} checked onPress={nop} onFigure={nop} figureLabel="Show Barbell bench press" />
        <ExerciseRow id="b" name="Dumbbell curl" detail="Biceps" figure={sampleFigures.curl} checked={false} onPress={nop} onFigure={nop} figureLabel="Show Dumbbell curl" />
        <ExerciseRow id="c" name="My own exercise" detail="Back" value="12 times" onPress={nop} />
      </Section>
      <Section title="Icons"><View style={wrap}>{(Object.keys(iconPaths) as IconName[]).map((i) => <Icon key={i} name={i} />)}</View></Section>
    </>
  );
}

export function Lists() {
  const [on, setOn] = useState(true);
  const [pick, setPick] = useState('normal');
  const [goal, setGoal] = useState('muscle');
  const [sheet, setSheet] = useState(false);
  const [ask, setAsk] = useState(false);
  return (
    <>
      <ListGroup title="Rows" footer="Used in settings, menus and pickers.">
        <ListRow title="Default rest" value="1:30" onPress={nop} />
        <ListRow title="Keep the screen on" detail="While a workout is open" kind="toggle" on={on} onChange={setOn} />
        <ListRow title="Count warm-up sets" detail="Changes past totals and records" kind="toggle" on={false} onChange={nop} />
        <ListRow title="Sets per muscle" icon="chart" locked onPress={nop} />
        <ListRow title="Chest" kind="check" checked onPress={nop} />
        <ListRow title="Back" kind="check" checked={false} onPress={nop} />
        <ListRow title="Export workouts" icon="download" disabled onPress={nop} />
        <ListRow title="Delete account" icon="trash" danger onPress={nop} />
      </ListGroup>
      <Section title="Option cards">
        <OptionCard title="Build muscle" detail="Most sets between 6 and 12 reps" selected={goal === 'muscle'} suggested onPress={() => setGoal('muscle')} />
        <OptionCard title="Gain strength" detail="Heavier sets, longer rest" selected={goal === 'strength'} onPress={() => setGoal('strength')} />
      </Section>
      <Section title="Sheet and dialog">
        <Button label="Open set type sheet" variant="neutral" onPress={() => setSheet(true)} />
        <Button label="Open discard dialog" variant="neutral" onPress={() => setAsk(true)} />
      </Section>
      <Sheet open={sheet} title="Set 2" onClose={() => setSheet(false)}>
        {[['normal', 'Working set', 'Counts everywhere'], ['warmup', 'Warm-up', 'Left out of records'], ['drop', 'Drop set', 'No rest before it'], ['failure', 'To failure', 'You can log zero reps']].map(([k, t, d]) => (
          <ListRow key={k} title={t!} detail={d} kind="check" single checked={pick === k} onPress={() => { setPick(k!); setSheet(false); }} />
        ))}
        <ListRow title="Delete set" icon="trash" danger onPress={() => setSheet(false)} />
      </Sheet>
      <ConfirmDialog open={ask} title="Discard this workout?" message="7 logged sets will be deleted. This cannot be undone." confirm="Discard workout" cancel="Keep training" destructive onConfirm={() => setAsk(false)} onCancel={() => setAsk(false)} />
    </>
  );
}

export function Forms() {
  const [q, setQ] = useState('');
  const [name, setName] = useState('');
  const [pairs, setPairs] = useState(2);
  return (
    <>
      <Section title="Search"><SearchField value={q} placeholder="Search 420 exercises" onChange={setQ} /><SearchField value="Bench" placeholder="Search" onChange={nop} /></Section>
      <Section title="Text fields">
        <TextField label="Routine name" value={name} onChange={setName} hint="You can change it later" />
        <TextField label="Username" value="morgan_lifts" onChange={nop} ok="Free to use" />
        <TextField label="Email" value="morgan@" onChange={nop} keyboard="email-address" error="Add the part after @, such as example.com" />
        <TextField label="Notes" value="" onChange={nop} multiline />
      </Section>
      <Section title="Stepper"><Stepper value={pairs} min={0} max={4} label="Pairs of 20 kg" onChange={setPairs} /><Stepper value={2.5} min={0} max={10} step={0.5} label="Round to" show={(n) => `${n} kg`} onChange={nop} /></Section>
      <Section title="Notes with a link"><Linked>Elbows in, as in https://example.com/bench. Seat on 4.</Linked></Section>
    </>
  );
}

export function States() {
  return (
    <>
      <Section title="Banners" plain>
        <Banner kind="record" title="Heaviest bench press: 82.5 kg" detail="2.5 kg more than on 14 December" onDismiss={nop} />
        <Banner kind="offline" title="No connection" detail="Your training is saved on this phone" />
        <Banner kind="warning" title="Rest alerts are off" detail="Turn on notifications to hear them while locked" />
        <Banner kind="error" title="Could not load the feed" action={{ label: 'Try again', onPress: nop }} />
        <Banner kind="info" from="bottom" title="Set deleted" action={{ label: 'Undo', onPress: nop }} />
        <Banner kind="info" title="Two versions of Push day" detail="It was changed on two devices" action={{ label: 'Compare', onPress: nop }} />
      </Section>
      <Section title="Empty"><EmptyState icon="train" title="No routines yet" detail="Save a workout as a routine, or build one now." action={{ label: 'New routine', onPress: nop }} second={{ label: 'Browse programs', onPress: nop }} /></Section>
      <Section title="No results"><EmptyState icon="search" title="Nothing called “benhc”" detail="Check the spelling, or add it as your own exercise." action={{ label: 'Create exercise', onPress: nop }} /></Section>
      <Section title="Loading from the network"><View style={{ flexDirection: 'row', gap: 12 }}><Skeleton width={44} height={44} /><View style={{ flex: 1, gap: 8 }}><Skeleton width="60%" /><Skeleton width="35%" height={14} /></View></View><Skeleton height={36} /></Section>
      <Section title="Avatars"><View style={wrap}><Avatar name="Morgan" /><Avatar name="Sam" big /></View></Section>
    </>
  );
}

export function Colours() {
  const { c } = useTheme();
  return (
    <>
      <Section title="Type">{(Object.keys(type) as TypeRole[]).map((k) => <T key={k} kind={k} numberOfLines={1}>{k.startsWith('figure') ? `82.5 × 8  ${k}` : `Bench press, ${k}`}</T>)}</Section>
      <Section title="Colours"><View style={wrap}>{(Object.keys(c) as (keyof Colors)[]).map((k) => <View key={k} style={{ width: 104, gap: 4 }}><View style={{ height: 40, borderRadius: 6, backgroundColor: c[k], borderWidth: 1, borderColor: c.border }} /><T kind="caption" numberOfLines={1}>{k}</T></View>)}</View></Section>
    </>
  );
}
