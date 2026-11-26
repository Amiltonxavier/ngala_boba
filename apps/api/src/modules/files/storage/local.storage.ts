import { mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import { env } from "../../../config/env";
import type { StorageDriver } from "./storage";

export function localStorageRoot(): string {
  return resolve(process.cwd(), env.STORAGE_LOCAL_DIR);
}

function publicBaseUrl(): string {
  const configured = env.STORAGE_PUBLIC_BASE_URL.trim();
  if (configured) return configured.replace(/\/+$/, "");
  return `http://localhost:${env.PORT}/uploads`;
}

/** Resolves a storage key inside the upload root, rejecting path traversal. */
function resolveKey(key: string): string {
  const root = localStorageRoot();
  const target = resolve(root, key);
  if (target !== root && !target.startsWith(root + sep)) {
    throw new Error("Chave de armazenamento inválida.");
  }
  return target;
}

export function createLocalDriver(): StorageDriver {
  return {
    driver: "local",
    async put(key, body) {
      const target = resolveKey(key);
      await mkdir(dirname(target), { recursive: true });
      // `wx` refuses to overwrite: every upload gets a freshly generated key.
      await writeFile(target, body, { flag: "wx" });
      return `${publicBaseUrl()}/${key}`;
    },
    async remove(key) {
      await unlink(resolveKey(key)).catch(() => undefined);
    },
  };
}
