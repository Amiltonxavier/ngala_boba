import { useState } from "react";
import { View, Text } from "react-native";
import { router } from "expo-router";
import { PrimaryButton } from "./design";
import { useAuthActions } from "../../features/auth/hooks/useAuth";
import { useSessionStore } from "../../store/sessionStore";
import { showAlert } from "../utils/alert";
import { signedOutRoute } from "../utils/session";
import { confirmAction } from "../utils/confirm";

/**
 * The single sign-out control for every profile. It reuses the auth hook so
 * the server session is revoked, the token is cleared locally even when the
 * API is unreachable, and the query cache is discarded.
 */
export function SignOutButton({
  className = "",
  confirm = false,
}: {
  className?: string;
  /** Asks before signing out; used where the control sits at the end of the profile (T69). */
  confirm?: boolean;
}) {
  const { signOut } = useAuthActions();
  const email = useSessionStore((state) => state.user?.email);
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (signingOut) return;
    if (
      confirm &&
      !(await confirmAction("Terminar a sessão neste dispositivo?", {
        title: "Terminar sessão",
        confirmLabel: "Terminar sessão",
        destructive: false,
      }))
    ) {
      return;
    }
    setSigningOut(true);
    try {
      const { revoked } = await signOut();
      if (!revoked) {
        showAlert(
          "Sessão terminada neste dispositivo",
          "Não foi possível comunicar com o servidor para revogar a sessão. Verifica a ligação.",
        );
      }
      router.replace(signedOutRoute());
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <View className={className}>
      {email ? (
        <Text className="text-[13px] leading-[18px] text-muted">
          Sessão iniciada como {email}.
        </Text>
      ) : null}
      <PrimaryButton
        label={signingOut ? "A terminar sessão…" : "Terminar sessão"}
        className="mt-4"
        disabled={signingOut}
        onPress={handleSignOut}
      />
    </View>
  );
}
