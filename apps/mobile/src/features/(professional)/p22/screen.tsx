import { useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { timeBlockFormSchema, type TimeBlockFormInput } from "@ngala/contracts";
import { AppBar, Banner, DesignScreen, Page, PrimaryButton, Title } from "../../../shared/components/design";
import { ErrorMessage, FormStack, Input } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { availabilityApi } from "../../../services";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { errorMessage } from "../../../shared/utils/errors";
import { luandaDateOf } from "../../../shared/utils/availability";

export default function ProfessionalBloquearHorario() {
  const me = useCurrentUser();
  const providerId = me.data?.providerId ?? null;
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TimeBlockFormInput>({
    resolver: zodResolver(timeBlockFormSchema),
    defaultValues: {
      date: luandaDateOf(),
      fullDay: true,
      startTime: "09:00",
      endTime: "12:00",
      reason: "",
    },
  });

  const fullDay = watch("fullDay");

  const onSubmit = async (values: TimeBlockFormInput) => {
    if (!providerId) {
      setSubmitError("Não foi possível identificar o teu perfil profissional.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const startsAt = values.fullDay
        ? `${values.date}T00:00:00`
        : `${values.date}T${values.startTime}:00`;
      const endsAt = values.fullDay
        ? `${values.date}T23:59:59`
        : `${values.date}T${values.endTime}:00`;
      await availabilityApi.createBlock({
        providerId,
        startsAt,
        endsAt,
        reason: values.reason?.trim() || undefined,
      });
      router.replace(routeFor("P09"));
    } catch (cause) {
      setSubmitError(errorMessage(cause, "Não foi possível bloquear o horário."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Bloquear horário" back onBack={() => router.push(routeFor("P09"))} />
      <Page>
        <Title>Reserva este tempo para ti.</Title>

        <FormStack className="mt-5">
          <Controller
            control={control}
            name="date"
            render={({ field: { value, onChange } }) => (
              <Input label="Data" value={value} onChangeText={(v) => { onChange(v); setSubmitError(null); }} placeholder="AAAA-MM-DD" error={errors.date?.message} />
            )}
          />

          <View className="flex-row gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={() => setValue("fullDay", true)}
              className={`flex-1 rounded-xl px-4 py-3 ${fullDay ? "bg-primary" : "bg-tile"}`}
            >
              <Text className={`text-center font-body-semibold ${fullDay ? "text-surface" : "text-ink"}`}>Dia inteiro</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setValue("fullDay", false)}
              className={`flex-1 rounded-xl px-4 py-3 ${!fullDay ? "bg-primary" : "bg-tile"}`}
            >
              <Text className={`text-center font-body-semibold ${!fullDay ? "text-surface" : "text-ink"}`}>Intervalo</Text>
            </Pressable>
          </View>

          {!fullDay ? (
            <>
              <Controller
                control={control}
                name="startTime"
                render={({ field: { value, onChange } }) => (
                  <Input label="Início" value={value} onChangeText={(v) => { onChange(v); setSubmitError(null); }} placeholder="09:00" error={errors.startTime?.message} />
                )}
              />
              <Controller
                control={control}
                name="endTime"
                render={({ field: { value, onChange } }) => (
                  <Input label="Fim" value={value} onChangeText={(v) => { onChange(v); setSubmitError(null); }} placeholder="12:00" error={errors.endTime?.message} />
                )}
              />
            </>
          ) : null}

          <Controller
            control={control}
            name="reason"
            render={({ field: { value, onChange } }) => (
              <Input label="Motivo (opcional)" value={value ?? ""} onChangeText={onChange} placeholder="Folga" error={errors.reason?.message} />
            )}
          />

          <ErrorMessage message={submitError} />
          <PrimaryButton
            label={submitting ? "A guardar…" : "Bloquear"}
            onPress={() => { void handleSubmit(onSubmit)(); }}
            disabled={submitting}
          />
        </FormStack>
      </Page>
    </DesignScreen>
  );
}
