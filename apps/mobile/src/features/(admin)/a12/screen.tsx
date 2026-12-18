import { useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";
import { SkeletonList } from "../../../shared/components/Skeleton";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateSupportTicketSchema, type UpdateSupportTicketInput } from "@ngala/contracts";
import {
  AppBar,
  Banner,
  Body,
  DesignField,
  DesignScreen,
  Page,
  PrimaryButton,
  RowLink,
  Segmented,
  Title,
} from "../../../shared/components/design";
import { ErrorMessage } from "../../../shared/ui";
import { routeFor } from "../../../shared/constants/design/routes";
import { adminApi, type AdminTicket } from "../../../services";
import { useApiQuery } from "../../../shared/hooks/useApiQuery";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../../shared/utils/errors";
import { ticketNeedsNote, ticketStatusLabel } from "../../../shared/utils/admin";

const DECISIONS = [
  { label: "Em revisão", status: "in_review" },
  { label: "Resolvida", status: "resolved" },
  { label: "Rejeitada", status: "rejected" },
] as const;
type DecisionStatus = (typeof DECISIONS)[number]["status"];

export default function AdminAnalisarDenuncia() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === "string" ? params.id : "";

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UpdateSupportTicketInput>({
    resolver: zodResolver(updateSupportTicketSchema),
    defaultValues: { status: "resolved", note: "" },
  });

  const status = watch("status") as DecisionStatus;
  const [submitError, setSubmitError] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const ticket = useApiQuery(["admin", "ticket", id], () => adminApi.ticket(id), { enabled: Boolean(id) });

  const mutation = useMutation({
    mutationFn: (values: UpdateSupportTicketInput) =>
      adminApi.updateTicket(id, {
        status: values.status,
        ...(values.note?.trim() ? { note: values.note.trim() } : {}),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "tickets"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "ticket", id] });
      router.replace({
        pathname: routeFor("A16") as string,
        params: { id, status, subject: ticket.data?.subject ?? "" },
      });
    },
  });

  const onSubmit = (values: UpdateSupportTicketInput) => {
    if (!id) {
      setSubmitError("Denúncia inválida.");
      return;
    }
    if (ticketNeedsNote(values.status as any) && (values.note?.trim().length ?? 0) < 3) {
      setSubmitError("Indica a fundamentação com pelo menos 3 caracteres.");
      return;
    }
    setSubmitError(null);
    mutation.mutate(values);
  };

  const error = submitError ?? (mutation.error ? errorMessage(mutation.error, "Não foi possível registar a decisão.") : null);

  return (
    <DesignScreen>
      <AppBar title="Analisar denúncia" back onBack={() => router.push(routeFor("A09"))} />
      <Page>
        {ticket.isLoading ? <View className="mt-4"><SkeletonList rows={3} /></View> : null}
        {ticket.error ? (
          <View className="mt-4">
            <ErrorMessage message={errorMessage(ticket.error, "Não foi possível carregar a denúncia.")} onRetry={() => void ticket.refetch()} />
          </View>
        ) : null}

        {ticket.data ? (
          <>
            <Title>{ticket.data.subject}</Title>
            <Body className="mt-2 text-muted">
              {ticket.data.user?.fullName ?? "Utilizador"} · {ticket.data.user?.email ?? "sem e-mail"}
            </Body>
            <Body className="mt-1 text-primary">{ticketStatusLabel(ticket.data.status)}</Body>

            <View className="mt-4">
              <RowLink title="Descrição da denúncia" subtitle={ticket.data.description} />
              <RowLink
                title="Recebida em"
                subtitle={new Date(ticket.data.createdAt).toLocaleDateString("pt-AO", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              />
              {ticket.data.resolutionNote ? (
                <RowLink title="Fundamentação registada" subtitle={ticket.data.resolutionNote} />
              ) : null}
            </View>

            <Text className="mt-4 mb-2 text-[13px] font-body-medium text-ink">Decisão de moderação</Text>
            <Segmented
              items={DECISIONS.map((decision) => decision.label)}
              active={DECISIONS.find((decision) => decision.status === status)?.label ?? "Resolvida"}
              onChange={(label) => {
                const decision = DECISIONS.find((item) => item.label === label);
                if (decision) setValue("status", decision.status as UpdateSupportTicketInput["status"]);
              }}
            />

            <Controller
              control={control}
              name="note"
              render={({ field: { value, onChange } }) => (
                <DesignField
                  className="mt-4"
                  label="Fundamentação interna"
                  placeholder="Descreve a decisão e o que foi comunicado às partes."
                  value={value ?? ""}
                  onChangeText={(v) => { onChange(v); setSubmitError(null); }}
                  error={errors.note?.message ?? submitError ?? undefined}
                />
              )}
            />

            <Banner className="mt-4">
              A decisão fica registada na auditoria. {ticketNeedsNote(status) ? "Resolução e rejeição exigem fundamentação." : "Em revisão mantém o caso aberto."}
            </Banner>

            <PrimaryButton
              label={mutation.isPending ? "A registar…" : "Confirmar decisão"}
              className="mt-4"
              onPress={handleSubmit(onSubmit)}
              disabled={mutation.isPending || !id}
            />
          </>
        ) : null}
      </Page>
    </DesignScreen>
  );
}
