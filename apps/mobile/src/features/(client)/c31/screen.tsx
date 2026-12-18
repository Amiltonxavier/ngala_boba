import { colors } from "../../../theme/tokens";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { router, useLocalSearchParams } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createReviewSchema, type CreateReviewInput } from "@ngala/contracts";
import { AppBar, Banner, Body, DesignScreen, Page, PrimaryButton, Title, Icon } from "../../../shared/components/design";
import { ErrorMessage, Input } from "../../../shared/ui";
import { errorMessage } from "../../../shared/utils/errors";
import { canReviewBooking } from "../../../shared/utils/bookings";
import { routeFor } from "../../../shared/constants/design/routes";
import { bookingsApi, reviewsApi } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";

const STARS = [1, 2, 3, 4, 5];

export default function ClientAvaliarServico() {
  const { bookingId } = useLocalSearchParams<{ bookingId?: string }>();
  const queryClient = useQueryClient();
  const booking = useApiQuery(["booking", bookingId], () => bookingsApi.get(bookingId!), { enabled: Boolean(bookingId) });
  const data = booking.data;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const available = Boolean(data && canReviewBooking(data.status, Boolean(data.review)));

  const {
    control,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<CreateReviewInput>({
    resolver: zodResolver(createReviewSchema),
    defaultValues: { bookingId: bookingId ?? "", rating: 5, comment: "" },
  });

  const rating = watch("rating");

  const onSubmit = async (values: CreateReviewInput) => {
    if (!bookingId || !data || !canReviewBooking(data.status, Boolean(data.review))) {
      setSubmitError("Só podes avaliar uma reserva concluída. Escreve pelo menos 5 caracteres.");
      return;
    }
    setLoading(true);
    setSubmitError(null);
    try {
      await reviewsApi.create({ bookingId, rating: values.rating, comment: values.comment.trim() });
      await queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
      await queryClient.invalidateQueries({ queryKey: ["providers"] });
      router.replace({ pathname: String(routeFor("C26")), params: { bookingId } });
    } catch (cause) {
      setSubmitError(errorMessage(cause, "Não foi possível publicar a avaliação."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <DesignScreen>
      <AppBar title="Avaliar serviço" back onBack={() => router.back()} />
      <Page>
        <Title>Como foi o teu cuidado?</Title>
        {booking.isLoading ? <View className="mt-4"><SkeletonList rows={3} /></View> : null}
        <ErrorMessage
          message={booking.error ? errorMessage(booking.error, "Não foi possível carregar a reserva.") : (!bookingId ? "A reserva não foi identificada." : null)}
          onRetry={() => void booking.refetch()}
        />
        <Body className="mt-2 text-muted">{data ? `${data.serviceName} · ${data.date}` : "Reserva seleccionada"}</Body>

        {data && !available ? (
          <Banner className="mt-4">
            {data.review
              ? "Esta reserva já foi avaliada."
              : "Só podes avaliar uma reserva concluída."}
          </Banner>
        ) : null}

        <View className="mt-6 flex-row justify-center gap-2">
          {STARS.map((star) => (
            <Pressable key={star} onPress={() => setValue("rating", star, { shouldValidate: true })} accessibilityRole="button" accessibilityLabel={`${star} estrelas`}>
              <Icon name="star" size={32} tint={star <= rating ? colors.primary : colors.muted} />
            </Pressable>
          ))}
        </View>
        {errors.rating?.message ? <Text className="mt-2 text-center text-[13px] text-error font-body">{errors.rating.message}</Text> : null}

        <Controller
          control={control}
          name="comment"
          render={({ field: { value, onChange } }) => (
            <Input
              className="mt-4"
              label="Comentário"
              value={value}
              onChangeText={onChange}
              placeholder="Conta como foi a experiência"
              multiline
              error={errors.comment?.message}
            />
          )}
        />
        <ErrorMessage message={submitError} />
        <PrimaryButton label={loading ? "A publicar…" : "Publicar avaliação"} className="mt-4" loading={loading} disabled={loading || !available} onPress={handleSubmit(onSubmit)} />
      </Page>
    </DesignScreen>
  );
}
