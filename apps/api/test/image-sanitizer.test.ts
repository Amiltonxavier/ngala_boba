import { describe, expect, it } from "vitest";
import { stripImageMetadata } from "../src/modules/files/image-sanitizer";

function jpegSegment(marker: number, payload: Buffer): Buffer {
  const header = Buffer.from([0xff, marker, 0x00, 0x00]);
  header.writeUInt16BE(payload.length + 2, 2);
  return Buffer.concat([header, payload]);
}

function pngChunk(type: string, data: Buffer): Buffer {
  const header = Buffer.alloc(8);
  header.writeUInt32BE(data.length, 0);
  header.write(type, 4, "ascii");
  return Buffer.concat([header, data, Buffer.alloc(4)]);
}

function webpChunk(fourcc: string, data: Buffer): Buffer {
  const header = Buffer.alloc(8);
  header.write(fourcc, 0, "ascii");
  header.writeUInt32LE(data.length, 4);
  return Buffer.concat([header, data, data.length % 2 ? Buffer.alloc(1) : Buffer.alloc(0)]);
}

const jpegWithExif = Buffer.concat([
  Buffer.from([0xff, 0xd8]),
  jpegSegment(0xe0, Buffer.from("JFIF\0", "ascii")),
  jpegSegment(0xe1, Buffer.concat([Buffer.from("Exif\0\0", "ascii"), Buffer.from("GPSLatitude=Luanda")])),
  jpegSegment(0xda, Buffer.from([0x00, 0x00])),
  Buffer.from([0x12, 0x34, 0xff, 0xd9]),
]);

const pngWithExif = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  pngChunk("IHDR", Buffer.alloc(13)),
  pngChunk("eXIf", Buffer.from("GPSLatitude=Luanda")),
  pngChunk("IDAT", Buffer.from([1, 2, 3, 4])),
]);

const webpWithExif = (() => {
  const vp8x = Buffer.alloc(10);
  vp8x[0] = 0x0c; // EXIF + XMP flags
  const body = Buffer.concat([
    Buffer.from("WEBP", "ascii"),
    webpChunk("VP8X", vp8x),
    webpChunk("EXIF", Buffer.from("GPSLatitude=Luanda")),
    webpChunk("XMP ", Buffer.from("<x:xmpmeta>Luanda</x:xmpmeta>")),
    webpChunk("VP8 ", Buffer.from([1, 2, 3, 4])),
  ]);
  const header = Buffer.alloc(8);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
})();

describe("stripImageMetadata", () => {
  it("removes the EXIF segment from JPEG while keeping other segments and image data", () => {
    const clean = stripImageMetadata(jpegWithExif, "image/jpeg");
    expect(clean.toString("latin1")).not.toContain("Exif");
    expect(clean.toString("latin1")).not.toContain("GPSLatitude");
    expect(clean.toString("latin1")).toContain("JFIF");
    expect(clean.subarray(-4).equals(Buffer.from([0x12, 0x34, 0xff, 0xd9]))).toBe(true);
  });

  it("removes the eXIf chunk from PNG and keeps the image chunk", () => {
    const clean = stripImageMetadata(pngWithExif, "image/png");
    expect(clean.toString("latin1")).not.toContain("eXIf");
    expect(clean.toString("latin1")).not.toContain("GPSLatitude");
    expect(clean.toString("latin1")).toContain("IDAT");
  });

  it("removes EXIF/XMP chunks from WebP, clears VP8X flags and fixes the RIFF size", () => {
    const clean = stripImageMetadata(webpWithExif, "image/webp");
    expect(clean.toString("latin1")).not.toContain("EXIF");
    expect(clean.toString("latin1")).not.toContain("GPSLatitude");
    expect(clean.toString("latin1")).not.toContain("xmpmeta");
    expect(clean.toString("latin1")).toContain("VP8 ");
    expect(clean[20]).toBe(0);
    expect(clean.readUInt32LE(4)).toBe(clean.length - 8);
  });

  it("returns an unchanged buffer when there is no metadata to remove", () => {
    const plain = Buffer.concat([Buffer.from([0xff, 0xd8]), jpegSegment(0xda, Buffer.from([0, 0])), Buffer.from([0xff, 0xd9])]);
    expect(stripImageMetadata(plain, "image/jpeg")).toBe(plain);
  });

  it("rejects a malformed image instead of silently keeping its metadata", () => {
    expect(() => stripImageMetadata(Buffer.from([0xff, 0xd8, 0x00]), "image/jpeg")).toThrowError(
      expect.objectContaining({ code: "INVALID_FILE_TYPE" }),
    );
  });
});
