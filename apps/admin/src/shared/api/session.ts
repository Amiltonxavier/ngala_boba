import { isRecord } from "../utils/type-guards";

export type Role = "customer" | "provider" | "organization_admin" | "admin";

export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  isVerified: boolean;
}

export interface Session {
  accessToken: string;
  expiresAt: string;
  user: SessionUser;
}

const SESSION_KEY = "ngala.admin.session";

function isRole(value: unknown): value is Role {
  return value === "customer" || value === "provider" || value === "organization_admin" || value === "admin";
}

export function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      !isRecord(parsed) ||
      typeof parsed.accessToken !== "string" ||
      typeof parsed.expiresAt !== "string" ||
      !isRecord(parsed.user)
    )
      return null;
    const user = parsed.user;
    if (
      typeof user.id !== "string" ||
      typeof user.fullName !== "string" ||
      typeof user.email !== "string" ||
      typeof user.isVerified !== "boolean" ||
      !isRole(user.role)
    )
      return null;
    return {
      accessToken: parsed.accessToken,
      expiresAt: parsed.expiresAt,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
    };
  } catch {
    return null;
  }
}

export function saveSession(session: Session): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}
