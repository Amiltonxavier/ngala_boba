import { Controller, Get, Param, Query, Inject } from "@nestjs/common";
import { GeographyService } from "./geography.service";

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

  @Get(":id")
  get(@Param("id") id: string) {
    return this.geography.get(id);
  }
}
