import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { Category } from "@ngala/contracts";

import { Icon, SectionTitle, CategoryCard } from "../components/design";
import { categoryIconName } from "./home";

type CategoryItem = Category;

const VISIBLE_WHEN_COLLAPSED = 6;

export function CategoriesSection({
  categories,
  isLoading,
  onOpen,
}: {
  categories: CategoryItem[] | undefined;
  isLoading: boolean;
  onOpen: (id: CategoryItem["id"]) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const list = categories ?? [];
  const hasMore = list.length > VISIBLE_WHEN_COLLAPSED;
  const visible = expanded ? list : list.slice(0, VISIBLE_WHEN_COLLAPSED);

  return (
    <View className="mt-6">
      <View className="flex-row items-center justify-between">
        <SectionTitle>Categorias</SectionTitle>
        {hasMore ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded }}
            hitSlop={8}
            onPress={() => setExpanded((value) => !value)}
          >
            <Text className="text-[13px] font-body-semibold text-primary">
              {expanded ? "Ver menos" : "Ver todas"}
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View className="-mx-1.5 mt-3 flex-row flex-wrap">
        {isLoading
          ? Array.from({ length: VISIBLE_WHEN_COLLAPSED }).map((_, index) => (
              <View key={`sk-${index}`} className="w-1/3 p-1.5">
                <View className="h-[96px] rounded-3xl bg-tile-strong" />
              </View>
            ))
          : visible.map((category) => (
              <View key={category.id} className="w-1/3 p-1.5">
                <CategoryCard
                  label={category.name}
                  icon={categoryIconName(category.icon)}
                  onPress={() => onOpen(category.id)}
                />
              </View>
            ))}
      </View>
    </View>
  );
}
