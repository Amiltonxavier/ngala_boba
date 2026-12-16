import React from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { designIcons, photoProfessionalImage, type DesignIconName } from "../constants/design/icons";
import { routeFor } from "../constants/design/routes";
import { tabSetFor } from "../constants/design/tabs";
import { useDrawerStore } from "../../store/drawerStore";

/** Shared pieces transcribed from the FigCraft mobile screens. */

export function Icon({
  name,
  size = 24,
  tint,
  style,
}: {
  name: DesignIconName;
  size?: number;
  tint?: string;
  style?: React.ComponentProps<typeof Image>["style"];
}) {
  return (
    <Image
      source={designIcons[name]}
      style={[{ width: size, height: size, tintColor: tint }, style]}
      resizeMode="contain"
    />
  );
}

export function DesignScreen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["top"]}>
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
}: {
  title: string;
  back?: boolean;
  right?: React.ReactNode;
  onBack?: () => void;
}) {
  return (
    <View className={`${back ? "h-[76px]" : "h-[54px]"} flex-row items-center px-4`}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          onPress={onBack ?? (() => router.back())}
          style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}
          className="mr-2 h-11 w-11 items-center justify-center rounded-full web:hover:bg-soft active:bg-soft"
        >
          <Icon name="back" tint="#255C4D" />
        </Pressable>
      ) : null}
      <Text className="flex-1 text-[16px] font-bold text-ink">{title}</Text>
      {right}
    </View>
  );
}

