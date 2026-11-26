import { env } from "../../../config/env";
import { createLocalDriver } from "./local.storage";
import { createS3Driver } from "./s3.storage";

export const STORAGE_DRIVER = Symbol("STORAGE_DRIVER");

export interface StorageDriver {
  readonly driver: "local" | "s3";
  /** Stores the object under `key` and returns the public URL. */
  put(key: string, body: Buffer, mimeType: string): Promise<string>;
  /** Removes a stored object; used to roll back a failed database write. */
  remove(key: string): Promise<void>;
}

export function createStorageDriver(): StorageDriver {
  if (env.STORAGE_DRIVER === "s3") {
    return createS3Driver({
      bucket: env.S3_BUCKET,
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT || undefined,
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      publicBaseUrl: env.S3_PUBLIC_BASE_URL,
      forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
    });
  }
  return createLocalDriver();
}
