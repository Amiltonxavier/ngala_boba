import { Body, Controller, Get, Param, Patch, Post, Query, Inject } from "@nestjs/common";
import { createProviderSchema, submitVerificationSchema, CreateProviderInput } from "@ngala/contracts";
import { z } from "zod";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { ProvidersService } from "./providers.service";

const listProvidersQuery = z.object({
  q: z.string().optional(),
  categoryId: z.uuid().optional(),
  modality: z.enum(["salon", "home", "agreed"]).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(1).max(200).optional(),
});

const portfolioSchema = z.object({ imageUrl: z.url(), caption: z.string().min(2).max(200) });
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
  update(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(updateProviderSchema)) body: Partial<CreateProviderInput>,
  ) {
    return this.providers.update(user.id, id, body);
  }

  @Post(":id/portfolio")
  @Protected("provider")
  addPortfolio(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(portfolioSchema)) body: z.infer<typeof portfolioSchema>,
  ) {
    return this.providers.addPortfolio(user.id, id, body.imageUrl, body.caption);
  }

  @Post(":id/verification")
  @Protected("provider")
  submitVerification(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(submitVerificationSchema)) body: z.infer<typeof submitVerificationSchema>,
  ) {
    return this.providers.submitVerification(user.id, id, body);
  }
}
