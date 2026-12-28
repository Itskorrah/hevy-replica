import { useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { radius, size, space, useTheme, type IconName } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import type { Muscle } from '../art/body';
import type { FigureSpec } from '../art/figure';
import { BodyDiagram, type Load } from './BodyDiagram';
import { IconButton } from './Button';
import { ExerciseFigure } from './ExerciseFigure';
import { Skeleton } from './Feedback';

interface AvatarProps { name: string; uri?: string; big?: boolean }

/** A photo, or the first letter when there is none or it fails to load. */
export function Avatar({ name, uri, big }: AvatarProps) {
  const { c } = useTheme();
  const [failed, setFailed] = useState(false);
  const d = big ? 88 : 44;
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: d, height: d, borderRadius: d * 0.3, overflow: 'hidden', backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
      {uri && !failed
        ? <Image source={{ uri }} style={StyleSheet.absoluteFill} onError={() => setFailed(true)} />
        : <T kind={big ? 'heading' : 'strong'} maxFontSizeMultiplier={1}>{[...name.trim()][0]?.toUpperCase() ?? '?'}</T>}
    </View>
  );
}

export interface Stat { label: string; value: string; /** Change against the period before. */ change?: { direction: 'up' | 'down' | 'same'; text: string } }

/** A few figures in a row. Value first, label below, change with an arrow and words. */
export function StatRow({ stats, big }: { stats: Stat[]; big?: boolean }) {
  const { s, large } = useTheme();
  return (
    <View style={[styles.stats, large && styles.statsTall]}>
      {stats.map((x) => (
        <View key={x.label} accessible accessibilityLabel={[x.label, x.value, x.change && s(`stat.${x.change.direction}`, { value: x.change.text })].filter(Boolean).join(', ')} style={large ? styles.statWide : styles.stat}>
          <T kind="small" color="textMuted">{x.label}</T>
          <T kind={big ? 'heading' : 'title'} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{x.value}</T>
          {x.change && (
            <View style={styles.change}>
              <Icon name={x.change.direction === 'up' ? 'trendUp' : x.change.direction === 'down' ? 'trendDown' : 'trendFlat'} size={14} color={x.change.direction === 'up' ? 'success' : 'textMuted'} />
              <T kind="small" color={x.change.direction === 'up' ? 'success' : 'textMuted'}>{x.change.text}</T>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

export type Media = { id: string; kind: 'photo' | 'video'; uri?: string; state?: 'ready' | 'loading' | 'failed'; alt: string };

export function MediaCarousel({ items, onOpen, height = 240 }: { items: Media[]; onOpen?: (id: string) => void; height?: number }) {
  const { c, s } = useTheme();
  const [w, setW] = useState(0);
  const [at, setAt] = useState(0);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setAt(Math.round(e.nativeEvent.contentOffset.x / Math.max(1, w)))}>
        {items.map((m, i) => (
          <Press key={m.id} onPress={onOpen && (() => onOpen(m.id))} accessibilityRole="imagebutton" accessibilityLabel={`${m.alt}. ${s('media.position', { n: i + 1, total: items.length })}`} style={{ width: w, height, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
            {m.state === 'loading' ? <Skeleton height={height} />
              : m.state === 'failed' ? <><Icon name="imageBroken" size={28} color="textMuted" /><T kind="small" color="textMuted">{s('media.failed')}</T></>
              : m.uri ? <Image source={{ uri: m.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              : <Icon name={m.kind === 'video' ? 'video' : 'image'} size={34} color="textMuted" />}
            {m.kind === 'video' && m.state !== 'failed' && <View style={[styles.play, { backgroundColor: c.accent }]}><Icon name="play" color="onAccent" filled /></View>}
          </Press>
        ))}
      </ScrollView>
      {items.length > 1 && (
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {items.map((m, i) => <View key={m.id} style={{ width: i === at ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === at ? c.ink : c.borderInput }} />)}
        </View>
      )}
    </View>
  );
}

interface PostProps {
  author: string;
  avatar?: string;
  when: string;
  title: string;
  text?: string;
  stats: Stat[];
  /** Muscles worked, drawn front and back when there is no photo. */
  muscles?: Partial<Record<Muscle, Load>>;
  musclesLabel?: string;
  exercises: { name: string; /** "4 sets". */ sets: string; figure?: FigureSpec; record?: boolean }[];
  more?: number;
  media?: Media[];
  liked?: boolean;
  /** Left out, with their buttons, until social is on. */
  likes?: number;
  comments?: number;
  isPrivate?: boolean;
  /** Own history shows no author and no buttons. */
  plain?: boolean;
  onOpen?: () => void;
  onAuthor?: () => void;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onMenu?: () => void;
}

/** A finished workout, in the feed, on a profile or in your own history. The muscles are its picture when there is no photo. */
export function WorkoutPost(p: PostProps) {
  const { c, s, large } = useTheme();
  return (
    <View style={[styles.post, { backgroundColor: c.surface }]}>
      {!p.plain && (
        <View style={styles.author}>
          <Press onPress={p.onAuthor} disabled={!p.onAuthor} accessibilityLabel={`${p.author}, ${p.when}`} style={styles.authorPress}>
            <Avatar name={p.author} uri={p.avatar} />
            <View style={styles.grow}><T kind="strong" numberOfLines={1}>{p.author}</T><T kind="small" color="textMuted">{p.when}</T></View>
          </Press>
          {p.onMenu && <IconButton icon="more" label={s('exercise.menu', { name: p.title })} onPress={p.onMenu} />}
        </View>
      )}
      <Press onPress={p.onOpen} disabled={!p.onOpen} style={styles.body}>
        <View style={styles.titleRow}>
          <T kind="title" style={styles.grow}>{p.title}</T>
          {p.isPrivate && <View style={styles.inline}><Icon name="lock" size={15} color="textMuted" /><T kind="small" color="textMuted">{s('post.private')}</T></View>}
        </View>
        {p.plain && <T kind="small" color="textMuted">{p.when}</T>}
        {p.text && <T>{p.text}</T>}
        <StatRow stats={p.stats} />
        {p.muscles && !p.media?.length && (
          <View accessible accessibilityRole="image" accessibilityLabel={p.musclesLabel} style={[styles.muscles, { backgroundColor: c.field }]}>
            <BodyDiagram side="front" height={132} loads={p.muscles} label="" />
            <BodyDiagram side="back" height={132} loads={p.muscles} label="" />
          </View>
        )}
      </Press>
      {p.media && p.media.length > 0 && <MediaCarousel items={p.media} />}
      <View style={styles.lines}>
        {p.exercises.map((e, i) => (
          <View key={i} style={styles.exercise} accessible accessibilityLabel={`${e.sets} ${e.name}${e.record ? `, ${s('set.record')}` : ''}`}>
            {e.figure && <ExerciseFigure spec={e.figure} pose="end" size={36} />}
            <T style={styles.grow} numberOfLines={large ? 3 : 1}><T color="textMuted">{e.sets}</T>{`  ${e.name}`}</T>
            {e.record && <View style={[styles.medal, { backgroundColor: c.record }]}><Icon name="record" size={13} color="onRecord" filled /></View>}
          </View>
        ))}
        {!!p.more && <T kind="small" color="textMuted">{p.more === 1 ? s('post.moreOne') : s('post.more', { n: p.more })}</T>}
      </View>
      {!p.plain && (p.onShare || p.likes !== undefined) && (
        <View style={[styles.actions, { borderTopColor: c.border }]}>
          {p.likes !== undefined && <Action icon="heart" label={s(p.liked ? 'post.liked' : 'post.like')} count={p.likes} on={p.liked} onPress={p.onLike} />}
          {p.comments !== undefined && <Action icon="comment" label={s('post.comment')} count={p.comments} onPress={p.onComment} />}
          {p.onShare && <Action icon="share" label={s('post.share')} onPress={p.onShare} />}
        </View>
      )}
    </View>
  );
}

function Action({ icon, label, count, on, onPress }: { icon: IconName; label: string; count?: number; on?: boolean; onPress?: () => void }) {
  return (
    <Press onPress={onPress} accessibilityLabel={count === undefined ? label : `${label}, ${count}`} accessibilityState={{ selected: !!on }} style={styles.action}>
      <Icon name={icon} filled={on} color={on ? 'danger' : 'text'} />
      {count !== undefined && <T kind="label">{count}</T>}
    </Press>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stats: { flexDirection: 'row', gap: space[4] },
  statsTall: { flexDirection: 'column', gap: space[3] },
  stat: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  statWide: { alignSelf: 'stretch' },
  change: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  play: { width: 56, height: 56, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 5, paddingTop: space[2] },
  post: { paddingTop: space[3], gap: space[3] },
  author: { flexDirection: 'row', alignItems: 'center', paddingStart: size.gutter, paddingEnd: space[1] },
  authorPress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space[3] },
  body: { paddingHorizontal: size.gutter, gap: space[2] },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  muscles: { flexDirection: 'row', justifyContent: 'center', gap: space[5], borderRadius: radius.md, paddingVertical: space[3] },
  lines: { paddingHorizontal: size.gutter, gap: 6, paddingBottom: space[2] },
  exercise: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  medal: { borderRadius: radius.sm, padding: 3 },
  actions: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: space[1] },
  action: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: space[3], minHeight: 48 },
});
