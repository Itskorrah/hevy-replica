import { BarChart, BodyDiagram, CalendarGrid, ExerciseFigure, LineChart, PairedBars, PlateBar, RadarChart, sampleFigures, SplitBars, T, type CalendarDay, type SampleFigure } from '@log/design';
import { View } from 'react-native';
import { Section } from './Section';

const kg = (n: number) => `${n} kg`;
const months = ['8 Sep', '15 Sep', '22 Sep', '29 Sep', '6 Oct', '13 Oct', '20 Oct', '27 Oct', '3 Nov', '10 Nov', '17 Nov', '24 Nov'];
const trained = new Set([1, 3, 5, 8, 10, 12, 15, 17, 22, 24, 26]);
const december: (CalendarDay | null)[][] = Array.from({ length: 5 }, (_, w) => Array.from({ length: 7 }, (_, d) => {
  const day = w * 7 + d;
  return day < 1 || day > 31 ? null : { day, trained: trained.has(day), today: day === 28, future: day > 28, planned: day === 29 || day === 31, spoken: `${day} December` };
}));

export function Charts() {
  return (
    <>
      <Section title="One line, with a gap"><LineChart title="Best estimated max" labels={months} format={kg} series={[{ id: 'a', label: 'Bench press', points: [92.5, 95, 95, 97.5, null, 97.5, 100, 100, 102.5, 101, 105, 107.5] }]} /></Section>
      <Section title="Four muscles, and a target range"><LineChart title="Sets per week" labels={months} band={{ from: 10, to: 16, label: 'Suggested' }} series={[
        { id: '1', label: 'Chest', tone: 1, points: [8, 9, 11, 12, 12, 13, 14, 12, 15, 15, 16, 16] }, { id: '2', label: 'Back', tone: 2, points: [12, 12, 13, 13, 15, 16, 16, 17, 18, 18, 19, 20] },
        { id: '3', label: 'Legs', tone: 3, points: [6, 6, 5, 8, 8, 9, 9, 10, 9, 10, 11, 12] }, { id: '4', label: 'Arms', tone: 4, points: [4, 4, 5, 6, 6, 5, 6, 7, 6, 7, 6, 8] }]} /></Section>
      <Section title="Now against before"><LineChart title="Volume this month" labels={['Week 1', 'Week 2', 'Week 3', 'Week 4']} series={[{ id: 'n', label: 'December', tone: 'now', points: [12400, 13800, 13100, 15200] }, { id: 'b', label: 'November', tone: 'before', points: [11200, 11800, 12900, 12400] }]} /></Section>
      <Section title="Bars"><BarChart title="Hours per week" format={(n) => `${n} h`} target={{ value: 4, label: 'Goal' }} bars={['12', '19', '26', '2', '9', '16', '23', '30', '7', '14', '21', '28'].map((label, i) => ({ label, long: `Week of ${label}`, value: [3, 3.5, 2, 4, 4.2, 0, 3.8, 4.5, 4, 3.1, 4.6, 2.2][i]! }))} /></Section>
      <Section title="Split"><SplitBars title="Muscle split" format={(n) => `${n} sets`} rows={[{ label: 'Chest', value: 14, before: 12 }, { label: 'Back', value: 11, before: 13 }, { label: 'Shoulders', value: 7.5, before: 7 }, { label: 'Arms', value: 6, before: 4 }]} /></Section>
      <Section title="Radar"><RadarChart title="Balance" nowLabel="Last 30 days" beforeLabel="30 days before" axes={[{ label: 'Back', now: 42, before: 30 }, { label: 'Chest', now: 36, before: 38 }, { label: 'Core', now: 12, before: 18 }, { label: 'Shoulders', now: 24, before: 22 }, { label: 'Arms', now: 30, before: 20 }, { label: 'Legs', now: 18, before: 32 }]} /></Section>
      <Section title="Two people"><PairedBars title="Best lifts in common" you="You" other="Sam" format={kg} rows={[{ label: 'Bench press', you: 107.5, other: 95 }, { label: 'Squat', you: 130, other: 155 }, { label: 'Deadlift', you: 160, other: 160 }]} /></Section>
      <Section title="No data, locked, loading">
        <LineChart title="Squat" labels={['1 Dec']} series={[{ id: 'x', label: 'Squat', points: [100] }]} height={120} />
        <LineChart title="One year" labels={months} series={[]} state="locked" height={120} /><LineChart title="Friends" labels={months} series={[]} state="loading" height={90} />
      </Section>
      <Section title="Calendar"><CalendarGrid title="December 2026" weekdays={['S', 'M', 'T', 'W', 'T', 'F', 'S']} weeks={december} onDay={() => {}} /></Section>
      <Section title="Small months"><View style={{ flexDirection: 'row', gap: 20 }}>{['October', 'November', 'December'].map((m) => <CalendarGrid key={m} tiny title={m} weekdays={[]} weeks={december} />)}</View></Section>
    </>
  );
}

export function Drawings() {
  const loads = { chest: 4, triceps: 2, shoulders: 2, quadriceps: 3, glutes: 3, hamstrings: 1, lats: 3, biceps: 1 } as const;
  return (
    <>
      <Section title="Body diagram">
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}><BodyDiagram side="front" loads={loads} height={330} label="Front: chest most, quadriceps high" /><BodyDiagram side="back" loads={loads} height={330} label="Back: lats and glutes high" /></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}><BodyDiagram figure="female" side="front" loads={{}} height={180} label="Nothing worked" /><BodyDiagram figure="female" side="back" loads={loads} height={180} label="Back" /><BodyDiagram side="front" loads={loads} height={64} label="Small" /></View>
      </Section>
      <Section title="Exercise figures: start and end">
        {(Object.keys(sampleFigures) as SampleFigure[]).map((k) => (
          <View key={k} style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><ExerciseFigure spec={sampleFigures[k]} pose="start" size={136} /><ExerciseFigure spec={sampleFigures[k]} pose="end" size={136} /><T kind="caption" style={{ flex: 1 }}>{k.replace(/[A-Z]/g, (l) => ` ${l.toLowerCase()}`)}</T></View>
        ))}
      </Section>
      <Section title="Plates for 142.5 kg, one side"><PlateBar label="Each side: 25, 20, 15, 1.25" plates={[{ weight: '25', size: 1, color: 'red' }, { weight: '20', size: 1, color: 'blue' }, { weight: '15', size: 0.88, color: 'yellow' }, { weight: '1.25', size: 0.36, color: 'black' }]} /></Section>
      <Section title="All plates"><PlateBar label="All plates" plates={[{ weight: '10', size: 0.72, color: 'green' }, { weight: '5', size: 0.52, color: 'white' }, { weight: '2.5', size: 0.44, color: 'red' }, { weight: '2', size: 0.4, color: 'steel' }]} /></Section>
    </>
  );
}
