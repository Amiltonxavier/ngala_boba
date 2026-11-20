import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { BackLink, Button, Field, Screen, ErrorState } from "../../src/components/ui";
import { api, ApiError } from "../../src/lib/api";
import { addDays, isoDate } from "../../src/lib/date";
import type { Category, ServiceRequest } from "../../src/lib/types";

const modalities = [
  { value: "salon", label: "No salão" },
  { value: "home", label: "Ao domicílio" },
  { value: "agreed", label: "Local combinado" },
] as const;

export default function NewRequestScreen() {
  const { categoryId } = useLocalSearchParams<{ categoryId?: string }>();
  const [category, setCategory] = useState(categoryId ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [modality, setModality] = useState<(typeof modalities)[number]["value"]>("home");
  const [desiredDate, setDesiredDate] = useState(isoDate(addDays(3)));
  const [city, setCity] = useState("Luanda");
  const [neighborhood, setNeighborhood] = useState("");
  const [error, setError] = useState<string | null>(null);

  const categories = useQuery({
    queryKey: ["categories"],
    queryFn: () => api<Category[]>("/categories", { auth: false }),
  });

  const create = useMutation({
    mutationFn: () =>
      api<ServiceRequest>("/requests", {
        method: "POST",
        body: { categoryId: category, title, description, modality, desiredDate, city, neighborhood },
      }),
    onSuccess: (result) => router.replace(`/requests/${result.id}`),
    onError: (failure) => setError(failure instanceof ApiError ? failure.message : "Não foi possível publicar o pedido."),
  });

  const valid =
    category.length > 0 && title.trim().length >= 5 && description.trim().length >= 10 &&
    neighborhood.trim().length >= 2 && city.trim().length >= 2;

  return (
    <Screen>
      <BackLink />
      <View className="px-6 pt-2">
        <Text className="text-[26px] font-bold text-ink">Publicar pedido</Text>
        <Text className="mt-2 text-[15px] text-muted">
          Descreve o que precisas. Profissionais elegíveis recebem o pedido e enviam propostas.
        </Text>
      </View>

      <View className="px-6 pt-6">
        <Text className="mb-2 text-[14px] font-semibold text-ink">Categoria</Text>
        {categories.isError ? (
          <ErrorState message="Não foi possível carregar as categorias." retry={() => void categories.refetch()} />
        ) : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {(categories.data ?? []).map((item) => (
            <Pressable
              key={item.id}
              onPress={() => setCategory(item.id)}
              className={`mr-2 rounded-full border px-4 py-2 ${category === item.id ? "border-primary bg-primary" : "border-line bg-white"}`}
            >
              <Text className={`text-[13px] font-semibold ${category === item.id ? "text-white" : "text-muted"}`}>
                {item.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View className="mt-6">
          <Field label="Título" value={title} onChangeText={setTitle} placeholder="Ex.: Tranças para festa" />
          <Field
            label="Descrição"
            value={description}
            onChangeText={setDescription}
            placeholder="Conta-nos o que pretendes, tamanho, cor, referências..."
            multiline
          />
        </View>

        <Text className="mb-2 text-[14px] font-semibold text-ink">Modalidade</Text>
        <View className="mb-5 flex-row flex-wrap gap-2">
          {modalities.map((item) => (
            <Pressable
              key={item.value}
              onPress={() => setModality(item.value)}
              className={`rounded-full border px-4 py-2 ${modality === item.value ? "border-primary bg-primary" : "border-line bg-white"}`}
            >
              <Text className={`text-[13px] font-semibold ${modality === item.value ? "text-white" : "text-muted"}`}>
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <Field label="Data desejada (AAAA-MM-DD)" value={desiredDate} onChangeText={setDesiredDate} placeholder="2026-12-01" />
        <Field label="Cidade" value={city} onChangeText={setCity} />
        <Field label="Bairro / localidade" value={neighborhood} onChangeText={setNeighborhood} />

        {error ? <Text className="mb-3 text-[14px] text-danger">{error}</Text> : null}
        <Button label="Publicar pedido" disabled={!valid} loading={create.isPending} onPress={() => create.mutate()} />
      </View>
    </Screen>
  );
}
