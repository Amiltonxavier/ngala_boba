import { CanActivate, ExecutionContext, Injectable, SetMetadata, UseGuards, applyDecorators } from "@nestjs/common";
import { Request } from "express";
import { AuthGuard } from "./auth.guard";
import { AppError } from "./errors";

export const ROLES_KEY = "roles";
export const ALLOW_UNVERIFIED_KEY = "allow-unverified";
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
export const AllowUnverified = () => SetMetadata(ALLOW_UNVERIFIED_KEY, true);

@Injectable()
export class RolesGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const required = (
      Reflect.getMetadata(ROLES_KEY, context.getHandler()) ??
      Reflect.getMetadata(ROLES_KEY, context.getClass()) ??
      []
    ) as string[];
    if (required.length === 0) return true;
    const request = context.switchToHttp().getRequest<Request>();
    if (!request.authUser || !required.includes(request.authUser.role)) {
      throw new AppError("FORBIDDEN", "Não tens permissão para realizar esta operação.", 403);
    }
    return true;
  }
}

export function Protected(...roles: string[]) {
  return applyDecorators(UseGuards(AuthGuard, RolesGuard), Roles(...roles));
}