export function Page({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <View className={`px-6 pt-6 ${className}`}>{children}</View>;
}

export function Title({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[28px] font-bold leading-[38px] text-ink ${className}`}>{children}</Text>;
}

export function SectionTitle({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[20px] font-bold text-ink ${className}`}>{children}</Text>;
}

export function Body({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[15px] leading-[21px] text-ink ${className}`}>{children}</Text>;
}

export function Caption({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <Text className={`text-[13px] leading-[18px] text-muted ${className}`}>{children}</Text>;
}

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <Text className={`text-[11px] font-semibold uppercase tracking-[1.5px] text-primary ${className}`}>
      {children}
    </Text>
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
      <Text className="mb-2 text-[13px] font-medium text-ink">{label}</Text>
      <TextInput
        value={onChangeText ? value : undefined}
        defaultValue={onChangeText ? undefined : value}
        onChangeText={onChangeText}
        keyboardType={keyboardType}
        placeholder={placeholder}
        placeholderTextColor="#63716C"
        selectionColor="#255C4D"
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`h-[55px] rounded-[12px] bg-surface px-4 text-[15px] text-ink ${error ? "border-2 border-error web:hover:border-error" : `border ${focused ? "border-primary" : "border-line"} web:hover:border-primary`}`}
      />
      {error ? <Text accessibilityRole="alert" className="mt-1 text-[12px] text-error">{error}</Text> : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  className = "",
  disabled = false,
  loading = false,
  loadingLabel,
}: {
  label: string;
  onPress?: () => void;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
}) {
  const busy = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: busy ? 0.55 : pressed ? 0.88 : 1, transform: [{ scale: pressed && !busy ? 0.99 : 1 }] })}
      className={`h-[54px] w-full flex-row items-center justify-center gap-2 rounded-[14px] bg-primary px-5 web:hover:bg-primary-dark active:bg-primary-dark ${className}`}
    >
      {loading ? <ActivityIndicator color="#FAF9F6" /> : null}
      <Text className="text-[16px] font-semibold text-surface">{loading && loadingLabel ? loadingLabel : label}</Text>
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
}: {
  label: string;
  onPress?: () => void;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  loadingLabel?: string;
}) {
  const busy = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: busy ? 0.55 : pressed ? 0.88 : 1, transform: [{ scale: pressed && !busy ? 0.99 : 1 }] })}
      className={`h-[54px] w-full flex-row items-center justify-center gap-2 rounded-[14px] bg-soft px-5 web:hover:bg-primary-light active:bg-primary-light ${className}`}
    >
      {loading ? <ActivityIndicator color="#255C4D" /> : null}
      <Text className="text-[16px] font-semibold text-primary">{loading && loadingLabel ? loadingLabel : label}</Text>
    </Pressable>
  );
}

export function GhostButton({
  label,
  onPress,
  className = "",
  loading = false,
  loadingLabel,
}: {
  label: string;
  onPress?: () => void;
  className?: string;
  loading?: boolean;
  loadingLabel?: string;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ busy: loading }} disabled={loading} onPress={onPress} style={({ pressed }) => ({ opacity: loading ? 0.55 : pressed ? 0.72 : 1 })} className={`h-[44px] flex-row items-center justify-center gap-2 web:hover:opacity-80 active:opacity-70 ${className}`}>
      {loading ? <ActivityIndicator color="#255C4D" /> : null}
      <Text className="text-[15px] font-semibold text-primary">{loading && loadingLabel ? loadingLabel : label}</Text>
    </Pressable>
  );
}

export function Banner({
  children,
  tone = "soft",
  className = "",
}: {
  children: React.ReactNode;
  tone?: "soft" | "lime" | "warm";
  className?: string;
}) {
  const background = tone === "lime" ? "bg-lime" : tone === "warm" ? "bg-warm" : "bg-soft";
  return (
    <View className={`rounded-[14px] p-4 ${background} ${className}`}>
      <Text className="text-[13px] leading-[18px] font-medium text-primary">{children}</Text>
    </View>
  );
}

export function Card({
  children,
  onPress,
  className = "",
}: {
  children: React.ReactNode;
  onPress?: () => void;
  className?: string;
}) {
  const body = <View className={`rounded-[20px] bg-surface p-4 ${className}`}>{children}</View>;
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })} className="mb-3 web:hover:opacity-90 active:opacity-80">
      {body}
    </Pressable>
  ) : (
    <View className="mb-3">{body}</View>
  );
}

export function RowLink({
  title,
  subtitle,
  onPress,
  right,
  className = "",
}: {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  className?: string;
}) {
  const content = (
    <>
      <View className="flex-1 pr-3">
        <Text className="text-[16px] font-semibold text-ink">{title}</Text>
        {subtitle ? <Text className="mt-1 text-[13px] text-muted">{subtitle}</Text> : null}
      </View>
      {right ?? (onPress ? <Icon name="back" size={20} tint="#63716C" style={{ transform: [{ rotate: "180deg" }] }} /> : null)}
    </>
  );
  const rowClassName = `mb-3 flex-row items-center rounded-[20px] bg-surface p-4 ${onPress ? "web:hover:bg-soft active:bg-soft" : ""} ${className}`;

  if (!onPress) return <View className={rowClassName}>{content}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}
      onPress={onPress}
      className={rowClassName}
    >
      {content}
    </Pressable>
  );
}

export function PersonRow({
  name,
  meta,
  rating,
  note,
  image,
  onPress,
  badges,
}: {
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
      <Image
        source={imageSource}
        onError={() => setImageSource(photoProfessionalImage)}
        style={{ width: 76, height: 84, flexShrink: 0, borderRadius: 12 }}
        resizeMode="cover"
      />
      <View className="ml-3 flex-1 justify-center">
        <Text className="text-[17px] font-bold text-ink">{name}</Text>
        <Text className="mt-1 text-[13px] text-muted">{meta}</Text>
        {badges?.length ? (
          <View className="mt-1 flex-row items-center gap-2">
            {badges.map((badge) => (
              <Icon
                key={badge}
                name={badge === "establishment" ? "pin" : "home"}
                size={14}
                tint="#63716C"
              />
            ))}
          </View>
        ) : null}
        {rating ? <Text className="mt-1 text-[13px] font-medium text-primary">{rating}</Text> : null}
        {note ? <Text className="mt-1 text-[15px] text-ink">{note}</Text> : null}
      </View>
      {onPress ? <Icon name="back" size={20} tint="#63716C" style={{ transform: [{ rotate: "180deg" }] }} /> : null}
    </>
  );
  const rowClassName = "mb-3 flex-row items-center rounded-[20px] bg-surface p-4";

  if (!onPress) return <View className={rowClassName}>{content}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}
      className={`${rowClassName} web:hover:bg-soft active:bg-soft`}
    >
      {content}
    </Pressable>
  );
}

export function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 rounded-[20px] bg-surface p-4">
      <Text className="text-[24px] font-bold text-primary">{value}</Text>
      <Text className="mt-1 text-[13px] text-muted">{label}</Text>
    </View>
  );
}

export function Segmented({
  items,
  active,
  onChange,
}: {
  items: string[];
  active: string;
  onChange?: (item: string) => void;
}) {
  return (
    <View className="flex-row rounded-[14px] bg-soft p-1">
      {items.map((item) => {
        const selected = item === active;
        return (
          <Pressable
            key={item}
            accessibilityRole="button"
            onPress={() => onChange?.(item)}
            style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
            className={`flex-1 items-center justify-center rounded-[10px] py-2 ${selected ? "bg-surface" : ""}`}
          >
            <Text className={`text-[13px] font-semibold ${selected ? "text-primary" : "text-muted"}`}>
              {item}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function CategoryCard({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: DesignIconName;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.99 : 1 }] })}
      className="mb-3 w-[48%] flex-row items-center rounded-[16px] bg-surface p-3 web:hover:bg-soft active:bg-soft"
    >
      <View className="h-10 w-10 items-center justify-center rounded-full bg-soft">
        <Icon name={icon} size={20} tint="#255C4D" />
      </View>
      <Text className="ml-3 flex-1 text-[14px] font-semibold text-ink" numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({
  label,
  active = false,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ opacity: pressed ? 0.84 : 1 })}
      className={`rounded-full px-4 py-2 ${active ? "bg-primary" : "border border-line bg-surface"}`}
    >
      <Text className={`text-[13px] font-semibold ${active ? "text-surface" : "text-muted"}`}>{label}</Text>
    </Pressable>
  );
}

export function SuccessMark() {
  return (
    <View className="h-20 w-20 items-center justify-center rounded-full bg-soft">
      <Icon name="check" size={36} tint="#246247" />
    </View>
  );
}

export function Avatar({ name, size = 56, uri }: { name: string; size?: number; uri?: string | null }) {
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [uri]);
  if (uri && !failed) {
    return (
      <Image
        source={{ uri }}
        accessibilityLabel={`Fotografia de ${name}`}
        onError={() => setFailed(true)}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    );
  }
  return (
    <View
      className="items-center justify-center rounded-full bg-soft"
      style={{ width: size, height: size }}
    >
      <Text className="text-[20px] font-bold text-primary">{name.slice(0, 1).toUpperCase()}</Text>
    </View>
  );
}

export function TabBar({
  active,
  badges,
}: {
  active: string;
  /** Optional unread counts per tab code; zero/absent hides the badge. */
  badges?: Record<string, number>;
}) {
  const items = tabSetFor(active);
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-row items-center border-t border-line bg-surface px-2"
      style={{ minHeight: 74 + insets.bottom, paddingBottom: insets.bottom }}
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
            accessibilityLabel={
              highlight ? item.label : badge > 0 ? `${item.label}, ${badge} não lidas` : item.label
            }
            onPress={() => {
              if (highlight && item.code === "C19") {
                useDrawerStore.getState().openRequest();
                return;
              }
              if (highlight && item.code === "P07") {
                useDrawerStore.getState().openService(null);
                return;
              }
              return highlight ? router.push(routeFor(item.code)) : router.replace(routeFor(item.code));
            }}
            className="flex-1 items-center justify-center py-2"
          >
            {highlight ? (
              <View className="h-[46px] w-[46px] items-center justify-center rounded-full bg-primary">
                <Icon name="plus" size={26} tint="#FFFFFF" />
              </View>
            ) : (
              <>
                <View className="relative">
                  <Icon name={item.icon} tint={selected ? "#255C4D" : "#63716C"} />
                  {badge > 0 ? (
                    <View className="absolute -right-2 -top-1 min-w-[16px] items-center justify-center rounded-full bg-error px-1">
                      <Text className="text-[9px] font-bold text-surface">
                        {badge > 9 ? "9+" : badge}
                      </Text>
                    </View>
                  ) : null}
                </View>
                <Text className={`mt-1 text-[10px] ${selected ? "font-semibold text-primary" : "text-muted"}`}>
                  {item.label}
                </Text>
              </>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
