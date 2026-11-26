import { Body, Controller, Get, Param, Post, Query, Inject } from "@nestjs/common";
import { createReviewSchema, CreateReviewInput } from "@ngala/contracts";
import { z } from "zod";
import { paginationQuerySchema } from "../../common/pagination";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { UuidPipe } from "../../common/uuid.pipe";
import { ReviewsService } from "./reviews.service";

@Controller()
export class ReviewsController {
  constructor(@Inject(ReviewsService) private readonly reviews: ReviewsService) {}

  @Post("reviews")
  @Protected("customer")
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createReviewSchema)) body: CreateReviewInput,
  ) {
    return this.reviews.create(user, body);
  }

  @Get("providers/:id/reviews")
  list(
    @Param("id", UuidPipe) providerId: string,
    @Query(new ZodValidationPipe(paginationQuerySchema)) query: z.infer<typeof paginationQuerySchema>,
  ) {
    return this.reviews.listForProvider(providerId, query);
  }
}
