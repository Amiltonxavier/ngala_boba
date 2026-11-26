import { Module } from "@nestjs/common";
import { FilesController } from "./files.controller";
import { FilesService } from "./files.service";
import { createStorageDriver, STORAGE_DRIVER } from "./storage/storage";

@Module({
  controllers: [FilesController],
  providers: [
    FilesService,
    {
      provide: STORAGE_DRIVER,
      useFactory: createStorageDriver,
    },
  ],
  exports: [FilesService],
})
export class FilesModule {}
