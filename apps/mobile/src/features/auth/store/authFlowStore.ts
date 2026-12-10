import { create } from "zustand";

type AuthFlowState = {
  pendingEmail: string | null;
  devCode: string | null;
  expiresAt: string | null;
  otpRequestError: string | null;
  setChallenge: (...args: any[]) => void;
  clearChallenge: () => void;
};

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value);
}

export const useAuthFlowStore = create<AuthFlowState>((set) => ({
  pendingEmail: null,
  devCode: null,
  expiresAt: null,
  otpRequestError: null,
  setChallenge: (email: string, ...rest: any[]) => {
    let devCode: string | null = null;
    let expiresAt: string | null = null;
    let otpRequestError: string | null = null;
    for (const arg of rest) {
      if (arg == null) continue;
      if (typeof arg === "string") {
        if (isIsoDate(arg)) expiresAt = arg;
        else if (/^\d{6}$/.test(arg)) devCode = arg;
        else otpRequestError = arg;
      }
    }
    set({ pendingEmail: email, devCode, expiresAt, otpRequestError });
  },
  clearChallenge: () => set({ pendingEmail: null, devCode: null, expiresAt: null, otpRequestError: null }),
}));