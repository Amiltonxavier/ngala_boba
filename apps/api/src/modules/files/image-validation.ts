import { Errors } from "../../common/errors";

export const ALLOWED_IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type AllowedImageMime = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];

const EXTENSIONS: Record<AllowedImageMime, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export interface UploadedImage {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

/** Reads the magic bytes instead of trusting the client-declared MIME type. */
export function sniffImageMime(buffer: Buffer): AllowedImageMime | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buffer.length >= png.length && png.every((byte, index) => buffer[index] === byte)) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

/**
 * Returns the verified MIME type and its canonical extension.
 * A declared type that does not match the file content is rejected.
 */
export function validateImage(file: UploadedImage): { mimeType: AllowedImageMime; extension: string } {
  if (!file.size || file.buffer.length === 0) {
    throw Errors.fileRequired();
  }
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype as AllowedImageMime)) {
    throw Errors.invalidFileType();
  }
  const detected = sniffImageMime(file.buffer);
  if (!detected || detected !== file.mimetype) {
    throw Errors.invalidFileType("O conteúdo do ficheiro não corresponde a uma imagem válida.");
  }
  return { mimeType: detected, extension: EXTENSIONS[detected] };
}
