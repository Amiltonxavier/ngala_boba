import React from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { designIcons, photoProfessionalImage, type DesignIconName } from "../constants/design/icons";
import { routeFor } from "../constants/design/routes";
import { tabSetFor } from "../constants/design/tabs";
import { useDrawerStore } from "../../store/drawerStore";
import { colors } from "../../theme/tokens";

export function Icon({
  name,
  size = 24,
  tint = colors.ink,
  strokeWidth = 1.75,
  style,
}: {
  name: DesignIconName;
  size?: number;
  tint?: string;
  strokeWidth?: number;
  style?: any;
}) {
  const Glyph = designIcons[name];
  return <Glyph size={size} color={tint} strokeWidth={strokeWidth} absoluteStrokeWidth style={style} />;
}

export function DesignScreen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView className="flex-1 bg-surface" edges={["top"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : Platform.OS === "android" ? "height" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function AppBar({
  title,
  back = false,
  right,
  onBack,
  root = false,
}: {
  title: string;
  back?: boolean;
  right?: React.ReactNode;
  onBack?: () => void;
  root?: boolean;
}) {
  return (
    <View className={`${back ? "h-[76px]" : "h-[54px]"} flex-row items-center px-5`}>
      {back ? (
        <IconCircleButton icon="back" tone="neutral" onPress={onBack ?? (() => router.back())} accessibilityLabel="Voltar" />
      ) : null}
      <Text className={`flex-1 ${back ? "text-[18px] font-heading" : "text-[24px] font-heading"} text-ink ${back ? "ml-3" : ""}`}>
        {title}
      </Text>
      {right}
    </View>
  );
}

export function Page({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <View className={`px-5 pt-6 ${className}`}>{children}</View>;
}

export function Title({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[24px] font-heading leading-[30px] text-ink ${className}`}>{children}</Text>;
}

export function SectionTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[18px] font-heading text-ink ${className}`}>{children}</Text>;
}

export function Subheading({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[16px] font-body-bold leading-[22px] text-ink ${className}`}>{children}</Text>;
}

export function Body({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[15px] font-body leading-[22px] text-ink ${className}`}>{children}</Text>;
}

export function Label({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[13px] font-body-semibold leading-[18px] text-ink ${className}`}>{children}</Text>;
}

export function Caption({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[12px] font-body-medium leading-[16px] text-muted ${className}`}>{children}</Text>;
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <Text className={`text-[11px] font-body-bold uppercase tracking-[1.2px] text-primary ${className}`}>
      {children}
    </Text>
  );
}

export function Display({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[32px] font-heading-bold leading-[38px] text-ink ${className}`}>{children}</Text>;
}

export function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View className="mt-6">
      <View className="mb-3 flex-row items-center justify-between">
        <SectionTitle>{title}</SectionTitle>
        {action ? action : null}
      </View>
      {children}
    </View>
  );
}

export function DesignField({
  label,
  value,
  placeholder,
  className = "",
  onChangeText,
  keyboardType,
  error,
}: {
  label: string;
  value?: string;
  placeholder?: string;
  className?: string;
  onChangeText?: (value: string) => void;
  keyboardType?: "default" | "email-address" | "phone-pad" | "number-pad";
  error?: string | null;
}) {
  const [focused, setFocused] = React.useState(false);
  return (
    <View className={className}>
      {label ? <Text className="mb-2 text-[13px] font-body-medium text-ink">{label}</Text> : null}
      <TextInput
        value={onChangeText ? value : undefined}
        defaultValue={onChangeText ? undefined : value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        selectionColor={colors.primary}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`h-[52px] rounded-2xl bg-tile px-4 text-[15px] font-body text-ink ${error
          ? "border-[1.5px] border-error"
          : focused
            ? "border-[1.5px] border-primary bg-surface"
            : ""
          }`}
      />
      {error ? <Text accessibilityRole="alert" className="mt-1 text-[12px] font-body-medium text-error">{error}</Text> : null}
    </View>
  );
}

export function Input(props: any) {
  return <DesignField {...props} />;
}

export function PrimaryButton({
  label,
  onPress,
  className = "",
  disabled = false,
  loading = false,
  loadingLabel,
  tone = "primary",
}: {
  label: string;
  onPress?: () => void;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  tone?: "primary" | "danger";
}) {
  const busy = disabled || loading;
  const danger = tone === "danger";
  const bg = danger ? "bg-error-soft" : "bg-primary";
  const text = danger ? "text-error" : "text-surface";
  const pressed = danger ? "" : "active:bg-primary-dark";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed: p }) => ({ opacity: busy ? 0.55 : p ? 0.88 : 1, transform: [{ scale: p && !busy ? 0.99 : 1 }] })}
      className={`h-[52px] w-full flex-row items-center justify-center gap-2 rounded-full px-5 ${disabled ? "bg-tile-strong" : bg} ${pressed} ${className}`}
    >
      {loading ? <ActivityIndicator color={danger ? colors.error : colors.surface} /> : null}
      <Text className={`text-[15px] font-body-bold ${disabled ? "text-muted" : text}`}>
        {loading && loadingLabel ? loadingLabel : label}
      </Text>
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  className = "",
  disabled = false,
  loading = false,
  loadingLabel,
  tone = "primary",
}: {
  label: string;
  onPress?: () => void;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
  tone?: "primary" | "danger";
}) {
  const busy = disabled || loading;
  const danger = tone === "danger";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: busy ? 0.55 : pressed ? 0.88 : 1, transform: [{ scale: pressed && !busy ? 0.99 : 1 }] })}
      className={`h-[52px] w-full flex-row items-center justify-center gap-2 rounded-full px-5 ${danger ? "bg-error-soft" : "bg-primary-soft"
        } ${className}`}
    >
      {loading ? <ActivityIndicator color={danger ? colors.error : colors.primary} /> : null}
      <Text className={`text-[15px] font-body-bold ${danger ? "text-error" : "text-primary"}`}>
        {loading && loadingLabel ? loadingLabel : label}
      </Text>
    </Pressable>
  );
}

export function GhostButton({ label, onPress, className = "", loading = false, loadingLabel }: {
  label: string;
  onPress?: () => void;
  className?: string;
  loading?: boolean;
  loadingLabel?: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ busy: loading }} disabled={loading} onPress={onPress} style={({ pressed }) => ({ opacity: loading ? 0.55 : pressed ? 0.72 : 1 })} className={`h-[44px] flex-row items-center justify-center gap-2 ${className}`}>
      {loading ? <ActivityIndicator color={colors.primary} /> : null}
      <Text className={`text-[15px] font-body-semibold text-primary`}>{loading && loadingLabel ? loadingLabel : label}</Text>
    </Pressable>
  );
}

export function IconCircleButton({
  icon,
  onPress,
  accessibilityLabel,
  tone = "neutral",
  size = 44,
}: {
  icon: DesignIconName | string;
  onPress?: () => void;
  accessibilityLabel: string;
  tone?: "primary" | "neutral" | "danger";
  size?: number;
}) {
  const bg = tone === "primary" ? "bg-primary-soft" : tone === "danger" ? "bg-error-soft" : "bg-tile";
  const tint = tone === "primary" ? colors.primary : tone === "danger" ? colors.error : colors.muted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1, width: size, height: size })}
      className={`items-center justify-center rounded-full ${bg}`}
    >
      {typeof icon === "string" && (designIcons as any)[icon] ? (
        <Icon name={icon as DesignIconName} size={20} tint={tint} />
      ) : (
        <Text style={{ color: tint, fontSize: 20 }}>{String(icon)}</Text>
      )}
    </Pressable>
  );
}

export function Card({ children, onPress, className = "" }: { children: React.ReactNode; onPress?: () => void; className?: string }) {
  const body = <View className={`rounded-3xl bg-tile p-4 ${className}`}>{children}</View>;
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })} className="mb-3 active:opacity-80">
      {body}
    </Pressable>
  ) : (
    <View className="mb-3">{body}</View>
  );
}

export function RowLink({ title, subtitle, onPress, right, className = "" }: {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  className?: string;
}) {
  const content = (
    <>
      <View className="flex-1 pr-3">
        <Text className="text-[16px] font-body-semibold text-ink">{title}</Text>
        {subtitle ? <Text className="mt-1 text-[13px] font-body text-muted">{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="chevronRight" size={20} tint={colors.muted} /> : null)}
    </>
  );
  const rowClassName = `mb-3 flex-row items-center rounded-3xl bg-tile p-4 ${className}`;
  if (!onPress) return <View className={rowClassName}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })} onPress={onPress} className={`${rowClassName} active:bg-tile-strong`}>
      {content}
    </Pressable>
  );
}

export function PersonRow({ name, meta, rating, note, image, onPress, badges }: {
  name: string;
  meta: string;
  rating?: string;
  note?: string;
  image?: string | null;
  onPress?: () => void;
  badges?: Array<"establishment" | "domicile">;
}) {
  const [imageSource, setImageSource] = React.useState(image ? { uri: image } : photoProfessionalImage);
  React.useEffect(() => setImageSource(image ? { uri: image } : photoProfessionalImage), [image]);
  const content = (
    <>
      <Image source={imageSource} onError={() => setImageSource(photoProfessionalImage)} style={{ width: 72, height: 72, flexShrink: 0, borderRadius: 16 }} resizeMode="cover" />
      <View className="ml-3 flex-1 justify-center">
        <Text className="text-[16px] font-body-bold text-ink">{name}</Text>
        <Text className="mt-1 text-[13px] font-body text-muted">{meta}</Text>
        {badges?.length ? (
          <View className="mt-1 flex-row items-center gap-2">
            {badges.map((badge) => (
              <Icon key={badge} name={badge === "establishment" ? "pin" : "home"} size={14} tint={colors.muted} />
            ))}
          </View>
        ) : null}
        {rating ? <Text className="mt-1 text-[13px] font-body-semibold text-primary">{rating}</Text> : null}
        {note ? <Text className="mt-1 text-[15px] font-body text-ink">{note}</Text> : null}
      </View>
      {onPress ? <Icon name="chevronRight" size={20} tint={colors.muted} /> : null}
    </>
  );
  const rowClassName = "mb-3 flex-row items-center rounded-3xl bg-tile p-4";
  if (!onPress) return <View className={rowClassName}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })} className={`${rowClassName} active:bg-tile-strong`}>
      {content}
    </Pressable>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 rounded-3xl bg-tile p-4">
      <Text className="text-[24px] font-heading text-primary">{value}</Text>
      <Text className="mt-1 text-[12px] font-body-medium text-muted">{label}</Text>
    </View>
  );
}

export function Segmented({ items, active, onChange }: { items: string[]; active: string; onChange?: (item: string) => void }) {
  return (
    <View className="flex-row rounded-full bg-tile p-1">
      {items.map((item) => {
        const selected = item === active;
        return (
          <Pressable key={item} accessibilityRole="button" onPress={() => onChange?.(item)} style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })} className={`flex-1 items-center justify-center rounded-full py-2 ${selected ? "bg-surface" : ""}`}>
            <Text className={`text-[13px] font-body-semibold ${selected ? "text-primary" : "text-muted"}`}>{item}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function CategoryCard({ label, icon, onPress }: { label: string; icon: DesignIconName; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-[96px] items-center justify-center rounded-3xl bg-tile px-2 active:bg-tile-strong"
    >
      <Icon name={icon} size={28} tint={colors.primary} />
      <Text numberOfLines={1} className="mt-2 text-[13px] font-body-semibold text-ink">
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({ label, active = false, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })} className={`rounded-full px-4 py-2 ${active ? "bg-primary-soft" : "bg-tile"}`}>
      <Text className={`text-[13px] font-body-semibold ${active ? "text-primary-dark" : "text-ink"}`}>{label}</Text>
    </Pressable>
  );
}

export function SuccessMark() {
  return (
    <View className="h-20 w-20 items-center justify-center rounded-full bg-primary-soft">
      <Icon name="check" size={36} tint={colors.primaryDark} />
    </View>
  );
}

export function Avatar({ name, size = 56, uri }: { name: string; size?: number; uri?: string | null }) {
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [uri]);
  if (uri && !failed) {
    return <Image source={{ uri }} accessibilityLabel={`Fotografia de ${name}`} onError={() => setFailed(true)} style={{ width: size, height: size, borderRadius: size / 2 }} />;
  }
  return (
    <View className="items-center justify-center rounded-full bg-primary-soft" style={{ width: size, height: size }}>
      <Text className="text-[20px] font-body-bold text-primary">{name.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

// Substitui apenas a função TabBar em src/shared/components/design.tsx.
// Imports e dependências (tabSetFor, Icon, colors, routeFor, useDrawerStore, router,
// useSafeAreaInsets, Pressable, View, Text) permanecem os mesmos.

export function TabBar({ active, badges }: { active: string; badges?: Record<string, number> }) {
  const items = tabSetFor(active);
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-surface px-4 pt-2" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
      <View
        className="h-[72px] flex-row items-center rounded-sheet bg-surface px-2"
        style={{
          elevation: 6,
          shadowColor: colors.ink,
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.1,
          shadowRadius: 20,
        }}
      >
        {items.map((item) => {
          const highlight = "highlight" in item && item.highlight;
          const selected = item.code === active;
          const badge = badges?.[item.code] ?? 0;
          return (
            <Pressable
              key={item.code}
              accessibilityRole={highlight ? "button" : "tab"}
              accessibilityState={highlight ? undefined : { selected }}
              accessibilityLabel={highlight ? item.label : badge > 0 ? `${item.label}, ${badge} não lidas` : item.label}
              onPress={() => {
                if (highlight && item.code === "C19") { useDrawerStore.getState().openRequest(); return; }
                if (highlight && item.code === "P07") { useDrawerStore.getState().openService(null); return; }
                return highlight ? router.push(routeFor(item.code)) : router.replace(routeFor(item.code));
              }}
              className="flex-1 items-center justify-center"
              style={({ pressed }) => ({ minHeight: 44, opacity: pressed ? 0.7 : 1 })}
            >
              {highlight ? (
                <View className="h-12 w-12 items-center justify-center rounded-full bg-primary">
                  <Icon name="plus" size={24} tint={colors.surface} />
                </View>
              ) : (
                // Mesma estrutura nos dois estados: ícone sobre legenda, dentro de uma pílula.
                // Só o fundo e a cor mudam, por isso nada "salta" ao trocar de aba.
                <View
                  className={`min-w-[68px] items-center justify-center rounded-3xl px-3 py-2 ${selected ? "bg-primary-soft" : "bg-transparent"
                    }`}
                >
                  <View className="relative">
                    <Icon name={item.icon} size={24} tint={selected ? colors.primary : colors.muted} />
                    {badge > 0 ? (
                      <View className="absolute -right-1.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-surface bg-error" />
                    ) : null}
                  </View>
                  <Text
                    numberOfLines={1}
                    className={`mt-1 text-[11px] ${selected ? "font-body-semibold text-primary" : "font-body-medium text-muted"
                      }`}
                  >
                    {item.label}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function StatusBadge({ label, tone }: { label: string; tone?: "pending" | "confirmed" | "completed" | "cancelled" | "other" }) {
  const map: Record<string, { bg: string; text: string }> = {
    pending: { bg: "bg-warning-soft", text: "text-warning" },
    confirmed: { bg: "bg-primary-soft", text: "text-primary" },
    completed: { bg: "bg-tile-strong", text: "text-ink" },
    cancelled: { bg: "bg-error-soft", text: "text-error" },
    other: { bg: "bg-tile-strong", text: "text-muted" },
  };
  const t = map[tone ?? "other"];
  return (
    <View className={`flex-row items-center gap-1.5 rounded-full px-3 py-1 ${t.bg}`}>
      <View className={`h-1.5 w-1.5 rounded-full ${t.text.replace("text-", "bg-")}`} />
      <Text className={`text-[12px] font-body-semibold ${t.text}`}>{label}</Text>
    </View>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <View className="items-center justify-center py-10">
      <View className="h-[72px] w-[72px] items-center justify-center rounded-full bg-primary-soft">
        <Icon name="check" size={32} tint={colors.primary} />
      </View>
      <Text className="mt-4 text-[16px] font-body-bold text-ink">{title}</Text>
      {description ? <Text className="mt-2 text-center text-[13px] font-body text-muted">{description}</Text> : null}
    </View>
  );
}

export function Timeline({ steps }: { steps: { title: string; description?: string; time?: string; state: "done" | "active" | "upcoming" }[] }) {
  return (
    <View>
      {steps.map((step, idx) => {
        const last = idx === steps.length - 1;
        const nodeColor = step.state === "upcoming" ? colors.line : colors.primary;
        return (
          <View key={idx} className="flex-row gap-3" style={{ marginBottom: last ? 0 : 16 }}>
            <View className="items-center">
              {step.state === "active" ? (
                <View className="h-6 w-6 items-center justify-center rounded-full bg-primary-soft">
                  <View className="h-3 w-3 rounded-full bg-primary" />
                </View>
              ) : (
                <View className="h-3 w-3 rounded-full" style={{ backgroundColor: nodeColor, marginTop: 6 }} />
              )}
              {!last ? (
                <View className="mt-1 w-[2px] flex-1" style={{ backgroundColor: step.state === "done" ? colors.primary : colors.line, minHeight: 24 }} />
              ) : null}
            </View>
            <View className="flex-1 pb-2">
              <Text className={`text-[16px] ${step.state === "active" ? "font-body-bold" : "font-body-semibold"} ${step.state === "upcoming" ? "opacity-60" : ""} text-ink`}>
                {step.title}
              </Text>
              {step.description ? <Text className={`mt-1 text-[12px] font-body-medium text-muted ${step.state === "upcoming" ? "opacity-60" : ""}`}>{step.description}</Text> : null}
              {step.time ? <Text className={`mt-1 text-[12px] font-body-medium text-muted ${step.state === "upcoming" ? "opacity-60" : ""}`}>{step.time}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function PromoBanner({ title, text, image, buttonLabel, onPress }: { title: string; text?: string; image?: any; buttonLabel?: string; onPress?: () => void }) {
  return (
    <View className="flex-row items-center rounded-3xl bg-night p-4">
      {image ? <Image source={image} style={{ width: 72, height: 72, borderRadius: 16 }} resizeMode="cover" /> : null}
      <View className="ml-3 flex-1">
        <Text className="text-[16px] font-body-bold text-white">{title}</Text>
        {text ? <Text className="mt-1 text-[12px] font-body-medium text-white/70">{text}</Text> : null}
      </View>
      {buttonLabel ? (
        <Pressable onPress={onPress} className="rounded-full bg-white px-4 py-2">
          <Text className="text-[13px] font-body-bold text-night">{buttonLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
export function Banner({ children, tone, className = "" }: { children: React.ReactNode; tone?: string; className?: string }) {
  return (
    <View className={`rounded-3xl bg-tile p-4 ${className}`}>
      <Text className="text-[13px] font-body leading-[18px] text-ink">{children}</Text>
    </View>
  );
}
