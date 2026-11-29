import { useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import {
  AppBar,
  Body,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  SecondaryButton,
  Segmented,
  TabBar,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi, type AdminCategory } from "../../../services";
import { usePaginatedQuery } from "../../../shared/hooks/usePaginatedQuery";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";
import { categorySlug } from "../../../shared/utils/admin";
import { durationLabel, formatKz } from "../../../shared/utils/services";

const MODES = ["Categorias", "Serviços"] as const;
const SERVICE_FILTERS = ["Activos", "Pausados", "Todos"] as const;
const SERVICE_STATUS = { Activos: "active", Pausados: "inactive", Todos: "all" } as const;

export default function AdminCategoriasEServicos() {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<(typeof MODES)[number]>("Categorias");
  const [serviceFilter, setServiceFilter] = useState<(typeof SERVICE_FILTERS)[number]>("Activos");
  const [selected, setSelected] = useState<AdminCategory | null>(null);
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const categories = usePaginatedQuery<AdminCategory>(
    ["admin", "categories"],
    ({ limit, cursor }) => adminApi.categories({ limit, cursor }),
  );
  const services = usePaginatedQuery(
    ["admin", "services", serviceFilter],
    ({ limit, cursor }) =>
      adminApi.services({ limit, cursor, status: SERVICE_STATUS[serviceFilter] }),
    { enabled: mode === "Serviços" },
  );

  const refreshCatalog = () => {
    void queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
    void queryClient.invalidateQueries({ queryKey: ["categories"] });
    void queryClient.invalidateQueries({ queryKey: ["admin", "services"] });
    void queryClient.invalidateQueries({ queryKey: ["services"] });
  };

  const saveCategory = useMutation({
    mutationFn: async () => {
      const trimmed = name.trim();
      if (trimmed.length < 2) throw new Error("Indica um nome com pelo menos 2 caracteres.");
      const slug = categorySlug(trimmed);
      if (!slug) throw new Error("O nome não gera um identificador válido.");
      if (selected) return adminApi.updateCategory(selected.id, { name: trimmed, isActive });
      const created = await adminApi.createCategory({ name: trimmed, slug, isActive });
      return created;
    },
    onSuccess: () => {
      refreshCatalog();
      resetForm();
    },
  });

  const toggleService = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => adminApi.moderateService(id, active),
    onSuccess: refreshCatalog,
  });

  const resetForm = () => {
    setSelected(null);
    setName("");
    setIsActive(true);
    setValidationError(null);
  };

  const editCategory = (category: AdminCategory) => {
    setSelected(category);
    setName(category.name);
    setIsActive(category.isActive);
    setValidationError(null);
  };

  const submit = () => {
    setValidationError(null);
    saveCategory.mutate();
  };

  const formError = validationError ?? (saveCategory.error ? errorMessage(saveCategory.error, "Não foi possível guardar a categoria.") : null);

  return (
    <DesignScreen tabBar={<TabBar active="A02" />}>
      <AppBar title="Categorias e serviços" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Um catálogo organizado.</Title>

        <View className="mt-4">
          <Segmented items={[...MODES]} active={mode} onChange={(value) => setMode(value as (typeof MODES)[number])} />
        </View>

        {mode === "Categorias" ? (
          <>
            {categories.isLoading ? <ActivityIndicator className="mt-5" /> : null}
            {categories.error ? (
              <View className="mt-4">
                <ErrorMessage
                  message={errorMessage(categories.error, "Não foi possível carregar as categorias.")}
                  onRetry={() => void categories.refetch()}
                />
              </View>
            ) : null}
            <DesignField
              className="mt-4"
              label={selected ? `Editar “${selected.name}”` : "Nome da nova categoria"}
              placeholder="Ex.: Maquilhagem e preparação para eventos"
              value={name}
              onChangeText={(value) => { setName(value); setValidationError(null); }}
              error={formError}
            />
            <View className="mt-4">
              <Segmented
                items={["Activa", "Oculta"]}
                active={isActive ? "Activa" : "Oculta"}
                onChange={(value) => setIsActive(value === "Activa")}
              />
            </View>
            <PrimaryButton
              label={saveCategory.isPending ? "A guardar…" : selected ? "Guardar categoria" : "Criar categoria"}
              className="mt-4"
              onPress={submit}
              disabled={saveCategory.isPending}
            />
            {selected ? <SecondaryButton label="Nova categoria" className="mt-3" onPress={resetForm} /> : null}
            <Text className="mt-3 text-[12px] text-muted">
              Categorias ocultas deixam de aparecer no catálogo público e nas subcategorias associadas.
            </Text>

            <Text className="mt-6 text-[15px] font-semibold text-ink">Categorias existentes</Text>
            {!categories.isLoading && !categories.error && categories.items.length === 0 ? (
              <Body className="mt-2 text-muted">Ainda não há categorias.</Body>
            ) : null}
            <View className="mt-2">
              {categories.items.map((category) => (
                <RowLink
                  key={category.id}
                  title={category.name}
                  subtitle={`${category._count.services} serviços · ${category.isActive ? "Activa" : "Oculta"}`}
                  onPress={() => editCategory(category)}
                />
              ))}
            </View>
            {categories.hasMore ? (
              <RowLink
                title={categories.isFetchingNextPage ? "A carregar…" : "Ver mais categorias"}
                subtitle={`${categories.total} registos`}
                onPress={categories.loadMore}
              />
            ) : null}
          </>
        ) : (
          <>
            <View className="mt-4">
              <Segmented
                items={[...SERVICE_FILTERS]}
                active={serviceFilter}
                onChange={(value) => setServiceFilter(value as (typeof SERVICE_FILTERS)[number])}
              />
            </View>
            {services.isLoading ? <ActivityIndicator className="mt-5" /> : null}
            {services.error ? (
              <View className="mt-4">
                <ErrorMessage
                  message={errorMessage(services.error, "Não foi possível carregar os serviços.")}
                  onRetry={() => void services.refetch()}
                />
              </View>
            ) : null}
            {!services.isLoading && !services.error && services.items.length === 0 ? (
              <Body className="mt-4 text-muted">Sem serviços neste filtro.</Body>
            ) : null}
            <View className="mt-4">
              {services.items.map((service) => (
                <RowLink
                  key={service.id}
                  title={service.name}
                  subtitle={`${service.provider?.displayName ?? "Profissional"} · ${service.category.name} · ${formatKz(Number(service.priceKz))} · ${durationLabel(service.durationMinutes)}`}
                  right={<Text className={`text-[12px] font-semibold ${service.isActive ? "text-primary" : "text-muted"}`}>{service.isActive ? "Activo" : "Pausado"}</Text>}
                  onPress={() => toggleService.mutate({ id: service.id, active: !service.isActive })}
                />
              ))}
            </View>
            {services.hasMore ? (
              <RowLink
                title={services.isFetchingNextPage ? "A carregar…" : "Ver mais serviços"}
                subtitle={`${services.total} registos`}
                onPress={services.loadMore}
              />
            ) : null}
            {toggleService.error ? (
              <ErrorMessage message={errorMessage(toggleService.error, "Não foi possível alterar o estado do serviço.")} />
            ) : null}
            <Text className="mt-2 text-[12px] text-muted">Tocar num serviço pausa-o ou reactiva-o no catálogo público.</Text>
          </>
        )}
      </Page>
    </DesignScreen>
  );
}
