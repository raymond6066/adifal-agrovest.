import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, normalize, resolve } from "node:path";
import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  type PutObjectCommandInput,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export interface StoredObject {
  key: string;
  contentHash: string;
  size: number;
  contentType: string;
}

export interface PrivateStorage {
  put(input: {
    bytes: Uint8Array;
    contentType: string;
    fileName: string;
    category: string;
  }): Promise<StoredObject>;
  read(key: string): Promise<Uint8Array>;
  createDownloadUrl(key: string, expiresInSeconds: number): Promise<string>;
}

const allowedContentTypes = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

function validateObject(input: {
  bytes: Uint8Array;
  contentType: string;
  fileName: string;
  maximumBytes: number;
}): void {
  if (!allowedContentTypes.has(input.contentType)) {
    throw new Error(`File type ${input.contentType} is not permitted.`);
  }
  if (input.bytes.byteLength === 0 || input.bytes.byteLength > input.maximumBytes) {
    throw new Error(`File must contain 1 to ${input.maximumBytes} bytes.`);
  }
  if (/[/\\]/.test(input.fileName)) throw new Error("File name must not contain path separators.");
}

export class LocalPrivateStorage implements PrivateStorage {
  private readonly root: string;

  constructor(
    rootDirectory: string,
    private readonly maximumBytes = 10_485_760,
  ) {
    this.root = resolve(rootDirectory);
  }

  async put(input: {
    bytes: Uint8Array;
    contentType: string;
    fileName: string;
    category: string;
  }): Promise<StoredObject> {
    validateObject({ ...input, maximumBytes: this.maximumBytes });
    const extension = input.fileName.includes(".")
      ? `.${input.fileName.split(".").at(-1)?.toLowerCase()}`
      : "";
    const key = `${input.category}/${new Date().getUTCFullYear()}/${randomUUID()}${extension}`;
    const path = this.resolveKey(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, input.bytes, { flag: "wx" });
    return {
      key,
      contentHash: createHash("sha256").update(input.bytes).digest("hex"),
      size: input.bytes.byteLength,
      contentType: input.contentType,
    };
  }

  async read(key: string): Promise<Uint8Array> {
    return readFile(this.resolveKey(key));
  }

  async createDownloadUrl(key: string, expiresInSeconds: number): Promise<string> {
    if (expiresInSeconds < 1 || expiresInSeconds > 900) {
      throw new RangeError("Local download links must expire in 1 to 900 seconds.");
    }
    return `/api/files/${encodeURIComponent(key)}?expires=${Date.now() + expiresInSeconds * 1000}`;
  }

  private resolveKey(key: string): string {
    const clean = normalize(key).replace(/^(\.\.[/\\])+/, "");
    const resolved = resolve(join(this.root, clean));
    if (!resolved.startsWith(this.root)) throw new Error("Invalid object key.");
    return resolved;
  }
}

export class S3PrivateStorage implements PrivateStorage {
  private readonly client: S3Client;

  constructor(
    private readonly configuration: {
      bucket: string;
      region: string;
      endpoint?: string;
      accessKeyId: string;
      secretAccessKey: string;
      forcePathStyle?: boolean;
      maximumBytes?: number;
    },
  ) {
    this.client = new S3Client({
      region: configuration.region,
      endpoint: configuration.endpoint,
      forcePathStyle: configuration.forcePathStyle,
      credentials: {
        accessKeyId: configuration.accessKeyId,
        secretAccessKey: configuration.secretAccessKey,
      },
    });
  }

  async put(input: {
    bytes: Uint8Array;
    contentType: string;
    fileName: string;
    category: string;
  }): Promise<StoredObject> {
    validateObject({
      ...input,
      maximumBytes: this.configuration.maximumBytes ?? 10_485_760,
    });
    const key = `${input.category}/${new Date().getUTCFullYear()}/${randomUUID()}`;
    const command: PutObjectCommandInput = {
      Bucket: this.configuration.bucket,
      Key: key,
      Body: input.bytes,
      ContentType: input.contentType,
      Metadata: {
        "content-sha256": createHash("sha256").update(input.bytes).digest("hex"),
        "original-name-sha256": createHash("sha256").update(input.fileName).digest("hex"),
      },
      ServerSideEncryption: "AES256",
    };
    await this.client.send(new PutObjectCommand(command));
    return {
      key,
      contentHash: command.Metadata?.["content-sha256"] ?? "",
      size: input.bytes.byteLength,
      contentType: input.contentType,
    };
  }

  async read(key: string): Promise<Uint8Array> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: this.configuration.bucket, Key: key }),
    );
    if (!response.Body) throw new Error("Stored object has no body.");
    return response.Body.transformToByteArray();
  }

  async createDownloadUrl(key: string, expiresInSeconds: number): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.configuration.bucket, Key: key }),
      { expiresIn: Math.min(Math.max(expiresInSeconds, 1), 900) },
    );
  }
}
