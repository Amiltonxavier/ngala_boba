import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { FilesModule } from "../files/files.module";
import { ProvidersController } from "./providers.controller";
import { ProvidersService } from "./providers.service";
import { PricingModule } from "../pricing/pricing.module";
import { PricingService } from "../pricing/pricing.service";

@Module({
  imports: [CatalogModule, FilesModule, PricingModule],
  controllers: [ProvidersController],
  providers: [ProvidersService, PricingService],
  exports: [ProvidersService, PricingService],
})
export class ProvidersModule {}
