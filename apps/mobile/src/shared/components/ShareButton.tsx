import { useState } from "react";
import { ActivityIndicator, Linking, Share, Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { GhostButton, SecondaryButton } from "./design";
import { sharesApi, type ShareKind } from "../../services";
import { useApiQuery } from "../hooks/useApiQuery";
import { showAlert } from "../utils/alert";
import { confirmAction } from "../utils/confirm";
import { errorMessage } from "../utils/errors";
import { buildShareText, shareExpiryLabel, whatsappShareUrl } from "../utils/sharing";

/**
 * Creates an opaque public link, opens WhatsApp and lets the owner revoke the
 * links of this profile/request. If WhatsApp or the system share sheet cannot
 * open, the link stays visible on screen so it can still be copied.
 */
export function ShareButton({
  kind,
  targetId,
  title,
  canManage = false,
  className = "",
}: {
  kind: ShareKind;
  targetId: string;
  title: string;
  canManage?: boolean;
  className?: string;
}) {
  const queryClient = useQueryClient();
  const [sharing, setSharing] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const links = useApiQuery(["shares", kind, targetId], () => sharesApi.list(kind, targetId), {
    enabled: canManage,
  });
  const queryKey = ["shares", kind, targetId];

  const handleShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const link = await sharesApi.create({ kind, targetId });
      void queryClient.invalidateQueries({ queryKey });
      const text = buildShareText({ kind, title, url: link.url });
      try {
        await Linking.openURL(whatsappShareUrl(text));
        setFallbackUrl(null);
      } catch {
        try {
          await Share.share({ message: text });
          setFallbackUrl(null);
        } catch {
          setFallbackUrl(link.url);
          showAlert(
            "Link pronto",
            "Não foi possível abrir o WhatsApp nem a partilha do sistema. Copia o link que aparece no ecrã.",
          );
        }
      }
    } catch (error) {
      showAlert("Não foi possível partilhar", errorMessage(error, "Tenta novamente dentro de instantes."));
    } finally {
      setSharing(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (revoking) return;
    const confirmed = await confirmAction("Revogar este link de partilha? Quem o tiver deixa de conseguir abri-lo.");
    if (!confirmed) return;
    setRevoking(id);
    try {
      await sharesApi.revoke(id);
      void queryClient.invalidateQueries({ queryKey });
    } catch (error) {
      showAlert("Não foi possível revogar", errorMessage(error, "Tenta novamente dentro de instantes."));
    } finally {
      setRevoking(null);
    }
  };

  return (
    <View className={className}>
      <SecondaryButton
        label={sharing ? "A preparar link…" : "Partilhar no WhatsApp"}
        disabled={sharing}
        onPress={handleShare}
      />
      {fallbackUrl ? (
        <View className="mt-3 rounded-2xl bg-tile p-4">
          <Text className="text-[13px] font-body-semibold text-primary">Copia o link para partilhar:</Text>
          <Text selectable className="mt-2 text-[13px] text-muted font-body">
            {fallbackUrl}
          </Text>
        </View>
      ) : null}

      {canManage ? (
        <View className="mt-4">
          <Text className="text-[12px] font-body-bold uppercase tracking-[0.5px] text-muted">Links activos</Text>
          {links.isLoading ? <ActivityIndicator className="mt-3" /> : null}
          {links.error ? (
            <View className="mt-2">
              <Text className="text-[13px] text-error font-body">
                {errorMessage(links.error, "Não foi possível carregar os links.")}
              </Text>
              <GhostButton label="Tentar novamente" onPress={() => void links.refetch()} />
            </View>
          ) : null}
          {!links.isLoading && !links.error && links.data?.length === 0 ? (
            <Text className="mt-2 text-[13px] text-muted font-body">Ainda não partilhaste este conteúdo.</Text>
          ) : null}
          {links.data?.map((link) => (
            <View
              key={link.id}
              className="mt-2 flex-row items-center justify-between rounded-2xl bg-tile px-4 py-3"
            >
              <Text className="mr-3 flex-1 text-[13px] text-muted font-body">
                Válido até {shareExpiryLabel(link.expiresAt)}
              </Text>
              <GhostButton
                label={revoking === link.id ? "A revogar…" : "Revogar"}
                onPress={() => void handleRevoke(link.id)}
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
