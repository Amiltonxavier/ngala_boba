import { Controller, Inject, Post, Query, UploadedFile, UseInterceptors } from "@nestjs/common";
import { z } from "zod";
import { FileInterceptor } from "@nestjs/platform-express";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { Protected } from "../../common/roles.decorator";
import { env } from "../../config/env";
import { FilesService } from "./files.service";
import { UploadedImage } from "./image-validation";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";

const uploadQuerySchema = z.object({
  purpose: z.enum(["request_reference"]).optional(),
});

@Controller("files")
export class FilesController {
  constructor(@Inject(FilesService) private readonly files: FilesService) {}

  @Post()
  @Protected("customer", "provider", "admin")
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: env.STORAGE_MAX_BYTES, files: 1 },
    }),
  )
  upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file?: UploadedImage,
    @Query(new ZodValidationPipe(uploadQuerySchema)) query: z.infer<typeof uploadQuerySchema> = {},
  ) {
    return this.files.upload(user.id, file, {
      stripMetadata: query.purpose === "request_reference",
    });
  }
}
