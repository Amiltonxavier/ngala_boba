import { useRef, useState, type ComponentRef } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { colors } from "../../../theme/tokens";
import { OTP_LENGTH } from "../constants";

export function OtpCodeField({ value, onChangeText, error }: { value: string; onChangeText: (value: string) => void; error?: string | null }) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const focusIndex = Math.min(value.length, OTP_LENGTH - 1);

  return <View className="gap-2">
    <Text className="text-[13px] font-medium text-ink">Código de verificação</Text>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Código de verificação, ${value.length} de ${OTP_LENGTH} dígitos`}
      onPress={() => inputRef.current?.focus()}
      className="relative w-full"
    >
      <View className="flex-row justify-between gap-2">
        {Array.from({ length: OTP_LENGTH }, (_, index) => (
          <View key={index} className={`h-[58px] flex-1 items-center justify-center rounded-[12px] bg-surface ${error ? "border-2 border-error" : `border ${focused && focusIndex === index ? "border-primary" : "border-line"}`}`}>
            <Text className="text-[22px] font-semibold text-ink">{value[index] ?? ""}</Text>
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
    {error ? <Text accessibilityRole="alert" className="text-[12px] leading-[16px] text-error">{error}</Text> : null}
  </View>;
}
