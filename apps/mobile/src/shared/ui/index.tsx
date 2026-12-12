import React, { useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import { colors } from "../../theme/tokens";

import {
  angolaPhoneFormValue,
  formatAngolaPhoneInput,
} from "../utils/phone";

export { SelectField } from "./SelectField";
export type { SelectOption } from "./SelectField";

export function Button({ title, onPress, disabled = false, loading = false, variant = "primary", className = "", accessibilityLabel }: {
  title: string; onPress?: () => void; disabled?: boolean; loading?: boolean; variant?: "primary" | "secondary";
  className?: string; accessibilityLabel?: string;
}) {
  const primary = variant === "primary";
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || loading }} disabled={disabled || loading} onPress={onPress}
    accessibilityLabel={accessibilityLabel ?? title}
    style={({ pressed }) => ({ opacity: disabled || loading ? 0.55 : pressed ? 0.88 : 1, transform: [{ scale: pressed && !disabled && !loading ? 0.99 : 1 }] })}
    className={`h-[54px] w-full flex-row items-center justify-center rounded-[14px] px-5 ${disabled || loading ? "bg-muted" : primary ? "bg-primary web:hover:bg-primary-dark active:bg-primary-dark" : "bg-soft web:hover:bg-primary-light active:bg-primary-light"} ${className}`}>
    {loading ? <ActivityIndicator color={primary ? "#fff" : colors.primary} /> : <Text numberOfLines={1} className={`text-[16px] font-semibold ${primary || disabled ? "text-white" : "text-primary"}`}>{title}</Text>}
  </Pressable>;
}

export function Input({ label, value, onChangeText, placeholder, keyboardType, secureTextEntry, autoCapitalize = "none", error, autoComplete, maxLength, returnKeyType, onSubmitEditing, className = "", multiline = false }: {
  label: string; value: string; onChangeText: (value: string) => void; placeholder?: string;
  keyboardType?: "default" | "email-address" | "phone-pad" | "number-pad"; secureTextEntry?: boolean;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  error?: string | null; autoComplete?: "off" | "email" | "name" | "tel" | "one-time-code";
  maxLength?: number; returnKeyType?: "done" | "next" | "send" | "search"; onSubmitEditing?: () => void;
  className?: string; multiline?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return <View className="gap-2"><Text className="text-[13px] font-medium text-ink">{label}</Text>
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} multiline={multiline} textAlignVertical={multiline ? "top" : "center"}
      keyboardType={keyboardType} secureTextEntry={secureTextEntry} autoCapitalize={autoCapitalize}
      autoComplete={autoComplete} maxLength={maxLength} returnKeyType={returnKeyType} onSubmitEditing={onSubmitEditing}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} selectionColor={colors.primary}
      className={`${multiline ? "min-h-[110px] py-3" : "h-[55px]"} rounded-[12px] bg-surface px-4 text-[15px] text-ink ${error ? "border-2 border-error web:hover:border-error" : `border ${focused ? "border-primary" : "border-line"} web:hover:border-primary`} ${className}`} />
    {error ? <Text accessibilityRole="alert" className="text-[12px] leading-[16px] text-error">{error}</Text> : null}</View>;
}

/**
 * Angola phone field. The `+244` prefix is always visible and cannot be
 * deleted; the form state receives `+2449XXXXXXXX` (or an empty string).
 */
export function PhoneInput({ label = "Telemóvel", value, onChangeText, error, returnKeyType, onSubmitEditing }: {
  label?: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string | null;
  returnKeyType?: "done" | "next" | "send" | "search";
  onSubmitEditing?: () => void;
}) {
  return (
    <Input
      label={label}
      value={formatAngolaPhoneInput(value)}
      onChangeText={(text) => onChangeText(angolaPhoneFormValue(text))}
      placeholder="+244 900 000 000"
      keyboardType="phone-pad"
      autoComplete="tel"
      maxLength={17}
      returnKeyType={returnKeyType}
      onSubmitEditing={onSubmitEditing}
      error={error}
    />
  );
}

