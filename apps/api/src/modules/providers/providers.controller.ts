import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, Inject, Req, UseGuards } from "@nestjs/common";
import type { Request } from "express";
import {
  createProviderSchema,
  CreateProviderInput,
  providerContactRevealSchema,
  ProviderContactRevealInput,
  providerLocationInputSchema,
  ProviderLocationInput,
  providerLocationUpdateSchema,
  ProviderLocationUpdateInput,
  providerPortfolioInputSchema,
  ProviderPortfolioInput,
  providerPortfolioUpdateSchema,
  ProviderPortfolioUpdateInput,
  submitVerificationSchema,
  travelConfigSchema,
  TravelConfigInput,
} from "@ngala/contracts";
import { z } from "zod";
import { AllowUnverified, Protected } from "../../common/roles.decorator";
import { AuthUser, OptionalAuthGuard } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { paginationQuerySchema } from "../../common/pagination";
import { UuidPipe } from "../../common/uuid.pipe";
import { ProvidersService } from "./providers.service";
import { PricingService } from "../pricing/pricing.service";

const listProvidersQuery = z.object({
  q: z.string().trim().min(1).max(120).optional(),
  categoryId: z.uuid().optional(),
  city: z.string().trim().min(2).max(80).optional(),
  neighborhood: z.string().trim().min(2).max(80).optional(),
  modality: z.literal("salon").optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().min(1).max(200).optional(),
}).extend(paginationQuerySchema.shape);

const updateProviderSchema = createProviderSchema.partial();


@Controller("providers")
export class ProvidersController {
  private async requireProviderId(userId: string): Promise<string> {
    return this.providers.getProviderIdByUserId(userId);
  }
  constructor(
    @Inject(ProvidersService) private readonly providers: ProvidersService,
    @Inject(PricingService) private readonly pricing: PricingService,
  ) {}

  @Get("me/travel-config")
  @Get("me/config-deslocacao")
  @Protected("provider")
  getTravelConfig(@CurrentUser() user: AuthUser) {
    return this.requireProviderId(user.id).then((providerId) =>
      this.pricing.getTravelConfig(providerId).then((config) =>
        config ?? { suggested: this.pricing.suggestedTiers() },
      ),
    );
  }

  @Put("me/travel-config")
  @Put("me/config-deslocacao")
  @Protected("provider")
  async upsertTravelConfig(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(travelConfigSchema)) body: TravelConfigInput,
  ) {
    const providerId = await this.requireProviderId(user.id);
    return this.pricing.upsertTravelConfig(providerId, body);
  }

  @Get()
  list(@Query(new ZodValidationPipe(listProvidersQuery)) query: z.infer<typeof listProvidersQuery>) {
    const { limit, cursor, ...filters } = query;
    return this.providers.list(filters, { limit, cursor });
  }

  @Get(":id/verifications")
  @Protected("provider")
  listVerifications(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.providers.listVerifications(user.id, id);
  }

  @Post(":id/verifications")
  @Protected("provider")
  submitVerification(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(submitVerificationSchema)) body: z.infer<typeof submitVerificationSchema>,
  ) {
    return this.providers.submitVerification(user.id, id, body);
  }

  @Get(":id/services")
  @Protected("provider", "admin")
  listServices(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
  ) {
    return this.providers.listServices(user.id, user.role, id);
  }

  @Get(":id/portfolio")
  listPortfolio(
    @Param("id", UuidPipe) id: string,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: z.infer<typeof paginationQuerySchema>,
  ) {
    return this.providers.listPortfolio(id, query);
  }

  @Post(":id/portfolio")
  @Protected("provider")
  @AllowUnverified()
  addPortfolioItem(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(providerPortfolioInputSchema)) body: ProviderPortfolioInput,
  ) {
    return this.providers.addPortfolioItem(user.id, id, body);
  }

  @Patch(":id/portfolio/:itemId")
  @Protected("provider")
  @AllowUnverified()
  updatePortfolioItem(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Param("itemId", UuidPipe) itemId: string,
    @Body(new ZodValidationPipe(providerPortfolioUpdateSchema)) body: ProviderPortfolioUpdateInput,
  ) {
    return this.providers.updatePortfolioItem(user.id, id, itemId, body);
  }

  @Delete(":id/portfolio/:itemId")
  @Protected("provider")
  @AllowUnverified()
  removePortfolioItem(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Param("itemId", UuidPipe) itemId: string,
  ) {
    return this.providers.removePortfolioItem(user.id, id, itemId);
  }

  @Get(":id/locations")
  listLocations(
    @Param("id", UuidPipe) id: string,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: z.infer<typeof paginationQuerySchema>,
  ) {
    return this.providers.listLocations(id, query);
  }

  @Post(":id/locations")
  @Protected("provider")
  @AllowUnverified()
  addLocation(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(providerLocationInputSchema)) body: ProviderLocationInput,
  ) {
    return this.providers.addLocation(user.id, id, body);
  }

  @Patch(":id/locations/:locationId")
  @Protected("provider")
  @AllowUnverified()
  updateLocation(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Param("locationId", UuidPipe) locationId: string,
    @Body(new ZodValidationPipe(providerLocationUpdateSchema)) body: ProviderLocationUpdateInput,
  ) {
    return this.providers.updateLocation(user.id, id, locationId, body);
  }

  @Delete(":id/locations/:locationId")
  @Protected("provider")
  @AllowUnverified()
  removeLocation(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Param("locationId", UuidPipe) locationId: string,
  ) {
    return this.providers.removeLocation(user.id, id, locationId);
  }

  @Get(":id")
  @UseGuards(OptionalAuthGuard)
  get(@Param("id", UuidPipe) id: string, @Req() request: Request) {
    return this.providers.getById(id, false, request.authUser?.id);
  }

  @Post(":id/contact-revealed")
  @Protected("customer", "provider", "admin")
  revealContact(
    @CurrentUser() user: AuthUser,
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(providerContactRevealSchema)) body: ProviderContactRevealInput,
  ) {
    return this.providers.revealContact(user.id, id, body.channel);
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
    @Param("id", UuidPipe) id: string,
    @Body(new ZodValidationPipe(updateProviderSchema)) body: Partial<CreateProviderInput>,
  ) {
    return this.providers.update(user.id, user.role, id, body);
  }

}
