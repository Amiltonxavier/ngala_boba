import { describe, expect, it } from "vitest";
import { buildUploadForm, nativeUploadPart, uploadFileName } from "./upload";

describe("uploadFileName", () => {
  it("keeps the picked file name", () => {
    expect(uploadFileName({ uri: "file:///tmp/a.jpg", name: "BI_frente.jpg" })).toBe("BI_frente.jpg");
  });

  it("falls back to the URI file name", () => {
    expect(uploadFileName({ uri: "file:///tmp/photo.png?cache=1", name: null })).toBe("photo.png");
  });

  it("invents an extension from the MIME type", () => {
    expect(uploadFileName({ uri: "file:///tmp/photo", mimeType: "image/webp" })).toBe("upload.webp");
    expect(uploadFileName({ uri: "file:///tmp/photo" })).toBe("upload.jpg");
  });
});

describe("nativeUploadPart", () => {
  it("builds the React Native file descriptor", () => {
    expect(nativeUploadPart({ uri: "file:///tmp/a.jpg", name: "a.jpg", mimeType: "image/jpeg" })).toEqual({
      uri: "file:///tmp/a.jpg",
      name: "a.jpg",
      type: "image/jpeg",
    });
  });

  it("defaults the MIME type to JPEG", () => {
    expect(nativeUploadPart({ uri: "file:///tmp/a.jpg", name: null })).toEqual({
      uri: "file:///tmp/a.jpg",
      name: "a.jpg",
      type: "image/jpeg",
    });
  });
});

describe("buildUploadForm", () => {
  it("uses the web File object when present", () => {
    const blob = new Blob(["bytes"], { type: "image/png" });
    const form = buildUploadForm({ uri: "blob:http://localhost/1", name: "photo.png", file: blob });
    const sent = form.get("file") as Blob;
    expect(sent.type).toBe("image/png");
  });
});
