import { describe, expect, it } from "vitest";
import type { ExecutionContext } from "@nestjs/common";
import { ROLES_KEY, RolesGuard } from "../src/common/roles.decorator";

describe("RolesGuard", () => {
  it("enforces roles declared on a controller class", () => {
    class AdminController {}
    const handler = () => undefined;
    Reflect.defineMetadata(ROLES_KEY, ["admin"], AdminController);
    const guard = new RolesGuard();
    const context = (role: string) => ({
      getHandler: () => handler,
      getClass: () => AdminController,
      switchToHttp: () => ({ getRequest: () => ({ authUser: { role } }) }),
    }) as unknown as ExecutionContext;

    expect(() => guard.canActivate(context("customer"))).toThrow(/permissão/);
    expect(guard.canActivate(context("admin"))).toBe(true);
  });
});
