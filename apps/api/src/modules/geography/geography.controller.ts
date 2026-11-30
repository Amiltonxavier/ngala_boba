import { Controller, Get, Param, Query, Inject } from "@nestjs/common";
import { z } from "zod";
import { UuidPipe } from "../../common/uuid.pipe";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { GeographyService } from "./geography.service";

const reverseQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
});

@Controller("geography")
export class GeographyController {
  constructor(@Inject(GeographyService) private readonly geography: GeographyService) {}

  @Get()
  list(
    @Query("type") type?: string,
    @Query("parentId") parentId?: string,
  ) {
    return this.geography.list(type, parentId);
  }

  @Get("reverse")
  reverse(@Query(new ZodValidationPipe(reverseQuerySchema)) query: z.infer<typeof reverseQuerySchema>) {
    return this.geography.reverse(query.latitude, query.longitude);
  }

  @Get(":id")
  get(@Param("id", UuidPipe) id: string) {
    return this.geography.get(id);
  }
}
