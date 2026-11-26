import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import { Request, Response } from "express";
import { ZodError } from "zod";
import { errorEnvelope } from "@ngala/contracts";
import { AppError, Errors } from "./errors";
import { env } from "../config/env";
import { Prisma } from "../generated/prisma/client";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger("Http");

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();

    if (exception instanceof AppError) {
      response.status(exception.getStatus()).json(
        errorEnvelope(exception.code, exception.message, exception.details),
      );
      return;
    }

    if (exception instanceof ZodError) {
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
        response
          .status(mapped.getStatus())
          .json(errorEnvelope(mapped.code, mapped.message, mapped.details));
        return;
      }

      const status = exception.getStatus();
      response.status(status).json(
        errorEnvelope(
          status === HttpStatus.NOT_FOUND ? "NOT_FOUND" : "HTTP_ERROR",
          exception.message,
        ),
      );
      return;
    }

    this.logger.error(`${request.method} ${request.url} failed`, exception as Error);
    response.status(500).json(errorEnvelope("INTERNAL_ERROR", "Ocorreu um erro inesperado."));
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
