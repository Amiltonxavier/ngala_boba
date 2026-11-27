import type { RegisterInput, RequestOtpInput, Session, VerifyOtpInput } from "@ngala/contracts";
import { request } from "../../../core/network/httpClient";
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
  me: () => request<{ id: string; fullName: string; email: string; phone: string | null; role: Session["user"]["role"]; isVerified: boolean; city: string | null; neighborhood: string | null; providerId: string | null; createdAt: string }>("/auth/me"),
  refreshSession: async () => {
    const profile = await authService.me();
    const { id, fullName, email, role, isVerified } = profile;
    await useSessionStore.getState().updateUser({ id, fullName, email, role, isVerified });
    return profile;
  },
  updateProfile: (input: { fullName?: string; phone?: string; city?: string; neighborhood?: string; avatarUrl?: string }) => request("/auth/me", { method: "PATCH", body: input }),
  signOut: async () => {
    try { await request("/auth/logout", { method: "POST" }); }
    catch { /* Keep local sign-out available when the API cannot be reached. */ }
    finally { await useSessionStore.getState().clearSession(); }
  },
};
