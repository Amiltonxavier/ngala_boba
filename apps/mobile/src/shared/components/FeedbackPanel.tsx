import { View } from "react-native";
import { Body, Eyebrow, SecondaryButton, SuccessMark, Title } from "./design";
import { Button } from "../ui";

export type FeedbackVariant = "account-created" | "booking-confirmed" | "support-request-sent" | "request-published" | "success";

type FeedbackCopy = { eyebrow: string; title: string; message: string; primaryLabel: string; secondaryLabel?: string };

const feedbackCopy: Record<FeedbackVariant, FeedbackCopy> = {
  "account-created": {
    eyebrow: "REGISTO CONCLUÍDO",
    title: "A tua conta foi criada.",
    message: "Enviámos um código de verificação para o teu e-mail. Confirma-o para continuares.",
    primaryLabel: "Continuar para verificação",
    secondaryLabel: "Já tenho conta · Iniciar sessão",
  },
  "booking-confirmed": {
    eyebrow: "RESERVA CONFIRMADA",
    title: "Está marcado!",
    message: "O teu momento de cuidado está confirmado.",
    primaryLabel: "Ver a minha reserva",
    secondaryLabel: "Falar com o profissional",
  },
  "support-request-sent": {
    eyebrow: "MENSAGEM ENVIADA",
    title: "Recebemos a tua mensagem.",
    message: "A equipa de apoio vai responder através do teu e-mail.",
    primaryLabel: "Voltar ao início",
    secondaryLabel: "Ajuda e apoio",
  },
  "request-published": {
    eyebrow: "PEDIDO PUBLICADO",
    title: "O teu pedido já está no ar.",
    message: "Vamos avisar profissionais da tua zona. Podes comparar as propostas quando chegarem.",
    primaryLabel: "Ver os meus pedidos",
  },
  success: {
    eyebrow: "CONCLUÍDO",
    title: "Tudo certo.",
    message: "A alteração foi guardada com sucesso.",
    primaryLabel: "Continuar",
  },
};

export function FeedbackPanel({
  variant,
  onPrimaryPress,
  onSecondaryPress,
  showActions = true,
  primaryLabel,
  secondaryLabel,
}: {
  variant: FeedbackVariant;
  onPrimaryPress?: () => void;
  onSecondaryPress?: () => void;
  showActions?: boolean;
  primaryLabel?: string;
  secondaryLabel?: string;
}) {
  const copy = feedbackCopy[variant];
  return <>
    <View className="items-center" accessibilityLiveRegion="polite">
      <SuccessMark />
      <Eyebrow className="mt-5 text-center">{copy.eyebrow}</Eyebrow>
      <Title className="mt-2 text-center">{copy.title}</Title>
      <Body className="mt-3 text-center text-muted">{copy.message}</Body>
    </View>
    {showActions ? <View className="mt-6 gap-3">
      <Button title={primaryLabel ?? copy.primaryLabel} onPress={onPrimaryPress} />
      {copy.secondaryLabel && onSecondaryPress ? <SecondaryButton label={secondaryLabel ?? copy.secondaryLabel} onPress={onSecondaryPress} /> : null}
    </View> : null}
  </>;
}
