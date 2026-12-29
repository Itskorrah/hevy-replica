import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { radius, size, space, type as roles, useTheme, type IconName } from '../theme';
import { Icon } from '../ui/Icon';
import { Press } from '../ui/Press';
import { T } from '../ui/T';
import { IconButton } from './Button';

/** Solid with a tick when on, outlined when off. Drawn here because the system switch keeps a white knob, which vanishes on a light track. */
function ToggleMark({ on }: { on: boolean }) {
  const { c } = useTheme();
  return (
    <View style={[styles.switch, on ? { backgroundColor: c.accent, borderColor: c.accent, justifyContent: 'flex-end' } : { borderColor: c.borderInput }]}>
      <View style={[styles.knob, { backgroundColor: on ? c.onAccent : c.borderInput }]}>{on && <Icon name="check" size={13} color="accent" filled fixed />}</View>
    </View>
  );
}

interface ListRowBase {
  title: string;
  detail?: string;
  icon?: IconName;
  /** A drawing, avatar or thumbnail. Wins over icon. */
  lead?: ReactNode;
  disabled?: boolean;
  /** Needs Pro. Stays tappable, because the tap explains what Pro adds. */
  locked?: boolean;
  danger?: boolean;
}
type ListRowProps = ListRowBase & (
  | { kind?: 'open'; value?: string; onPress?: () => void; /** Acts at once instead of opening something, so it gets no arrow. */ acts?: boolean }
  | { kind: 'toggle'; on: boolean; onChange: (on: boolean) => void }
  | { kind: 'check'; checked: boolean; onPress: () => void; single?: boolean }
);

/** Settings, menus and pickers. The whole row is the target, never only the switch. */
export function ListRow(p: ListRowProps) {
  const { c, s, large } = useTheme();
  const toggle = p.kind === 'toggle';
  const check = p.kind === 'check';
  const press = toggle ? () => p.onChange(!p.on) : p.onPress;
  const value = !toggle && !check ? p.value : undefined;
  return (
    <Press
      onPress={press}
      disabled={p.disabled || !press}
      accessibilityRole={toggle ? 'switch' : check ? (p.single ? 'radio' : 'checkbox') : 'button'}
      accessibilityState={{ disabled: !!p.disabled, ...(toggle && { checked: p.on }), ...(check && { checked: p.checked }) }}
      accessibilityLabel={[p.title, p.detail, p.locked && s('list.locked')].filter(Boolean).join('. ')}
      accessibilityValue={value ? { text: value } : undefined}
      pressedStyle={{ backgroundColor: c.field }}
      style={[styles.row, p.disabled && { opacity: 0.5 }]}
    >
      {check && !p.single && <Box on={p.checked} />}
      {p.lead ?? (p.icon && <Icon name={p.icon} color={p.danger ? 'danger' : 'text'} />)}
      <View style={[styles.text, large && styles.textTall]}>
        <T color={p.danger ? 'danger' : 'text'}>{p.title}</T>
        {p.detail && <T kind="small" color="textMuted">{p.detail}</T>}
        {large && value && <T kind="label" color="textMuted">{value}</T>}
      </View>
      {!large && value && <T color="textMuted" numberOfLines={1} style={styles.value}>{value}</T>}
      {p.locked && <View style={[styles.lock, { backgroundColor: c.accentSoft }]}><Icon name="lock" size={13} /><T kind="caption">{s('list.locked')}</T></View>}
      {toggle && (
        <ToggleMark on={!!p.on} />
      )}
      {check && p.single && p.checked && <Icon name="check" filled />}
      {!toggle && !check && p.onPress && !p.danger && !p.acts && <Icon name="forward" size={16} color="textMuted" />}
    </Press>
  );
}

function Box({ on, round }: { on: boolean; round?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={[styles.box, round && styles.round, on ? { backgroundColor: c.accent } : { borderWidth: 2, borderColor: c.borderInput }]}>
      {on && (round ? <View style={[styles.dot, { backgroundColor: c.onAccent }]} /> : <Icon name="check" size={14} color="onAccent" filled />)}
    </View>
  );
}

/** Rows that belong together, with an optional heading. */
export function ListGroup({ title, children, footer }: { title?: string; children: ReactNode; footer?: string }) {
  const { c } = useTheme();
  return (
    <View style={styles.group}>
      {title && <T kind="label" color="textMuted" accessibilityRole="header" style={styles.groupTitle}>{title}</T>}
      <View style={{ backgroundColor: c.surface }}>{children}</View>
      {footer && <T kind="small" color="textMuted" style={styles.groupTitle}>{footer}</T>}
    </View>
  );
}

interface OptionProps { title: string; detail?: string; selected: boolean; suggested?: boolean; disabled?: boolean; onPress: () => void; lead?: ReactNode }

/** One big answer to one question. */
export function OptionCard({ title, detail, selected, suggested, disabled, onPress, lead }: OptionProps) {
  const { c, s } = useTheme();
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled: !!disabled }}
      accessibilityLabel={[title, suggested && s('option.recommended'), detail].filter(Boolean).join('. ')}
      style={[styles.option, { backgroundColor: c.surface, borderColor: selected ? c.accent : c.border, borderWidth: selected ? 2.5 : 1.5, padding: selected ? 15 : 16 }, disabled && { opacity: 0.5 }]}
    >
      <Box on={selected} round />
      <View style={styles.text}>
        <View style={styles.optionTitle}>
          <T kind="strong">{title}</T>
          {suggested && <View style={[styles.lock, { backgroundColor: c.accentSoft }]}><T kind="caption">{s('option.recommended')}</T></View>}
        </View>
        {detail && <T kind="small" color="textMuted">{detail}</T>}
      </View>
      {lead}
    </Press>
  );
}

