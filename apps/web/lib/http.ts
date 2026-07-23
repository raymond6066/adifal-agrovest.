import { NextResponse } from "next/server";
import { DomainError } from "@agrovest/domain";
import { PermissionDeniedError } from "@agrovest/permissions";
import { ZodError } from "zod";

export function jsonSuccess<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(
    { data },
    {
      ...init,
      headers: {
        "Cache-Control": "no-store",
        ...init?.headers,
      },
    },
  );
}

export function jsonError(error: unknown, requestId: string): NextResponse {
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Review the highlighted information and try again.",
          requestId,
          details: { fields: error.flatten().fieldErrors },
        },
      },
      { status: 422 },
    );
  }
  if (error instanceof PermissionDeniedError) {
    return NextResponse.json(
      {
        error: {
          code: error.code,
          message: "You are not authorised to perform this action.",
          requestId,
        },
      },
      { status: 403 },
    );
  }
  if (error instanceof DomainError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message, requestId } },
      { status: error.status },
    );
  }
  const message = error instanceof Error ? error.message : "Unexpected request failure.";
  console.error(
    JSON.stringify({
      level: "error",
      event: "request_failed",
      requestId,
      errorName: error instanceof Error ? error.name : "UnknownError",
      message,
    }),
  );
  const safeCodes = new Set([
    "CAMPAIGN_NOT_FOUND",
    "CAMPAIGN_NOT_OPEN",
    "BELOW_MINIMUM",
    "CAMPAIGN_CAPACITY_EXCEEDED",
    "UNIT_AMOUNT_MISMATCH",
    "RESERVATION_EXPIRED",
    "OVERFUNDING_BLOCKED",
  ]);
  const code = safeCodes.has(message) ? message : "INTERNAL_ERROR";
  return NextResponse.json(
    {
      error: {
        code,
        message:
          code === "INTERNAL_ERROR"
            ? `The request could not be completed. Reference ${requestId}.`
            : message.replaceAll("_", " ").toLowerCase(),
        requestId,
      },
    },
    { status: code === "INTERNAL_ERROR" ? 500 : 409 },
  );
}

export function jsonWithBigInt(value: unknown, init?: ResponseInit): Response {
  return new Response(
    JSON.stringify(value, (_key, nested) =>
      typeof nested === "bigint" ? nested.toString() : nested,
    ),
    {
      ...init,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        ...init?.headers,
      },
    },
  );
}
