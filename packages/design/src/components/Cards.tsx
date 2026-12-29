import { StyleSheet, View } from 'react-native';
import type { StripSet } from '../logic/strip';
import { dark, light, radius, space, useTheme, type Colors } from '../theme';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { Icon } from '../ui/Icon';
import { Strip } from './Strip';

interface ShareProps {
  /** "Heaviest bench press", "Week 12 in a row". */
  title: string;
  hero: string;
  unit?: string;
  detail: string;
  strip?: StripSet[][];
  tone: 'light' | 'dark' | 'clear';
  /** Product name. A placeholder until Stage 9. */
  mark: string;
  width?: number;
}

/** A 4:5 picture for sharing. Fixed sizes: it is an image, so it ignores the text setting. Clear has no background, for stories. */
export function ShareCard({ title, hero, unit, detail, strip, tone, mark, width = 280 }: ShareProps) {
  const p = tone === 'light' ? light : dark;
  const text = (kind: 'title' | 'body' | 'figureHero' | 'label', value: string, color: string, extra?: object) => (
    <T kind={kind} allowFontScaling={false} numberOfLines={kind === 'figureHero' ? 1 : 2} adjustsFontSizeToFit={kind === 'figureHero'} style={[{ color }, extra]}>{value}</T>
  );
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${title}. ${hero} ${unit ?? ''}. ${detail}`} style={[styles.share, { width, height: width * 1.25, backgroundColor: tone === 'clear' ? 'transparent' : p.surface }]}>
      {text('title', title, p.text)}
      <View style={styles.shareMid}>
        <View style={styles.hero}>
          {text('figureHero', hero, p.text, styles.heroText)}
          {unit && text('title', unit, p.text)}
        </View>
        {text('body', detail, p.textMuted)}
      </View>
      <View style={styles.shareEnd}>
        {strip && <ShareStrip strip={strip} dark={tone !== 'light'} />}
        {text('label', mark, p.text)}
      </View>
    </View>
  );
}

function ShareStrip({ strip, dark: onDark }: { strip: StripSet[][]; dark: boolean }) {
  const { scheme } = useTheme();
  // The strip follows the card, not the phone's theme.
  return <Strip groups={strip} height={44} live={false} tone={onDark === (scheme === 'dark') ? 'ink' : 'onAccent'} />;
}

interface PlanProps { name: string; price: string; perMonth?: string; badge?: string; note?: string; selected: boolean; onPress: () => void }

/** One way to pay. The full price that will be charged is always the largest figure. */
export function PlanCard({ name, price, perMonth, badge, note, selected, onPress }: PlanProps) {
  const { c, s } = useTheme();
  return (
    <Press
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[name, price, perMonth && s('plan.perMonth', { price: perMonth }), badge, note].filter(Boolean).join('. ')}
      style={[styles.plan, { backgroundColor: c.surface, borderColor: selected ? c.accent : c.border, borderWidth: selected ? 2.5 : 1.5, padding: selected ? 15 : 16 }]}
    >
      <View style={styles.planText}>
        <View style={styles.planName}>
          <T kind="strong">{name}</T>
          {badge && <View style={[styles.badge, { backgroundColor: c.accent }]}><T kind="caption" color="onAccent">{badge}</T></View>}
        </View>
        {(perMonth || note) && <T kind="small" color="textMuted">{perMonth ? s('plan.perMonth', { price: perMonth }) : note}</T>}
      </View>
      <T kind="title">{price}</T>
    </Press>
  );
}

export interface Plate { weight: string; /** Share of the largest plate's height, 0 to 1. */ size: number; color: 'red' | 'blue' | 'yellow' | 'green' | 'white' | 'black' | 'steel' }

/** One end of the bar, heaviest plate inside. Colours follow the competition standard, and every plate shows its number. */
export function PlateBar({ plates, label }: { plates: Plate[]; label: string }) {
  const { c } = useTheme();
  const fill = (x: Plate['color']) => c[`plate${x[0]!.toUpperCase()}${x.slice(1)}` as keyof Colors];
  const lightPlate = (x: Plate['color']) => x === 'yellow' || x === 'white' || x === 'steel';
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={styles.bar}>
      <View style={[styles.sleeve, { backgroundColor: c.plateSteel }]} />
      <View style={[styles.collar, { backgroundColor: c.plateSteel }]} />
      {plates.map((p, i) => (
        <View key={i} style={[styles.plate, { height: 150 * Math.max(0.36, p.size), backgroundColor: fill(p.color), borderColor: c.borderInput, borderWidth: p.color === 'white' ? 1 : 0 }]}>
          <T kind="label" allowFontScaling={false} style={{ color: lightPlate(p.color) ? c.onPlateLight : c.onPlateDark }}>{p.weight}</T>
        </View>
      ))}
      <View style={[styles.tail, { backgroundColor: c.plateSteel }]} />
      {plates.length === 0 && <Icon name="plates" color="textMuted" />}
    </View>
  );
}

const styles = StyleSheet.create({
  share: { padding: space[5], justifyContent: 'space-between', borderRadius: radius.lg },
  shareMid: { gap: space[1] },
  hero: { flexDirection: 'row', alignItems: 'baseline', gap: space[2] },
  heroText: { flexShrink: 1 },
  shareEnd: { gap: space[3] },
  plan: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderRadius: radius.md, minHeight: 72 },
  planText: { flex: 1 },
  planName: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  badge: { borderRadius: radius.sm, paddingHorizontal: space[2], paddingVertical: 2 },
  bar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 160, gap: 3 },
  sleeve: { width: 44, height: 12, borderTopStartRadius: 3, borderBottomStartRadius: 3 },
  collar: { width: 10, height: 34, borderRadius: 3 },
  plate: { width: 38, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  tail: { width: 34, height: 18, borderTopEndRadius: 4, borderBottomEndRadius: 4 },
});
