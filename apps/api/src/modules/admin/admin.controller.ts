import { Body, Controller, Get, Param, Patch, Post, Query, Inject } from "@nestjs/common";
import { z } from "zod";
import { updateCategorySchema, createCategorySchema, serviceRequestStatusSchema, bookingStatusSchema } from "@ngala/contracts";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { paginationQuerySchema } from "../../common/pagination";
import { UuidPipe } from "../../common/uuid.pipe";
import {
  AdminService,
  moderateServiceSchema,
  reviewVerificationSchema,
  updateRoleSchema,
} from "./admin.service";

const requestsQuery = paginationQuerySchema.extend({ status: serviceRequestStatusSchema.optional() });

const usersQuery = paginationQuerySchema.extend({
  q: z.string().trim().min(1).max(120).optional(),
  role: z.enum(["customer", "provider", "admin"]).optional(),
});

const servicesQuery = paginationQuerySchema.extend({
  q: z.string().trim().min(1).max(120).optional(),
  categoryId: z.uuid().optional(),
  status: z.enum(["active", "inactive", "all"]).optional(),
});

const bookingsQuery = paginationQuerySchema.extend({ status: bookingStatusSchema.optional() });

@Controller("admin")
@Protected("admin")
export class AdminController {
  constructor(@Inject(AdminService) private readonly admin: AdminService) {}

  @Get("overview")
  overview() {
    return this.admin.overview();
  }

  @Get("users")
  users(@Query(new ZodValidationPipe(usersQuery)) query: z.infer<typeof usersQuery>) {
    const { q, role, ...pagination } = query;
    return this.admin.users({ q, role }, pagination);
  }

  @Patch("users/:id/role")
  updateRole(
    @CurrentUser() actor: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(updateRoleSchema)) body: z.infer<typeof updateRoleSchema>,
  ) {
    return this.admin.updateRole(actor, id, body.role);
  }

  @Get("verifications/pending")
  pending(@Query(new ZodValidationPipe(paginationQuerySchema)) query: z.infer<typeof paginationQuerySchema>) {
    return this.admin.pendingVerifications(query);
  }

  @Get("verifications/:id")
  verification(@Param("id", UuidPipe) id: string) {
    return this.admin.verification(id);
  }

  @Post("verifications/:id/review")
  review(
    @CurrentUser() actor: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(reviewVerificationSchema)) body: z.infer<typeof reviewVerificationSchema>,
  ) {
    return this.admin.reviewVerification(actor, id, body.status, body.note);
  }

  @Get("bookings")
  bookings(@Query(new ZodValidationPipe(bookingsQuery)) query: z.infer<typeof bookingsQuery>) {
    const { status, ...pagination } = query;
    return this.admin.bookings({ status }, pagination);
  }

  @Get("requests")
  requests(@Query(new ZodValidationPipe(requestsQuery)) query: z.infer<typeof requestsQuery>) {
    const { status, ...pagination } = query;
    return this.admin.requests({ status }, pagination);
  }

  @Get("categories")
  categories(@Query(new ZodValidationPipe(paginationQuerySchema)) query: z.infer<typeof paginationQuerySchema>) {
    return this.admin.categories(query);
  }

  @Post("categories")
  createCategory(
    @CurrentUser() actor: AuthUser,
    @Body(new ZodValidationPipe(createCategorySchema)) body: z.infer<typeof createCategorySchema>,
  ) {
    return this.admin.createCategory(actor, body);
  }

  @Get("services")
  services(@Query(new ZodValidationPipe(servicesQuery)) query: z.infer<typeof servicesQuery>) {
    const { q, categoryId, status, ...pagination } = query;
    return this.admin.services({ q, categoryId, status }, pagination);
  }

  @Patch("categories/:id")
  updateCategory(
    @CurrentUser() actor: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(updateCategorySchema)) body: z.infer<typeof updateCategorySchema>,
  ) {
    return this.admin.updateCategory(actor, id, body);
  }

  @Patch("services/:id")
  moderateService(
    @CurrentUser() actor: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(moderateServiceSchema)) body: z.infer<typeof moderateServiceSchema>,
  ) {
    return this.admin.moderateService(actor, id, body.isActive);
  }

  @Get("reports/operations")
  operationsReport() {
    return this.admin.operationsReport();
  }

  @Get("audit")
  audit(@Query(new ZodValidationPipe(paginationQuerySchema)) query: z.infer<typeof paginationQuerySchema>) {
    return this.admin.audit(query);
  }
}
