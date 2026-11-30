import { PayloadTooLargeException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { AllExceptionsFilter } from "../src/common/all-exceptions.filter";
import { FilesService } from "../src/modules/files/files.service";
import { sniffImageMime, validateImage } from "../src/modules/files/image-validation";

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
const WEBP = Buffer.concat([Buffer.from("RIFF"), Buffer.from([0x20, 0x00, 0x00, 0x00]), Buffer.from("WEBPVP8 ")]);

describe("image validation", () => {
  it("detects the supported formats from magic bytes", () => {
    expect(sniffImageMime(PNG)).toBe("image/png");
    expect(sniffImageMime(JPEG)).toBe("image/jpeg");
    expect(sniffImageMime(WEBP)).toBe("image/webp");
    expect(sniffImageMime(Buffer.from("not an image"))).toBeNull();
  });

  it("rejects a declared MIME type that does not match the content", () => {
    expect(() =>
      validateImage({ originalname: "a.png", mimetype: "image/png", size: JPEG.length, buffer: JPEG }),
    ).toThrowError(expect.objectContaining({ code: "INVALID_FILE_TYPE", status: 415 }));
  });

  it("rejects unsupported types and empty files", () => {
    expect(() =>
      validateImage({ originalname: "a.gif", mimetype: "image/gif", size: 10, buffer: Buffer.from("GIF89a") }),
    ).toThrowError(expect.objectContaining({ code: "INVALID_FILE_TYPE" }));

    expect(() =>
      validateImage({ originalname: "a.png", mimetype: "image/png", size: 0, buffer: Buffer.alloc(0) }),
    ).toThrowError(expect.objectContaining({ code: "FILE_REQUIRED" }));
  });
});

describe("FilesService", () => {
  function build() {
    const rows: Array<Record<string, unknown>> = [];
    const prisma = {
      file: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          const row = { id: "file-1", ...data };
          rows.push(row);
          return row;
        }),
        findFirst: vi.fn(async ({ where }: { where: { url: string } }) => {
          return rows.find((row) => row.url === where.url) ?? null;
        }),
      },
    };
    const storage = {
      driver: "local" as const,
      put: vi.fn(async (key: string) => `http://localhost:3000/uploads/${key}`),
      remove: vi.fn(async () => undefined),
    };
    const service = new FilesService(prisma as never, storage);
    return { service, prisma, storage };
  }

  it("stores the image and records the uploader", async () => {
    const { service, prisma, storage } = build();
    const result = await service.upload("user-a", {
      originalname: "photo.png",
      mimetype: "image/png",
      size: PNG.length,
      buffer: PNG,
    });

    expect(result).toMatchObject({ id: "file-1", mimeType: "image/png", sizeBytes: PNG.length });
    expect(result.url).toMatch(/^http:\/\/localhost:3000\/uploads\/files\/\d{4}\/\d{2}\/[\w-]+\.png$/);
    expect(storage.put).toHaveBeenCalledWith(expect.stringMatching(/\.png$/), PNG, "image/png");
    expect(prisma.file.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ uploadedBy: "user-a", mimeType: "image/png", sizeBytes: PNG.length }),
    });
  });

  it("strips metadata before storing a request reference and records it", async () => {
    const { service, prisma, storage } = build();
    const exif = Buffer.concat([
      Buffer.from([0xff, 0xd8]),
      Buffer.from([0xff, 0xe1, 0x00, 0x0c]),
      Buffer.from("Exif\0\0GPS!", "ascii"),
      Buffer.from([0xff, 0xda, 0x00, 0x04, 0x00, 0x00, 0xff, 0xd9]),
    ]);

    await service.upload(
      "user-a",
      { originalname: "a.jpg", mimetype: "image/jpeg", size: exif.length, buffer: exif },
      { stripMetadata: true },
    );

    const stored = (storage.put.mock.calls[0] as unknown as [string, Buffer, string])[1]!;
    expect(stored.toString("latin1")).not.toContain("Exif");
    expect(stored.toString("latin1")).not.toContain("GPS");
    expect(prisma.file.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ metadataStripped: true, sizeBytes: stored.length }),
    });
  });

  it("removes the stored object when the database write fails", async () => {
    const { service, prisma, storage } = build();
    prisma.file.create.mockRejectedValueOnce(new Error("db down"));

    await expect(
      service.upload("user-a", { originalname: "a.png", mimetype: "image/png", size: PNG.length, buffer: PNG }),
    ).rejects.toThrow("db down");
    expect(storage.remove).toHaveBeenCalledWith(expect.stringMatching(/\.png$/));
  });

  it("only accepts URLs uploaded by the same user", async () => {
    const { service } = build();
    const uploaded = await service.upload("user-a", {
      originalname: "a.png",
      mimetype: "image/png",
      size: PNG.length,
      buffer: PNG,
    });

    await expect(service.assertOwnedUrl("user-a", uploaded.url)).resolves.toMatchObject({ id: "file-1" });
    await expect(service.assertOwnedUrl("user-b", uploaded.url)).rejects.toMatchObject({
      code: "FILE_NOT_OWNED",
      status: 403,
    });
    await expect(service.assertOwnedUrl("user-a", "https://cdn.example/other.png")).rejects.toMatchObject({
      code: "INVALID_FILE_URL",
    });
  });

  it("only accepts request references uploaded with metadata stripping", async () => {
    const { service } = build();
    const plain = await service.upload("user-a", {
      originalname: "a.png",
      mimetype: "image/png",
      size: PNG.length,
      buffer: PNG,
    });
    const stripped = await service.upload(
      "user-a",
      { originalname: "b.jpg", mimetype: "image/jpeg", size: 4, buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) },
      { stripMetadata: true },
    );

    await expect(service.assertRequestImage("user-a", plain.url)).rejects.toMatchObject({
      code: "IMAGE_METADATA_MISSING",
      status: 400,
    });
    await expect(service.assertRequestImage("user-a", stripped.url)).resolves.toMatchObject({
      metadataStripped: true,
    });
  });
});

describe("AllExceptionsFilter with multer limits", () => {
  function responseHost() {
    const json = vi.fn();
    const status = vi.fn().mockReturnValue({ json });
    const host = {
      switchToHttp: () => ({
        getResponse: () => ({ status, json }),
        getRequest: () => ({ method: "POST", url: "/api/v1/files" }),
      }),
    };
    return { host: host as never, status, json };
  }

  it("maps an oversized upload to FILE_TOO_LARGE", () => {
    const { host, status, json } = responseHost();
    const exception = new PayloadTooLargeException("File too large", {
      cause: Object.assign(new Error("File too large"), { code: "LIMIT_FILE_SIZE" }),
    });
    new AllExceptionsFilter().catch(exception, host);

    expect(status).toHaveBeenCalledWith(413);
    expect(json.mock.calls[0][0].error.code).toBe("FILE_TOO_LARGE");
  });
});
