import { useState } from "react";
import { router } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { categoryFormSchema, type CategoryFormInput } from "@ngala/contracts";
import { AppBar, Body, DesignField, DesignScreen, Page, PrimaryButton, RowLink, SecondaryButton, Segmented, Title } from "../../../shared/components/design";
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
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormInput>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: { name: "", isActive: true },
  });

  const name = watch("name");
  const isActive = watch("isActive");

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
    mutationFn: async (values: CategoryFormInput) => {
      const trimmed = values.name.trim();
      if (trimmed.length < 2) throw new Error("Indica um nome com pelo menos 2 caracteres.");
      const slug = categorySlug(trimmed);
      if (!slug) throw new Error("O nome não gera um identificador válido.");
      if (selected) return adminApi.updateCategory(selected.id, { name: trimmed, isActive: values.isActive });
      const created = await adminApi.createCategory({ name: trimmed, slug, isActive: values.isActive });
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
    reset({ name: "", isActive: true });
    setSubmitError(null);
  };

  const editCategory = (category: AdminCategory) => {
    setSelected(category);
    reset({ name: category.name, isActive: category.isActive });
    setSubmitError(null);
  };

  const onSubmit = (values: CategoryFormInput) => {
    setSubmitError(null);
    saveCategory.mutate(values);
  };

  const formError = submitError ?? (saveCategory.error ? errorMessage(saveCategory.error, "Não foi possível guardar a categoria.") : null);

  return (
    <DesignScreen>
      <AppBar title="Categorias e serviços" back onBack={() => router.push(routeFor("A02"))} />
      <Page>
        <Title>Um catálogo organizado.</Title>

        <View className="mt-4">
          <Segmented items={[...MODES]} active={mode} onChange={(value) => setMode(value as (typeof MODES)[number])} />
        </View>

        {mode === "Categorias" ? (
          <>
            {categories.isLoading ? <View className="mt-5"><SkeletonList rows={2} /></View> : null}
            {categories.error ? (
              <View className="mt-4">
                <ErrorMessage
                  message={errorMessage(categories.error, "Não foi possível carregar as categorias.")}
                  onRetry={() => void categories.refetch()}
                />
              </View>
            ) : null}
            <Controller
              control={control}
              name="name"
              render={({ field: { value, onChange } }) => (
                <DesignField
                  className="mt-4"
                  label={selected ? `Editar “${selected.name}”` : "Nome da nova categoria"}
                  placeholder="Ex.: Maquilhagem e preparação para eventos"
                  value={value}
                  onChangeText={(v) => { onChange(v); setSubmitError(null); }}
                  error={errors.name?.message ?? formError ?? undefined}
                />
              )}
            />
            <View className="mt-4">
              <Segmented
                items={["Activa", "Oculta"]}
                active={isActive ? "Activa" : "Oculta"}
                onChange={(value) => setValue("isActive", value === "Activa")}
              />
            </View>
            <PrimaryButton
              label={saveCategory.isPending ? "A guardar…" : selected ? "Guardar categoria" : "Criar categoria"}
              className="mt-4"
              onPress={handleSubmit(onSubmit)}
              disabled={saveCategory.isPending} loading={saveCategory.isPending}
            />
            {selected ? <SecondaryButton label="Nova categoria" className="mt-3" onPress={resetForm} /> : null}
            <Text className="mt-3 text-[12px] text-muted font-body">
              Categorias ocultas deixam de aparecer no catálogo público e nas subcategorias associadas.
            </Text>

            <Text className="mt-6 text-[15px] font-body-semibold text-ink">Categorias existentes</Text>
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
            {services.isLoading ? <View className="mt-5"><SkeletonList rows={3} /></View> : null}
            {services.error ? (
              <View className="mt-4">
                <ErrorMessage
                  message={errorMessage(services.error, "Não foi possível carregar os serviços.")}
                  onRetry={() => void services.refetch()}
                />
              </View>
            ) : null}
            {services.items.map((service) => (
              <View key={service.id} className="mt-3">
                <RowLink
                  title={service.name}
                  subtitle={`${formatKz(Number(service.priceKz))} · ${service.provider?.displayName ?? "Sem profissional"}`}
                />
                <View className="mt-2 flex-row gap-2">
                  <SecondaryButton
                    label={service.isActive ? "Pausar" : "Activar"}
                    onPress={() => toggleService.mutate({ id: service.id, active: !service.isActive })}
                  />
                </View>
              </View>
            ))}
            {services.hasMore ? (
              <RowLink
                title={services.isFetchingNextPage ? "A carregar…" : "Ver mais serviços"}
                subtitle={`${services.total} registos`}
                onPress={services.loadMore}
              />
            ) : null}
          </>
        )}
      </Page>
    </DesignScreen>
  );
}
