import { createHash } from "node:crypto";

export interface BotProtectionAdapter {
  verify(token: string | undefined, ipAddress: string): Promise<boolean>;
}

export class LocalBotProtectionAdapter implements BotProtectionAdapter {
  async verify(_token: string | undefined, ipAddress: string): Promise<boolean> {
    return ipAddress.length > 0;
  }
}

export interface MalwareScanner {
  scan(input: Uint8Array, fileName: string): Promise<{ clean: boolean; scannerReference: string }>;
}

export class MockMalwareScanner implements MalwareScanner {
  async scan(input: Uint8Array, fileName: string) {
    const sample = new TextDecoder().decode(input.slice(0, 68));
    const clean = !sample.includes("EICAR-STANDARD-ANTIVIRUS-TEST-FILE");
    return {
      clean,
      scannerReference: `MOCK-SCAN-${createHash("sha256").update(input).digest("hex").slice(0, 12)}-${fileName.length}`,
    };
  }
}

export interface MapAdapter {
  getSafePublicLocation(input: { state: string; lga: string }): Promise<{
    label: string;
    mapMode: "LOCAL" | "EXTERNAL";
  }>;
}

export class LocalMapAdapter implements MapAdapter {
  async getSafePublicLocation(input: { state: string; lga: string }) {
    return { label: `${input.lga} area, ${input.state}`, mapMode: "LOCAL" as const };
  }
}

export interface ErrorReportingAdapter {
  capture(error: Error, context: Record<string, string>): Promise<string>;
}

export class ConsoleErrorReportingAdapter implements ErrorReportingAdapter {
  async capture(error: Error, context: Record<string, string>): Promise<string> {
    const reference = `ERR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    console.error(
      JSON.stringify({
        level: "error",
        reference,
        name: error.name,
        message: error.message,
        context,
      }),
    );
    return reference;
  }
}
