import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { motion, radius, scrim, size, space, useTheme } from '../theme';
import { T } from '../ui/T';
import { Button, IconButton } from './Button';

interface SheetProps { open: boolean; title?: string; onClose: () => void; children: ReactNode; footer?: ReactNode }

/** Slides up over the screen. Closes by dragging, tapping outside, the close button or the system back gesture. */
export function Sheet({ open, title, onClose, children, footer }: SheetProps) {
  return (
    <Modal visible={open} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <GestureHandlerRootView style={styles.root}><SheetBody title={title} onClose={onClose} footer={footer}>{children}</SheetBody></GestureHandlerRootView>
    </Modal>
  );
}

function SheetBody({ title, onClose, children, footer }: Omit<SheetProps, 'open'>) {
  const { c, s, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const y = useSharedValue(reduceMotion ? 0 : 400);
  useEffect(() => {
    y.value = withTiming(0, { duration: reduceMotion ? 0 : motion.base, easing: Easing.bezier(...motion.ease) });
  }, [reduceMotion, y]);
  const drag = Gesture.Pan()
    .onChange((e) => { y.set(Math.max(0, y.get() + e.changeY)); })
    .onEnd((e) => {
      if (y.get() > 120 || e.velocityY > 900) scheduleOnRN(onClose);
      else y.set(withTiming(0, { duration: motion.fast }));
    });
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: scrim }]} onPress={onClose} accessible={false} />
      <Animated.View accessibilityViewIsModal style={[styles.sheet, { backgroundColor: c.surfaceRaised, paddingBottom: insets.bottom + space[3] }, slide]}>
        <GestureDetector gesture={drag}>
          <View style={styles.head}>
            <View style={[styles.grip, { backgroundColor: c.borderInput }]} />
            <View style={styles.titleRow}>
              <T kind="title" accessibilityRole="header" style={styles.title}>{title}</T>
              <IconButton icon="close" label={s('sheet.close')} onPress={onClose} />
            </View>
          </View>
        </GestureDetector>
        <ScrollView style={styles.scroll} bounces={false}>{children}</ScrollView>
        {footer && <View style={styles.footer}>{footer}</View>}
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

interface ConfirmProps {
  open: boolean;
  title: string;
  /** What exactly happens, and whether it can be undone. */
  message: string;
  confirm: string;
  cancel: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** A third way out, such as "Tick them all". */
  extra?: { label: string; onPress: () => void };
}

/** A question that needs an answer. The safe answer is always there and never styled as the danger. */
export function ConfirmDialog({ open, title, message, confirm, cancel, destructive, busy, onConfirm, onCancel, extra }: ConfirmProps) {
  const { c } = useTheme();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent navigationBarTranslucent>
      <View style={[styles.dialogRoot, { backgroundColor: scrim }]}>
        <View accessibilityViewIsModal accessibilityRole="alert" style={[styles.dialog, { backgroundColor: c.surfaceRaised }]}>
          <ScrollView bounces={false} contentContainerStyle={styles.dialogText}>
            <T kind="title" accessibilityRole="header">{title}</T>
            <T color="textMuted">{message}</T>
          </ScrollView>
          <View style={styles.actions}>
            {destructive
              ? <View style={[styles.destroy, { borderColor: c.danger }]}><Button label={confirm} variant="danger" busy={busy} onPress={onConfirm} full /></View>
              : <Button label={confirm} busy={busy} onPress={onConfirm} full />}
            {extra && <Button label={extra.label} variant="neutral" onPress={extra.onPress} full />}
            <Button label={cancel} variant={destructive ? 'primary' : 'neutral'} onPress={onCancel} full />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', width: '100%', maxWidth: size.readable, alignSelf: 'center', borderTopStartRadius: radius.lg, borderTopEndRadius: radius.lg },
  head: { paddingTop: space[2] },
  grip: { width: 40, height: 4, borderRadius: 2, alignSelf: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', paddingStart: size.gutter, paddingEnd: space[1], minHeight: 52 },
  title: { flex: 1 },
  scroll: { flexGrow: 0 },
  footer: { paddingHorizontal: size.gutter, paddingTop: space[3] },
  dialogRoot: { flex: 1, justifyContent: 'center', padding: space[5] },
  dialog: { width: '100%', maxWidth: 420, maxHeight: '90%', alignSelf: 'center', borderRadius: radius.lg, padding: space[5], gap: space[5] },
  dialogText: { gap: space[2] },
  actions: { gap: space[2] },
  destroy: { borderWidth: 1.5, borderRadius: radius.md },
});
