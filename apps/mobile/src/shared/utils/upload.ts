/**
 * Shape returned by `expo-image-picker` that the upload endpoint needs.
 * On web the asset also exposes the browser `File` object, which is sent as-is.
 */
export interface UploadableFile {
  uri: string;
  name?: string | null;
  mimeType?: string | null;
  file?: unknown;
}

const extensionFor = (mimeType: string): string => {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/webp") return "webp";
  return "jpg";
};

/** Stable, server-friendly file name derived from the asset when it has none. */
export function uploadFileName(file: UploadableFile): string {
  const given = file.name?.trim();
  if (given) return given;
  const fromUri = file.uri.split("/").pop()?.split("?")[0] ?? "";
  if (fromUri.includes(".")) return fromUri;
  const mimeType = file.mimeType?.trim() || "image/jpeg";
  return `upload.${extensionFor(mimeType)}`;
}

/** The value React Native's FormData expects for a local file URI. */
export function nativeUploadPart(file: UploadableFile): { uri: string; name: string; type: string } {
  return {
    uri: file.uri,
    name: uploadFileName(file),
    type: file.mimeType?.trim() || "image/jpeg",
  };
}

export function buildUploadForm(file: UploadableFile): FormData {
  const form = new FormData();
  if (file.file) {
    form.append("file", file.file as Blob, uploadFileName(file));
    return form;
  }
  form.append("file", nativeUploadPart(file) as unknown as Blob);
  return form;
}
