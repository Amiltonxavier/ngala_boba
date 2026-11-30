import type { RegisterInput, RequestOtpInput, Session, UpdateProfileInput, VerifyOtpInput } from "@ngala/contracts";
import { request } from "../../../core/network/httpClient";
import type { CurrentUser } from "../../../services/types";
import { useSessionStore } from "../../../store/sessionStore";

export const authService = {
  register: async (input: RegisterInput) => {
    return request<{ sentTo: string; expiresAt: string; devCode?: string }>("/auth/register", { method: "POST", body: input });
  },
  requestOtp: (input: RequestOtpInput) => request<{ sentTo: string; expiresAt: string; devCode?: string }>("/auth/otp/request", { method: "POST", body: input }),
  verifyOtp: async (input: VerifyOtpInput) => {
    const session = await request<Session>("/auth/otp/verify", { method: "POST", body: input });
    await useSessionStore.getState().setSession(session);
    return session;
  },
  me: () => request<CurrentUser>("/auth/me"),
  refreshSession: async () => {
    const profile = await authService.me();
    const { id, fullName, email, role, isVerified, providerIsVerified, city, neighborhood } = profile;
    await useSessionStore.getState().updateUser({
      id,
      fullName,
      email,
      role,
      isVerified,
      providerIsVerified,
      city,
      neighborhood,
    });
    return profile;
  },
  updateProfile: (input: UpdateProfileInput) => request<CurrentUser>("/auth/me", { method: "PATCH", body: input }),
  signOut: async (): Promise<{ revoked: boolean }> => {
    let revoked = true;
    try { await request("/auth/logout", { method: "POST" }); }
    catch { /* Keep local sign-out available when the API cannot be reached. */ revoked = false; }
    finally { await useSessionStore.getState().clearSession(); }
    return { revoked };
  },
};
