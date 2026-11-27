import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import { Request, Response } from "express";
import { ZodError } from "zod";
import { errorEnvelope } from "@ngala/contracts";
import { AppError, Errors } from "./errors";
import { env } from "../config/env";
import { Prisma } from "../generated/prisma/client";
import { captureServerError, ensureRequestId, routeOf } from "./observability";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger("Http");

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const requestId = ensureRequestId(request, response);

    if (exception instanceof AppError) {
      this.logClientError(request, requestId, exception.getStatus(), exception.code);
      response.status(exception.getStatus()).json(
        errorEnvelope(exception.code, exception.message, exception.details),
      );
      return;
    }

    if (exception instanceof ZodError) {
      this.logClientError(request, requestId, HttpStatus.BAD_REQUEST, "VALIDATION_ERROR");
      response.status(400).json(
        errorEnvelope(
          "VALIDATION_ERROR",
          "Os dados enviados não são válidos.",
          exception.issues.map((issue) => ({ field: issue.path.join("."), message: issue.message })),
        ),
      );
      return;
    }

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const mapped = mapPrismaError(exception);
      if (mapped) {
        this.logClientError(request, requestId, mapped.status, mapped.code);
        response.status(mapped.status).json(errorEnvelope(mapped.code, mapped.message));
        return;
      }
    }

    if (exception instanceof HttpException) {
      // Multer reports its limits through a wrapped HttpException; map them to
      // stable codes instead of the generic HTTP_ERROR.
      const multerCode = multerErrorCode(exception);
      if (multerCode) {
        const mapped =
          multerCode === "LIMIT_FILE_SIZE"
            ? Errors.fileTooLarge(env.STORAGE_MAX_BYTES)
            : Errors.invalidFileUpload();
        this.logClientError(request, requestId, mapped.getStatus(), mapped.code);
        response
          .status(mapped.getStatus())
          .json(errorEnvelope(mapped.code, mapped.message, mapped.details));
        return;
      }

      const status = exception.getStatus();
      const code = status === HttpStatus.NOT_FOUND ? "NOT_FOUND" : "HTTP_ERROR";
      this.logClientError(request, requestId, status, code);
      response.status(status).json(errorEnvelope(code, exception.message));
      return;
    }

    const route = routeOf(request);
    const method = request.method ?? "unknown";
    const userId = request.authUser?.id;
    this.logger.error(
      `${method} ${route} -> 500 INTERNAL_ERROR requestId=${requestId}${userId ? ` userId=${userId}` : ""}`,
      exception instanceof Error ? exception.stack : undefined,
    );
    captureServerError(exception, { requestId, method, route, userId });
    response.status(500).json(errorEnvelope("INTERNAL_ERROR", "Ocorreu um erro inesperado."));
  }

  /** Business/HTTP errors stay in the 4xx bucket and never reach error monitoring. */
  private logClientError(request: Request, requestId: string, status: number, code: string): void {
    this.logger.warn(
      `${request.method ?? "unknown"} ${routeOf(request)} -> ${status} ${code} requestId=${requestId}`,
    );
  }
}

function multerErrorCode(exception: HttpException): string | null {
  const cause = (exception as HttpException & { cause?: unknown }).cause;
  if (!cause || typeof cause !== "object" || !("code" in cause)) return null;
  const code = (cause as { code?: unknown }).code;
  return typeof code === "string" && code.startsWith("LIMIT_") ? code : null;
}

/** Keeps constraint violations out of the 500 bucket. */
function mapPrismaError(
  exception: Prisma.PrismaClientKnownRequestError,
): { status: number; code: string; message: string } | null {
  switch (exception.code) {
    case "P2002":
      return {
        status: HttpStatus.CONFLICT,
        code: "CONFLICT",
        message: "Já existe um registo com estes dados.",
      };
    case "P2003":
      return {
        status: HttpStatus.CONFLICT,
        code: "CONFLICT",
        message: "A operação viola uma referência existente.",
      };
    case "P2025":
      return { status: HttpStatus.NOT_FOUND, code: "NOT_FOUND", message: "Registo não encontrado." };
    default:
      return null;
  }
}
