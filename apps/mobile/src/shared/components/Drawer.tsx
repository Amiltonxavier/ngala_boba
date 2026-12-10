import React from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Icon } from "./design";

export function Drawer({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      presentationStyle="overFullScreen"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View className="flex-1 justify-end bg-black/45">
        <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} className="flex-1" />
        <SafeAreaView edges={["bottom"]} className="max-h-[92%] rounded-t-[24px] bg-canvas">
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} className="flex-1">
            <View className="flex-row items-center justify-between px-5 pb-2 pt-4">
              {title ? <Text className="text-[17px] font-bold text-ink">{title}</Text> : <View />}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                onPress={onClose}
                className="h-10 w-10 items-center justify-center rounded-full bg-soft"
              >
                <Text className="text-[18px] font-bold text-primary">×</Text>
              </Pressable>
            </View>
            <ScrollView
              className="px-5"
              contentContainerStyle={{ paddingBottom: 24 + insets.bottom }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
