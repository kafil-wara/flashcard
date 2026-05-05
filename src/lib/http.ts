import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "unauthorized"
  | "invalid_request"
  | "not_found"
  | "rate_limited"
  | "server_error";

export type ApiErrorResponse = {
  error: {
    code: ApiErrorCode;
    message: string;
  };
};

export function jsonError(
  status: number,
  code: ApiErrorCode,
  message: string,
  headers?: HeadersInit,
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
      },
    },
    { status, headers },
  );
}

export function getRequestId(headers: Headers) {
  const requestId = headers.get("x-request-id");
  if (requestId && requestId.length <= 128) return requestId;
  return randomUUID();
}

export function getClientIp(headers: Headers) {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = headers.get("x-real-ip");
  if (realIp) return realIp;

  return null;
}

export function isSlug(value: string) {
  return /^[a-z0-9-]+$/.test(value) && value.length <= 64;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function parseBoundedInt(
  value: unknown,
  min: number,
  max: number,
): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const rounded = Math.round(value);
    if (rounded < min || rounded > max) return null;
    return rounded;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return null;
    const rounded = Math.round(parsed);
    if (rounded < min || rounded > max) return null;
    return rounded;
  }

  return null;
}

export function parseString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return trimmed;
}

export async function readJson(
  request: Request,
  options?: { maxBytes?: number },
): Promise<
  | { ok: true; data: unknown }
  | { ok: false; error: { status: number; code: ApiErrorCode; message: string } }
> {
  const maxBytes = options?.maxBytes ?? 10_000;
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const size = Number(contentLength);
    if (Number.isFinite(size) && size > maxBytes) {
      return {
        ok: false,
        error: {
          status: 413,
          code: "invalid_request",
          message: "Request body is too large.",
        },
      };
    }
  }

  let text = "";
  try {
    text = await request.text();
  } catch {
    return {
      ok: false,
      error: {
        status: 400,
        code: "invalid_request",
        message: "Invalid JSON payload.",
      },
    };
  }

  if (!text) {
    return {
      ok: false,
      error: {
        status: 400,
        code: "invalid_request",
        message: "Request body is required.",
      },
    };
  }

  if (text.length > maxBytes) {
    return {
      ok: false,
      error: {
        status: 413,
        code: "invalid_request",
        message: "Request body is too large.",
      },
    };
  }

  try {
    return {
      ok: true,
      data: JSON.parse(text),
    };
  } catch {
    return {
      ok: false,
      error: {
        status: 400,
        code: "invalid_request",
        message: "Invalid JSON payload.",
      },
    };
  }
}
