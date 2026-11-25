import { create } from "zustand";

type AuthFlowState = {
  pendingEmail: string | null;
  devCode: string | null;
  otpRequestError: string | null;
  setChallenge: (email: string, devCode?: string | null, otpRequestError?: string | null) => void;
  clearChallenge: () => void;
};

export const useAuthFlowStore = create<AuthFlowState>((set) => ({
  pendingEmail: null,
  devCode: null,
  otpRequestError: null,
  setChallenge: (pendingEmail, devCode = null, otpRequestError = null) =>
    set({ pendingEmail, devCode, otpRequestError }),
  clearChallenge: () => set({ pendingEmail: null, devCode: null, otpRequestError: null }),
}));
