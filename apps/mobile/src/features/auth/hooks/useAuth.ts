import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RegisterInput, RequestOtpInput, VerifyOtpInput } from "@ngala/contracts";
import { authService } from "../services/authService";
import { useSessionStore } from "../../../store/sessionStore";

export function useCurrentUser() {
  const token = useSessionStore((state) => state.accessToken);
  return useQuery({ queryKey: ["auth", "me"], queryFn: authService.me, enabled: Boolean(token) });
}

export function useAuthActions() {
  const queryClient = useQueryClient();
  const register = useMutation({ mutationFn: (input: RegisterInput) => authService.register(input), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["auth"] }) });
  const requestOtp = useMutation({ mutationFn: (input: RequestOtpInput) => authService.requestOtp(input) });
  const verifyOtp = useMutation({ mutationFn: (input: VerifyOtpInput) => authService.verifyOtp(input), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["auth"] }) });
  const signOut = async () => {
    const result = await authService.signOut();
    queryClient.clear();
    return result;
  };
  const refreshSession = async () => { await authService.refreshSession(); await queryClient.invalidateQueries({ queryKey: ["auth"] }); };
  return { register, requestOtp, verifyOtp, signOut, refreshSession };
}
