// Shared building blocks used by every screen, styled from the theme.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Children, type ComponentProps, type ReactNode } from 'react';
import {
  Pressable, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Member } from '../data/types';
import { usePalette } from '../theme/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export { Ionicons };

type Variant = 'title' | 'heading' | 'section' | 'body' | 'bodyStrong' | 'small' | 'smallStrong' | 'label';

const VARIANTS: Record<Variant, TextStyle> = {
  title: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  heading: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  section: { fontSize: 16, fontWeight: '700' },
  body: { fontSize: 15 },
  bodyStrong: { fontSize: 15, fontWeight: '600' },
  small: { fontSize: 13 },
  smallStrong: { fontSize: 13, fontWeight: '700' },
  label: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
};

export function Txt({
  variant = 'body', color, style, ...rest
}: TextProps & { variant?: Variant; color?: string }) {
  const p = usePalette();
  const v = VARIANTS[variant];
  const muted = variant === 'small' || variant === 'label';
  return (
    <Text
      {...rest}
      style={[v, { color: color ?? (muted ? p.sub : p.ink), fontSize: (v.fontSize ?? 15) * p.scale }, style]}
    />
  );
}

/** A full screen with the app background, safe areas and optional scrolling. */
export function Screen({
  children, scroll = true, footer, edges = ['top'],
}: { children: ReactNode; scroll?: boolean; footer?: ReactNode; edges?: ('top' | 'bottom')[] }) {
  const p = usePalette();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={edges}>
      {scroll ? (
        <ScrollView contentContainerStyle={styles.screenPad} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screenPad, { flex: 1 }]}>{children}</View>
      )}
      {footer}
    </SafeAreaView>
  );
}

export function Card({ children, style, onPress, accessibilityLabel }: {
  children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; accessibilityLabel?: string;
}) {
  const p = usePalette();
  const base = [styles.card, { backgroundColor: p.surface, borderColor: p.line }, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [base, pressed && { opacity: 0.8 }]}
    >
      {children}
    </Pressable>
  );
}

/** Rows inside a card, separated by hairlines. */
export function Rows({ children }: { children: ReactNode }) {
  const p = usePalette();
  const kids = Children.toArray(children);
  return (
    <Card style={{ padding: 0 }}>
      {kids.map((c, i) => (
        <View key={i} style={i < kids.length - 1 ? { borderBottomWidth: 1, borderBottomColor: p.divider } : undefined}>
          {c}
        </View>
      ))}
    </Card>
  );
}

/** A tappable row inside <Rows>. */
export function PressRow({ children, onPress, label }: { children: ReactNode; onPress: () => void; label?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  );
}

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.between}>
        <Txt variant="section" accessibilityRole="header">{title}</Txt>
        {action}
      </View>
      {children}
    </View>
  );
}

export function Avatar({ member, size = 34 }: { member?: Member; size?: number }) {
  return (
    <View style={[styles.center, { width: size, height: size, borderRadius: size / 2, backgroundColor: member?.tint ?? '#E7E3DC' }]}>
      <Text style={{ color: member?.color ?? '#3F3D42', fontWeight: '700', fontSize: size * 0.36 }}>
        {member?.initial ?? '?'}
      </Text>
    </View>
  );
}

export function MemberTag({ member, prefix = '' }: { member?: Member; prefix?: string }) {
  const p = usePalette();
  if (!member) return null;
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: member.tint }}>
      <Text style={{ color: member.color, fontWeight: '700', fontSize: 12 * p.scale }}>{prefix}{member.name}</Text>
    </View>
  );
}

/** A pill-shaped toggle button, used for choices and filters. */
export function Chip({
  label, selected, onPress, color, tint,
}: { label: string; selected: boolean; onPress: () => void; color?: string; tint?: string }) {
  const p = usePalette();
  const fg = color ?? p.accentText;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        {
          borderColor: selected ? fg : p.line,
          backgroundColor: selected ? (tint ?? p.accentSoft) : p.surface,
        },
      ]}
    >
      <Text style={{ color: color ?? (selected ? p.accentText : p.ink), fontWeight: '600', fontSize: 13 * p.scale }}>{label}</Text>
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const p = usePalette();
  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      hitSlop={8}
      style={[styles.track, { backgroundColor: value ? p.accent : p.dark ? '#4A474F' : '#CFCAC2' }]}
    >
      <View style={[styles.knob, { left: value ? 21 : 3 }]} />
    </Pressable>
  );
}

/** A row with a title, an optional subtitle and a switch. */
export function ToggleRow({ title, subtitle, value, onChange, left }: {
  title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void; left?: ReactNode;
}) {
  return (
    <Pressable onPress={() => onChange(!value)} style={styles.row}>
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="bodyStrong">{title}</Txt>
        {subtitle ? <Txt variant="small">{subtitle}</Txt> : null}
      </View>
      <Toggle value={value} onChange={onChange} label={title} />
    </Pressable>
  );
}

