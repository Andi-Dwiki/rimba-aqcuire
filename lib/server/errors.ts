import { NextResponse } from "next/server";
import { ZodError } from "zod";

export type AppErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "VALIDATION"
  | "INTERNAL";

const STATUS: Record<AppErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  VALIDATION: 422,
  INTERNAL: 500,
};

/**
 * Errors thrown by the service layer. `messageKey` is an i18n key so the UI can
 * show the message in the viewer's language; `details` never contains anything
 * secret.
 */
export class AppError extends Error {
  constructor(
    readonly code: AppErrorCode,
    readonly messageKey: string,
    readonly details?: Record<string, string | number> | undefined,
  ) {
    super(messageKey);
    this.name = "AppError";
  }

  get status(): number {
    return STATUS[this.code];
  }

  toJSON() {
    return {
      error: {
        code: this.code,
        messageKey: this.messageKey,
        ...(this.details ? { details: this.details } : {}),
      },
    };
  }
}

export const notFound = (key = "errors.notFound") => new AppError("NOT_FOUND", key);
export const unauthorized = () => new AppError("UNAUTHORIZED", "errors.unauthorized");
export const forbidden = (key = "errors.forbidden") => new AppError("FORBIDDEN", key);
export const conflict = (
  key: string,
  details?: Record<string, string | number>,
) => new AppError("CONFLICT", key, details);

/** Turn anything thrown inside a route handler into a JSON response. */
export function toErrorResponse(error: unknown): NextResponse {
  if (error instanceof AppError) {
    return NextResponse.json(error.toJSON(), { status: error.status });
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION",
          messageKey: "errors.validation",
          issues: error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      { status: 422 },
    );
  }
  console.error("[api] unhandled error", error);
  return NextResponse.json(
    { error: { code: "INTERNAL", messageKey: "errors.internal" } },
    { status: 500 },
  );
}
