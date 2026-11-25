import { Body, Controller, Get, Param, Patch, Post, Inject } from "@nestjs/common";
import { z } from "zod";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import {
  AdminService,
  reviewVerificationSchema,
  updateRoleSchema,
} from "./admin.service";

@Controller("admin")
@Protected("admin")
export class AdminController {
  constructor(@Inject(AdminService) private readonly admin: AdminService) {}

  @Get("overview")
  overview() {
    return this.admin.overview();
  }

  @Get("users")
  users() {
    return this.admin.users();
  }

  @Patch("users/:id/role")
  updateRole(
    @CurrentUser() actor: AuthUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateRoleSchema)) body: z.infer<typeof updateRoleSchema>,
  ) {
    return this.admin.updateRole(actor, id, body.role);
  }

  @Get("verifications/pending")
  pending() {
    return this.admin.pendingVerifications();
  }

  @Post("verifications/:id/review")
  review(
    @CurrentUser() actor: AuthUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(reviewVerificationSchema)) body: z.infer<typeof reviewVerificationSchema>,
  ) {
    return this.admin.reviewVerification(actor, id, body.status, body.note);
  }

  @Get("bookings")
  bookings() {
    return this.admin.bookings();
  }

  @Get("audit")
  audit() {
    return this.admin.audit();
  }

}