export function FormStack({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <View className={`gap-4 ${className}`}>{children}</View>;
}

export function ErrorMessage({ message, onRetry, retryLabel = "Tentar novamente" }: { message?: string | null; onRetry?: () => void; retryLabel?: string }) {
  if (!message) return null;
  return <View className="gap-1">
    <Text accessibilityRole="alert" className="text-[13px] leading-5 text-error">{message}</Text>
    {onRetry ? <Pressable accessibilityRole="button" onPress={onRetry} className="self-start py-2 web:hover:opacity-80 active:opacity-70">
      <Text className="text-[13px] font-semibold text-primary underline">{retryLabel}</Text>
    </Pressable> : null}
  </View>;
}

export function MoneyInput({ label, value, onChangeText, presets = [1000, 2000, 5000, 10000, 15000, 20000], error }: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  presets?: number[];
  error?: string | null;
}) {
  const raw = (value ?? "").replace(/\D/g, "");
  const display = raw.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (
    <View className="gap-2">
      <Text className="text-[13px] font-medium text-ink">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {presets.map((preset) => (
          <Pressable
            key={preset}
            accessibilityRole="button"
            onPress={() => onChangeText(String(preset))}
            className={`rounded-full px-3 py-1 ${raw === String(preset) ? "bg-primary" : "bg-soft"}`}
          >
            <Text className={`text-[12px] font-semibold ${raw === String(preset) ? "text-surface" : "text-primary"}`}>
              {preset.toLocaleString("pt-PT").replace(/,/g, " ")} Kz
            </Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        value={display}
        onChangeText={(text) => onChangeText(text.replace(/\D/g, ""))}
        placeholder="0"
        keyboardType="number-pad"
        className={`h-[55px] rounded-[12px] bg-surface px-4 text-[15px] text-ink ${error ? "border-2 border-error" : "border border-line"}`}
      />
      {error ? <Text accessibilityRole="alert" className="text-[12px] leading-[16px] text-error">{error}</Text> : null}
    </View>
  );
}

export function MinutesInput({ label, value, onChangeText, presets = [15, 30, 45, 60, 90, 120], error }: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  presets?: number[];
  error?: string | null;
}) {
  const raw = (value ?? "").replace(/\D/g, "");
  const num = Number(raw || 0);
  const hours = Math.floor(num / 60);
  const mins = num % 60;
  const conversion = num > 0 ? (hours > 0 ? `${hours} h${mins > 0 ? ` ${mins} min` : ""}` : `${mins} min`) : "";
  return (
    <View className="gap-2">
      <Text className="text-[13px] font-medium text-ink">{label}</Text>
      <View className="flex-row flex-wrap gap-2">
        {presets.map((preset) => (
          <Pressable
            key={preset}
            accessibilityRole="button"
            onPress={() => onChangeText(String(preset))}
            className={`rounded-full px-3 py-1 ${raw === String(preset) ? "bg-primary" : "bg-soft"}`}
          >
            <Text className={`text-[12px] font-semibold ${raw === String(preset) ? "text-surface" : "text-primary"}`}>
              {preset} min
            </Text>
          </Pressable>
        ))}
      </View>
      <View className="flex-row items-center gap-3">
        <TextInput
          value={raw}
          onChangeText={(text) => onChangeText(text.replace(/\D/g, ""))}
          placeholder="0"
          keyboardType="number-pad"
          className={`h-[55px] flex-1 rounded-[12px] bg-surface px-4 text-[15px] text-ink ${error ? "border-2 border-error" : "border border-line"}`}
        />
        {conversion ? <Text className="text-[13px] font-semibold text-muted">{conversion}</Text> : null}
      </View>
      {error ? <Text accessibilityRole="alert" className="text-[12px] leading-[16px] text-error">{error}</Text> : null}
    </View>
  );
}
