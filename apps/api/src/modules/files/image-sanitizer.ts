import { Errors } from "../../common/errors";
import type { AllowedImageMime } from "./image-validation";

/**
 * Removes EXIF/XMP location metadata before an image is stored publicly.
 * JPEG orientation tags live in EXIF and are lost with the rest of the block;
 * request references are optional photos, so privacy wins over orientation.
 */
export function stripImageMetadata(buffer: Buffer, mimeType: AllowedImageMime): Buffer {
  switch (mimeType) {
    case "image/jpeg":
      return stripJpeg(buffer);
    case "image/png":
      return stripPng(buffer);
    case "image/webp":
      return stripWebp(buffer);
  }
}

function invalidImage(): never {
  throw Errors.invalidFileType("Não foi possível remover os metadados da imagem.");
}

function stripJpeg(buffer: Buffer): Buffer {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) invalidImage();

  const chunks: Buffer[] = [buffer.subarray(0, 2)];
  let offset = 2;
  let changed = false;

  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) invalidImage();
    const markerOffset = offset;
    while (offset < buffer.length && buffer[offset] === 0xff) offset += 1;
    if (offset >= buffer.length) invalidImage();
    const marker = buffer[offset]!;
    offset += 1;

    if (marker === 0xda || marker === 0xd9) {
      chunks.push(buffer.subarray(markerOffset));
      const result = Buffer.concat(chunks);
      return changed ? result : buffer;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      chunks.push(buffer.subarray(markerOffset, offset));
      continue;
    }
    if (offset + 2 > buffer.length) invalidImage();
    const length = buffer.readUInt16BE(offset);
    const end = offset + length;
    if (length < 2 || end > buffer.length) invalidImage();

    // APP1 carries EXIF and XMP; both can include GPS coordinates.
    if (marker === 0xe1) {
      changed = true;
    } else {
      chunks.push(buffer.subarray(markerOffset, end));
    }
    offset = end;
  }

  return changed ? Buffer.concat(chunks) : buffer;
}

function stripPng(buffer: Buffer): Buffer {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(signature)) invalidImage();

  const chunks: Buffer[] = [signature];
  let offset = 8;
  let changed = false;

  while (offset + 12 <= buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const end = offset + 12 + length;
    if (end > buffer.length) invalidImage();

    const text = buffer.toString("latin1", offset + 8, offset + 8 + length).toLowerCase();
    const privateText =
      (type === "tEXt" || type === "iTXt" || type === "zTXt") &&
      ["exif", "gps", "location", "xmp"].some((needle) => text.includes(needle));
    if (type === "eXIf" || privateText) {
      changed = true;
    } else {
      chunks.push(buffer.subarray(offset, end));
    }
    offset = end;
  }

  if (offset !== buffer.length) invalidImage();
  return changed ? Buffer.concat(chunks) : buffer;
}

function stripWebp(buffer: Buffer): Buffer {
  if (
    buffer.length < 12 ||
    buffer.toString("ascii", 0, 4) !== "RIFF" ||
    buffer.toString("ascii", 8, 12) !== "WEBP"
  ) {
    invalidImage();
  }

  const chunks: Buffer[] = [buffer.subarray(0, 12)];
  let offset = 12;
  let changed = false;

  while (offset + 8 <= buffer.length) {
    const fourcc = buffer.toString("ascii", offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const end = offset + 8 + size + (size % 2);
    if (end > buffer.length) invalidImage();

    if (fourcc === "EXIF" || fourcc === "XMP ") {
      changed = true;
    } else {
      const chunk = Buffer.from(buffer.subarray(offset, end));
      if (fourcc === "VP8X" && chunk.length > 8) {
        // Clear the EXIF (0x08) and XMP (0x04) flags in the VP8X header.
        chunk[8] = (chunk[8] ?? 0) & ~0x0c;
      }
      chunks.push(chunk);
    }
    offset = end;
  }

  if (offset !== buffer.length) invalidImage();
  if (!changed) return buffer;
  const result = Buffer.concat(chunks);
  result.writeUInt32LE(result.length - 8, 4);
  return result;
}