interface SearchProps { value: string; placeholder: string; onChange: (text: string) => void; onSubmit?: () => void; autoFocus?: boolean }

export function SearchField({ value, placeholder, onChange, onSubmit, autoFocus }: SearchProps) {
  const { c, s } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.search, { backgroundColor: c.surface, borderColor: focused ? c.focus : c.borderInput, borderWidth: focused ? 2 : 1, margin: focused ? 0 : 1 }]}>
      <Icon name="search" size={20} color="textMuted" />
      <TextInput
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoFocus={autoFocus}
        placeholder={placeholder}
        placeholderTextColor={c.textMuted}
        accessibilityLabel={placeholder}
        accessibilityRole="search"
        returnKeyType="search"
        autoCorrect={false}
        cursorColor={c.text}
        selectionColor={c.text}
        style={[{ fontFamily: roles.body.fontFamily, fontSize: roles.body.fontSize, color: c.text }, styles.input]}
      />
      {value !== '' && <IconButton icon="close" label={s('search.clear')} onPress={() => onChange('')} color="textMuted" />}
    </View>
  );
}

interface FieldProps {
  label: string;
  value: string;
  onChange: (text: string) => void;
  error?: string;
  /** Shown while valid, such as "Free to use". */
  ok?: string;
  hint?: string;
  secure?: boolean;
  multiline?: boolean;
  placeholder?: string;
  autoFocus?: boolean;
  maxLength?: number;
  onBlur?: () => void;
  keyboard?: 'default' | 'email-address';
  /** Lets the phone's password manager fill in or suggest the right thing. */
  fill?: 'email' | 'password' | 'new-password';
  onSubmit?: () => void;
}

/** Text entry for forms. The label stays visible, and an error says what to do. */
export function TextField({ label, value, onChange, error, ok, hint, secure, multiline, placeholder, autoFocus, maxLength, onBlur, onSubmit, fill, keyboard = 'default' }: FieldProps) {
  const { c, s } = useTheme();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const note = error ?? ok ?? hint;
  const strong = focused || !!error;
  return (
    <View style={styles.fieldWrap}>
      <T kind="label">{label}</T>
      <View>
        <TextInput
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); onBlur?.(); }}
          placeholder={placeholder}
          placeholderTextColor={c.textMuted}
          autoFocus={autoFocus}
          maxLength={maxLength}
          secureTextEntry={secure && !shown}
          autoComplete={fill}
          autoCorrect={fill ? false : undefined}
          returnKeyType={onSubmit ? 'done' : undefined}
          onSubmitEditing={onSubmit}
          multiline={multiline}
          keyboardType={keyboard}
          autoCapitalize={keyboard === 'email-address' || secure ? 'none' : 'sentences'}
          accessibilityLabel={[label, note].filter(Boolean).join('. ')}
          cursorColor={c.text}
          selectionColor={c.text}
          style={[
            { fontFamily: roles.body.fontFamily, fontSize: roles.body.fontSize, color: c.text, backgroundColor: c.surface, borderColor: error ? c.danger : focused ? c.focus : c.borderInput, borderWidth: strong ? 2 : 1, margin: strong ? 0 : 1, minHeight: (multiline ? 96 : 52) + (strong ? 2 : 0) },
            styles.textField,
            multiline && styles.multiline,
            secure && styles.withButton,
          ]}
        />
        {secure && (
          <Press onPress={() => setShown(!shown)} accessibilityLabel={s(shown ? 'field.hide' : 'field.show', { label })} style={styles.fieldButton}>
            <T kind="label" color="textMuted" maxFontSizeMultiplier={1.6}>{s(shown ? 'field.hideShort' : 'field.showShort')}</T>
          </Press>
        )}
      </View>
      {note && (
        <View style={styles.fieldNote} accessibilityLiveRegion="polite">
          {(error || ok) && <Icon name={error ? 'warning' : 'check'} size={16} color={error ? 'danger' : 'success'} filled />}
          <T kind="small" color={error ? 'danger' : ok ? 'success' : 'textMuted'} style={styles.text}>{note}</T>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  switch: { width: 52, height: 32, borderRadius: 16, borderWidth: 2, padding: 3, flexDirection: 'row', alignItems: 'center' },
  knob: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: size.rowList, paddingHorizontal: size.gutter, paddingVertical: space[2] },
  text: { flex: 1, minWidth: 0 },
  textTall: { gap: space[1] },
  value: { maxWidth: '45%' },
  lock: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: radius.sm, paddingHorizontal: space[2], paddingVertical: 2 },
  box: { width: 26, height: 26, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  round: { borderRadius: 13 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  group: { gap: space[2] },
  groupTitle: { paddingHorizontal: size.gutter },
  option: { flexDirection: 'row', alignItems: 'center', gap: space[3], borderRadius: radius.md, minHeight: 72 },
  optionTitle: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space[2] },
  search: { flexDirection: 'row', alignItems: 'center', gap: space[2], minHeight: 48, borderRadius: radius.md, borderWidth: 1, paddingStart: space[3], paddingEnd: 2 },
  input: { flex: 1, paddingVertical: space[2] },
  fieldWrap: { gap: 6 },
  withButton: { paddingEnd: 88 },
  fieldButton: { position: 'absolute', end: 0, top: 0, bottom: 0, justifyContent: 'center', alignItems: 'flex-end', paddingHorizontal: space[3] },
  textField: { borderRadius: radius.md, paddingHorizontal: space[3], paddingVertical: space[3] },
  multiline: { textAlignVertical: 'top' },
  fieldNote: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
