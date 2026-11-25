import { Body, Controller, Get, Param, Patch, Post, Query, Inject } from "@nestjs/common";
import { createProviderSchema, CreateProviderInput } from "@ngala/contracts";
import { z } from "zod";
import { AllowUnverified, Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { ProvidersService } from "./providers.service";

const listProvidersQuery = z.object({
  q: z.string().optional(),
  categoryId: z.uuid().optional(),
  modality: z.literal("salon").optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(1).max(200).optional(),
});

const updateProviderSchema = createProviderSchema.partial();

@Controller("providers")
export class ProvidersController {
  constructor(@Inject(ProvidersService) private readonly providers: ProvidersService) {}

  @Get()
  list(@Query(new ZodValidationPipe(listProvidersQuery)) query: z.infer<typeof listProvidersQuery>) {
    return this.providers.list(query);
  }

  @Get(":id")
  get(@Param("id") id: string) {
    return this.providers.getById(id);
  }

  @Post()
  @Protected("customer", "provider")
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createProviderSchema)) body: CreateProviderInput,
  ) {
    return this.providers.create(user.id, body);
  }

  @Patch(":id")
  @Protected("provider", "admin")
  @AllowUnverified()
  update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateProviderSchema)) body: Partial<CreateProviderInput>,
  ) {
    return this.providers.update(user.id, id, body);
  }

}
