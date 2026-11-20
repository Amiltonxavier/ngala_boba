import { apiRequest } from "../../shared/api/api-client";
import type { Session } from "../../shared/api/session";

export interface OtpRequestResult {
  sentTo: string;
  expiresAt: string;
  devCode?: string;
}

export function requestOtp(email: string): Promise<OtpRequestResult> {
  return apiRequest<OtpRequestResult>("/auth/otp/request", { method: "POST", body: { email } });
}

export function verifyOtp(email: string, code: string): Promise<Session> {
  return apiRequest<Session>("/auth/otp/verify", { method: "POST", body: { email, code } });
}
