import { ArgumentMetadata, Injectable, PipeTransform } from "@nestjs/common";
import { z } from "zod";
import { AppError } from "./errors";

const uuidSchema = z.uuid();

/** Validates route/query identifiers and answers `VALIDATION_ERROR` instead of a Prisma 500. */
@Injectable()
export class UuidPipe implements PipeTransform<string, string> {
  // No constructor parameters: Nest instantiates class pipes through its
  // injector, and a non-provider constructor type would break startup.
  transform(value: string, _metadata: ArgumentMetadata): string {
    const result = uuidSchema.safeParse(value);
    if (!result.success) {
      throw new AppError("VALIDATION_ERROR", "O identificador indicado não é válido.", 400, [
        { field: "id", message: "Identificador inválido." },
      ]);
    }
    return result.data;
  }
}
