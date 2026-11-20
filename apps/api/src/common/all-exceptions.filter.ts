import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from "@nestjs/common";
import { Request, Response } from "express";
import { ZodError } from "zod";
import { errorEnvelope } from "@ngala/contracts";
import { AppError } from "./errors";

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

    if (exception instanceof HttpException) {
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
