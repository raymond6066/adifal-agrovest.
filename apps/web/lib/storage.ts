import "server-only";

import { join } from "node:path";
import { getConfig } from "@agrovest/config";
import { LocalPrivateStorage, S3PrivateStorage, type PrivateStorage } from "@agrovest/storage";

const storageKey = "__adifalAgrovestPrivateStorage" as const;
type GlobalWithStorage = typeof globalThis & { [storageKey]?: PrivateStorage };

export function getPrivateStorage(): PrivateStorage {
  const globalObject = globalThis as GlobalWithStorage;
  if (globalObject[storageKey]) return globalObject[storageKey];
  const configuration = getConfig();
  globalObject[storageKey] =
    configuration.STORAGE_PROVIDER === "LOCAL" || configuration.DEMO_FIXTURE_MODE
      ? new LocalPrivateStorage(join(process.cwd(), "uploads"), configuration.MAX_UPLOAD_BYTES)
      : new S3PrivateStorage({
          bucket: configuration.S3_BUCKET,
          region: configuration.S3_REGION,
          endpoint: configuration.S3_ENDPOINT,
          accessKeyId: configuration.S3_ACCESS_KEY,
          secretAccessKey: configuration.S3_SECRET_KEY,
          forcePathStyle: configuration.S3_FORCE_PATH_STYLE,
          maximumBytes: configuration.MAX_UPLOAD_BYTES,
        });
  return globalObject[storageKey];
}
