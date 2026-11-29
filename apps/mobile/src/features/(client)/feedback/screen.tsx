import { router, useLocalSearchParams } from "expo-router";
import { AppBar, DesignScreen, Page } from "../../../shared/components/design";
import { FeedbackPanel, type FeedbackVariant } from "../../../shared/components/FeedbackPanel";
import { routeFor } from "../../../shared/constants/design/routes";
import { useAuthFlowStore } from "../../auth/store/authFlowStore";

const variants: FeedbackVariant[] = ["account-created", "booking-confirmed", "support-request-sent", "request-published", "success"];

export default function ClientFeedbackScreen() {
  const params = useLocalSearchParams<{ variant?: string; next?: string }>();
  const variant = variants.includes(params.variant as FeedbackVariant) ? params.variant as FeedbackVariant : "success";
  const next = typeof params.next === "string" ? params.next : undefined;
  const nextParams = next ? { next } : {};
  const goToPrimary = () => {
    if (variant === "account-created") {
      router.replace(useAuthFlowStore.getState().pendingEmail
        ? { pathname: String(routeFor("C05")), params: nextParams }
        : { pathname: String(routeFor("C03")), params: nextParams });
    } else if (variant === "booking-confirmed") {
      router.replace(routeFor("C26"));
    } else if (variant === "support-request-sent") {
      router.replace(routeFor("C07"));
    } else if (variant === "request-published") {
      router.replace(routeFor("C22"));
    } else {
      router.back();
    }
  };
  const goToSecondary = () => {
    if (variant === "account-created") {
      useAuthFlowStore.getState().clearChallenge();
      router.replace({ pathname: String(routeFor("C03")), params: nextParams });
    } else if (variant === "booking-confirmed") {
      router.replace(routeFor("C25"));
    } else {
      router.replace(routeFor("C07"));
    }
  };

  return <DesignScreen>
    <AppBar title="Confirmação" />
    <Page className="pt-10">
      <FeedbackPanel variant={variant} onPrimaryPress={goToPrimary} onSecondaryPress={goToSecondary} />
    </Page>
  </DesignScreen>;
}