export function Button({
  label, onPress, kind = 'primary', icon, disabled, style,
}: {
  label: string; onPress: () => void; kind?: 'primary' | 'outline' | 'danger' | 'quiet';
  icon?: IconName; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const p = usePalette();
  const look = {
    primary: { bg: p.accent, fg: p.onAccent, border: p.accent },
    outline: { bg: p.surface, fg: p.accentText, border: p.accentText },
    danger: { bg: p.dangerSoft, fg: p.danger, border: p.danger },
    quiet: { bg: 'transparent', fg: p.accentText, border: 'transparent' },
  }[kind];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      // Without this, iPhone puts the icon's symbol in the button's name.
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: look.bg, borderColor: look.border, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color={look.fg} /> : null}
      <Text style={{ color: look.fg, fontWeight: '700', fontSize: 15 * p.scale }}>{label}</Text>
    </Pressable>
  );
}

/** Back link and optional right-hand element for pushed screens. */
export function TopBar({ backLabel, right }: { backLabel: string; right?: ReactNode }) {
  const p = usePalette();
  return (
    <View style={styles.between}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        accessibilityRole="button"
        accessibilityLabel={`Back to ${backLabel}`}
        style={styles.back}
        hitSlop={8}
      >
        <Ionicons name="chevron-back" size={22} color={p.accentText} />
        <Text style={{ color: p.accentText, fontSize: 16 * p.scale, fontWeight: '600' }}>{backLabel}</Text>
      </Pressable>
      {right}
    </View>
  );
}

export function Field({
  label, value, onChangeText, placeholder, multiline, keyboardType, autoCapitalize, autoComplete,
}: {
  label: string; value: string; onChangeText: (t: string) => void; placeholder?: string; multiline?: boolean;
  keyboardType?: ComponentProps<typeof TextInput>['keyboardType'];
  autoCapitalize?: ComponentProps<typeof TextInput>['autoCapitalize'];
  autoComplete?: ComponentProps<typeof TextInput>['autoComplete'];
}) {
  const p = usePalette();
  return (
    <View style={{ gap: 6 }}>
      <Txt variant="smallStrong" color={p.sub}>{label}</Txt>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={p.dark ? '#8A8690' : '#76737A'}
        multiline={multiline}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        accessibilityLabel={label}
        style={[
          styles.input,
          { borderColor: p.line, backgroundColor: p.field, color: p.ink, fontSize: 15 * p.scale },
          multiline && { minHeight: 80, paddingTop: 12, textAlignVertical: 'top' },
        ]}
      />
    </View>
  );
}

export function Segmented<T extends string>({
  options, value, onChange,
}: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const p = usePalette();
  return (
    <View style={[styles.segment, { backgroundColor: p.segment }]}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            style={[styles.segmentItem, sel && { backgroundColor: p.surface, ...styles.shadow }]}
          >
            <Text style={{ color: sel ? p.ink : p.sub, fontWeight: '600', fontSize: 14 * p.scale }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A square tick box. */
export function Check({ checked, onPress, label, color }: { checked: boolean; onPress: () => void; label: string; color?: string }) {
  const p = usePalette();
  const c = color ?? p.accent;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      hitSlop={10}
      style={[styles.check, { borderColor: checked ? c : p.dark ? '#6A6670' : '#BDB7AE', backgroundColor: checked ? c : p.surface }]}
    >
      {checked ? <Ionicons name="checkmark" size={18} color="#FFFFFF" /> : null}
    </Pressable>
  );
}

export function FloatingButton({ onPress, label }: { onPress: () => void; label: string }) {
  const p = usePalette();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.fab, { backgroundColor: p.accent }]}
    >
      <Ionicons name="add" size={28} color="#FFFFFF" />
    </Pressable>
  );
}

export function Empty({ text }: { text: string }) {
  return <Txt variant="small" style={{ textAlign: 'center', paddingVertical: 24 }}>{text}</Txt>;
}

export const styles = StyleSheet.create({
  screenPad: { padding: 20, paddingBottom: 40, gap: 18 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  center: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 11, minHeight: 52 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  track: { width: 46, height: 28, borderRadius: 14 },
  knob: { position: 'absolute', top: 3, width: 22, height: 22, borderRadius: 11, backgroundColor: '#FFFFFF' },
  button: { minHeight: 48, borderRadius: 14, borderWidth: 1.5, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  back: { flexDirection: 'row', alignItems: 'center', minHeight: 44, marginLeft: -6 },
  input: { borderWidth: 1, borderRadius: 12, minHeight: 46, paddingHorizontal: 12 },
  segment: { flexDirection: 'row', padding: 4, borderRadius: 12, gap: 4 },
  segmentItem: { flex: 1, minHeight: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  shadow: { shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  check: { width: 28, height: 28, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', right: 20, bottom: 24, width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
});
