import { CanActivate, ExecutionContext, Injectable, Inject } from "@nestjs/common";
import { Request } from "express";
import { createHash } from "node:crypto";
import jwt from "jsonwebtoken";
import { PrismaService } from "../prisma/prisma.service";
import { env } from "../config/env";
import { AppError } from "./errors";
const ALLOW_UNVERIFIED_KEY = "allow-unverified";

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  isVerified: boolean;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError("UNAUTHORIZED", "É necessário iniciar sessão.", 401);
    }

    const token = header.slice(7);
    let payload: { sub?: string };
    try {
      payload = jwt.verify(token, env.JWT_SECRET) as { sub?: string };
    } catch {
      throw new AppError("UNAUTHORIZED", "Sessão inválida ou expirada.", 401);
    }

    const session = await this.prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });
    if (!session || session.expiresAt < new Date() || session.user.id !== payload.sub) {
      throw new AppError("UNAUTHORIZED", "Sessão inválida ou expirada.", 401);
    }
    if (!session.user.isVerified && !Reflect.getMetadata(ALLOW_UNVERIFIED_KEY, context.getHandler())) {
      throw new AppError("EMAIL_NOT_VERIFIED", "Confirma o teu e-mail para continuar.", 403);
    }

    request.authUser = {
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.fullName,
      role: session.user.role,
      isVerified: session.user.isVerified,
    };
    return true;
  }
}

/**
 * Populates `request.authUser` when a valid session is present and otherwise
 * lets the request through as anonymous. Used by public endpoints that widen
 * their payload for signed-in accounts (e.g. the provider contact phone).
 */
@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const header = request.headers.authorization;
    if (!header?.startsWith("Bearer ")) return true;

    const token = header.slice(7);
    try {
      const payload = jwt.verify(token, env.JWT_SECRET) as { sub?: string };
      const session = await this.prisma.session.findUnique({
        where: { tokenHash: hashToken(token) },
        include: { user: true },
      });
      if (!session || session.expiresAt < new Date() || session.user.id !== payload.sub) return true;
      request.authUser = {
        id: session.user.id,
        email: session.user.email,
        fullName: session.user.fullName,
        role: session.user.role,
        isVerified: session.user.isVerified,
      };
    } catch {
      // An invalid/expired token stays anonymous; protected routes still 401.
    }
    return true;
  }
}
