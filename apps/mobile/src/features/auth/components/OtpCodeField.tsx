import { useRef, useState, type ComponentRef } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { colors } from "../../../theme/tokens";
import { OTP_LENGTH } from "../constants";

export function OtpCodeField({ value, onChangeText, error }: { value: string; onChangeText: (value: string) => void; error?: string | null }) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const focusIndex = Math.min(value.length, OTP_LENGTH - 1);

  return <View className="gap-2">
    <Text className="text-[13px] font-body-medium text-ink">Código de verificação</Text>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Código de verificação, ${value.length} de ${OTP_LENGTH} dígitos`}
      onPress={() => inputRef.current?.focus()}
      className="relative w-full"
    >
      <View className="flex-row justify-between gap-2">
        {Array.from({ length: OTP_LENGTH }, (_, index) => (
          <View key={index} className={`h-[58px] flex-1 items-center justify-center rounded-2xl bg-tile ${error ? "border-[1.5px] border-error" : focused && focusIndex === index ? "border-[1.5px] border-primary bg-surface" : ""}`}>
            <Text className="text-[24px] font-heading text-ink">{value[index] ?? ""}</Text>
          </View>
        ))}
      </View>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={(text) => onChangeText(text.replace(/\D/g, "").slice(0, OTP_LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        keyboardType="number-pad"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        autoCorrect={false}
        maxLength={OTP_LENGTH}
        accessibilityLabel="Introduz o código de seis dígitos"
        selectionColor={colors.primary}
        style={{ position: "absolute", opacity: 0, width: "100%", height: "100%" }}
      />
    </Pressable>
    {error ? <Text accessibilityRole="alert" className="text-[12px] leading-[16px] text-error font-body">{error}</Text> : null}
  </View>;
}
