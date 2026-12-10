import { Body, Controller, Get, Param, Patch, Post, Query, Inject } from "@nestjs/common";
import { createCategorySchema, createServiceSchema, updateServiceSchema } from "@ngala/contracts";
import { z } from "zod";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { paginationQuerySchema } from "../../common/pagination";
import { UuidPipe } from "../../common/uuid.pipe";
import { CatalogService } from "./catalog.service";

const listServicesQuery = z
  .object({
    q: z.string().trim().min(1).max(120).optional(),
    categoryId: z.uuid().optional(),
    providerId: z.uuid().optional(),
    city: z.string().trim().min(2).max(80).optional(),
    neighborhood: z.string().trim().min(2).max(80).optional(),
    latitude: z.coerce.number().min(-90).max(90).optional(),
    longitude: z.coerce.number().min(-180).max(180).optional(),
    radiusKm: z.coerce.number().min(1).max(200).optional(),
    modality: z.literal("salon").optional(),
    serviceMode: z.enum(["ESTABLISHMENT", "DOMICILE", "BOTH"]).optional(),
  })
  .extend(paginationQuerySchema.shape);

@Controller()
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @Get("categories")
  listCategories() {
    return this.catalog.listCategories();
  }

  @Post("categories")
  @Protected("admin")
  createCategory(@Body(new ZodValidationPipe(createCategorySchema)) body: z.infer<typeof createCategorySchema>) {
    return this.catalog.createCategory(body);
  }

  @Get("services")
  listServices(@Query(new ZodValidationPipe(listServicesQuery)) query: z.infer<typeof listServicesQuery>) {
    const { limit, cursor, ...filters } = query;
    return this.catalog.listServices(filters, { limit, cursor });
  }

  @Get("services/:id")
  getService(@Param("id", UuidPipe) id: string) {
    return this.catalog.getService(id);
  }

  @Post("services/:id/quote")
  @Post("services/:id/cotacao")
  quoteService(
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(z.object({
      modality: z.string(),
      latitude: z.coerce.number().min(-90).max(90).optional(),
      longitude: z.coerce.number().min(-180).max(180).optional(),
    }))) body: { modality: string; latitude?: number; longitude?: number },
  ) {
    return this.catalog.quoteService(id, body);
  }

  @Post("services")
  @Protected("provider")
  createService(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createServiceSchema)) body: z.infer<typeof createServiceSchema>,
  ) {
    return this.catalog.createService(user.id, body);
  }

  @Patch("services/:id")
  @Protected("provider")
  updateService(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(updateServiceSchema)) body: z.infer<typeof updateServiceSchema>,
  ) {
    return this.catalog.updateService(user.id, id, body);
  }
}
