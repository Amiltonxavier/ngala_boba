import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { formatKz } from "@ngala/shared";
import { colors } from "../design/tokens";

export function Screen({
  children,
  className = "",
  scroll = true,
}: {
  children: React.ReactNode;
  className?: string;
  scroll?: boolean;
}) {
  return (
    <SafeAreaView className="flex-1 bg-canvas" edges={["top"]}>
      {scroll ? (
        <ScrollView className={`flex-1 ${className}`} contentContainerStyle={{ paddingBottom: 40 }}>
          {children}
        </ScrollView>
      ) : (
        <View className={`flex-1 ${className}`}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View className="px-6 pt-5 pb-4">
      <Text className="text-[28px] font-bold text-ink">{title}</Text>
      {subtitle ? <Text className="mt-1 text-[15px] text-muted">{subtitle}</Text> : null}
    </View>
  );
}

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  className = "",
}: {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "outline" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const base =
    variant === "primary"
      ? "bg-primary"
      : variant === "outline"
        ? "border border-primary bg-white"
        : "bg-transparent";
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      className={`min-h-[54px] items-center justify-center rounded-2xl px-5 ${base} ${disabled ? "opacity-50" : ""} ${className}`}
    >
      {loading ? (
        <ActivityIndicator color={variant === "primary" ? colors.surface : colors.primary} />
      ) : (
        <Text
          className={`text-[16px] font-semibold ${variant === "primary" ? "text-white" : "text-primary"}`}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  secure,
  keyboardType,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  error?: string;
  secure?: boolean;
  keyboardType?: TextInputProps["keyboardType"];
  multiline?: boolean;
}) {
  return (
    <View className="mb-4">
      <Text className="mb-2 text-[14px] font-semibold text-ink">{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        secureTextEntry={secure}
        keyboardType={keyboardType}
        multiline={multiline}
        className={`min-h-[52px] rounded-2xl border border-line bg-white px-4 py-3 text-[16px] text-ink ${multiline ? "h-28" : ""}`}
      />
      {error ? <Text className="mt-1 text-[13px] text-danger">{error}</Text> : null}
    </View>
  );
}

export function Card({ children, onPress, className = "" }: { children: React.ReactNode; onPress?: () => void; className?: string }) {
  const body = <View className={`rounded-card border border-line bg-white p-4 ${className}`}>{children}</View>;
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button" className="mb-3">
      {body}
    </Pressable>
  ) : (
    <View className="mb-3">{body}</View>
  );
}

export function Money({ amountKz, className = "" }: { amountKz: number; className?: string }) {
  return <Text className={`font-semibold text-ink ${className}`}>{formatKz(amountKz)}</Text>;
}

export function Badge({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "success" | "warning" | "danger" }) {
  const colors = {
    neutral: "bg-canvas text-muted",
    success: "bg-soft text-success",
    warning: "bg-warm text-ink",
    danger: "bg-warm text-danger",
  };
  return (
    <View className={`self-start rounded-full px-3 py-1 ${colors[tone]}`}>
      <Text className="text-[12px] font-semibold capitalize">{label.replaceAll("_", " ")}</Text>
    </View>
  );
}

export function Rating({ rating, count }: { rating: number | null; count?: number }) {
  if (rating === null) return <Text className="text-[13px] text-muted">Sem avaliações</Text>;
  return (
    <Text className="text-[13px] text-muted">
      ★ {rating.toFixed(1)} {count !== undefined ? `(${count})` : ""}
    </Text>
  );
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="mx-6 mt-12 items-center">
      <Text className="text-[19px] font-semibold text-ink">{title}</Text>
      <Text className="mt-2 text-center text-[15px] text-muted">{message}</Text>
      {action ? (
        <View className="mt-5 w-full">
          <Button label={action.label} onPress={action.onPress} />
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <View className="mx-6 mt-10 items-center">
      <Text className="text-center text-[15px] text-danger">{message}</Text>
      {retry ? <View className="mt-4"><Button label="Tentar novamente" variant="outline" onPress={retry} /></View> : null}
    </View>
  );
}

export function Loading() {
  return (
    <View className="flex-1 items-center justify-center py-20">
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

export function BackLink({ label = "Voltar" }: { label?: string }) {
  return (
    <Pressable onPress={() => router.back()} className="px-6 py-3">
      <Text className="text-[15px] font-semibold text-primary">← {label}</Text>
    </Pressable>
  );
}

export function Divider() {
  return <View className="my-4 h-px bg-line" />;
}
