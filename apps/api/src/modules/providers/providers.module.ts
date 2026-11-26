import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { FilesModule } from "../files/files.module";
import { ProvidersController } from "./providers.controller";
import { ProvidersService } from "./providers.service";

@Module({
  imports: [CatalogModule, FilesModule],
  controllers: [ProvidersController],
  providers: [ProvidersService],
  exports: [ProvidersService],
})
export class ProvidersModule {}
