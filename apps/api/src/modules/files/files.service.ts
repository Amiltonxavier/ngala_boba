import { randomUUID } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { Errors } from "../../common/errors";
import { validateImage, UploadedImage } from "./image-validation";
import { stripImageMetadata } from "./image-sanitizer";
import { STORAGE_DRIVER, StorageDriver } from "./storage/storage";

export interface UploadedFileResponse {
  id: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

function storageKey(extension: string, now = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `files/${year}/${month}/${randomUUID()}.${extension}`;
}

@Injectable()
export class FilesService {
  private readonly logger = new Logger(FilesService.name);

  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(STORAGE_DRIVER) private readonly storage: StorageDriver,
  ) {}

  async upload(
    userId: string,
    file: UploadedImage | undefined,
    options: { stripMetadata?: boolean } = {},
  ): Promise<UploadedFileResponse> {
    if (!file) throw Errors.fileRequired();
    const { mimeType, extension } = validateImage(file);
    const body = options.stripMetadata ? stripImageMetadata(file.buffer, mimeType) : file.buffer;
    const key = storageKey(extension);

    const url = await this.storage.put(key, body, mimeType);
    try {
      const record = await this.prisma.file.create({
        data: {
          key,
          url,
          mimeType,
          sizeBytes: body.length,
          uploadedBy: userId,
          metadataStripped: options.stripMetadata ?? false,
        },
      });
      return {
        id: record.id,
        url: record.url,
        mimeType: record.mimeType,
        sizeBytes: record.sizeBytes,
      };
    } catch (error) {
      await this.storage.remove(key).catch((cleanupError: unknown) => {
        this.logger.warn(`Falha ao remover ${key} após erro de persistência`, cleanupError as Error);
      });
      throw error;
    }
  }

  /**
   * Ensures a URL handed to profile/portfolio/verification belongs to the
   * uploader. Later tasks call this before persisting the association.
   */
  async assertOwnedUrl(userId: string, url: string) {
    const file = await this.prisma.file.findFirst({ where: { url } });
    if (!file) throw Errors.invalidFileUrl();
    if (file.uploadedBy !== userId) throw Errors.fileNotOwned();
    return file;
  }

  /** Request references must have been uploaded through the metadata-stripping flow. */
  async assertRequestImage(userId: string, url: string) {
    const file = await this.assertOwnedUrl(userId, url);
    if (!file.metadataStripped) throw Errors.imageMetadataMissing();
    return file;
  }
}
