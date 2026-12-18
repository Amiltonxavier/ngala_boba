import { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../theme/tokens";
import { Icon } from "../components/design";

export interface SelectOption {
  value: string;
  label: string;
  /** Optional grouping label rendered above the first option of the group. */
  group?: string;
}

export function SelectField({
  label,
  value,
  options,
  onSelect,
  placeholder = "Seleccionar",
  error,
  searchable = false,
  className = "",
}: {
  label: string;
  value: string | null;
  options: SelectOption[];
  onSelect: (value: string) => void;
  placeholder?: string;
  error?: string | null;
  searchable?: boolean;
  className?: string;
}) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((option) => option.value === value);

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter((option) => option.label.toLowerCase().includes(term));
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  return (
    <View className={`gap-2 ${className}`}>
      <Text className="text-[13px] font-body-medium text-ink">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(true)}
        className={`h-[52px] flex-row items-center justify-between rounded-2xl bg-tile px-4 ${
          error ? "border-[1.5px] border-error" : ""
        }`}
      >
        <Text className={`text-[15px] ${selected ? "text-ink" : "text-muted"} font-body`} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Text>
        <Icon name="chevronDown" size={12} tint={colors.muted} />
      </Pressable>
      {error ? (
        <Text accessibilityRole="alert" className="text-[12px] leading-[16px] text-error font-body">
          {error}
        </Text>
      ) : null}

      <Modal visible={open} transparent animationType="slide" onRequestClose={close}>
        <View className="flex-1 justify-end bg-black/30">
          <View
            className="max-h-[80%] rounded-sheet bg-surface px-4 pt-3"
            style={{ paddingBottom: 16 + insets.bottom }}
          >
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-[16px] font-body-bold text-ink">{label}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                onPress={close}
                className="h-11 w-11 items-center justify-center rounded-full active:bg-tile-strong"
              >
                <Text className="text-[15px] font-body-semibold text-primary">Fechar</Text>
              </Pressable>
            </View>

            {searchable ? (
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Pesquisar"
                placeholderTextColor={colors.muted}
                accessibilityLabel={`Pesquisar ${label.toLowerCase()}`}
                className="mb-2 h-[48px] rounded-2xl bg-tile px-4 text-[15px] text-ink font-body"
              />
            ) : null}

            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              {visible.map((option, index) => {
                const isSelected = option.value === value;
                const showGroup = Boolean(option.group) && option.group !== visible[index - 1]?.group;
                return (
                  <View key={option.value}>
                    {showGroup ? (
                      <Text className="mb-1 mt-3 text-[11px] font-body-semibold uppercase text-muted">
                        {option.group}
                      </Text>
                    ) : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={option.label}
                      onPress={() => {
                        onSelect(option.value);
                        close();
                      }}
                      className={`h-[50px] flex-row items-center justify-between rounded-2xl px-4 ${
                        isSelected ? "bg-primary-soft" : "active:bg-tile"
                      }`}
                    >
                      <Text
                        className={`flex-1 text-[15px] ${
                          isSelected ? "font-body-semibold text-primary" : "text-ink"
                        }`}
                        numberOfLines={2}
                      >
                        {option.label}
                      </Text>
                      {isSelected ? <Icon name="check" size={16} tint={colors.primary} /> : null}
                    </Pressable>
                  </View>
                );
              })}
              {visible.length === 0 ? (
                <Text className="py-6 text-center text-[13px] text-muted font-body">Sem resultados.</Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
