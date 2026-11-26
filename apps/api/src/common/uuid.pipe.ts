import { ArgumentMetadata, Injectable, PipeTransform } from "@nestjs/common";
import { z } from "zod";
import { AppError } from "./errors";

const uuidSchema = z.uuid();

/** Validates route/query identifiers and answers `VALIDATION_ERROR` instead of a Prisma 500. */
@Injectable()
export class UuidPipe implements PipeTransform<string, string> {
  constructor(private readonly field = "id") {}

  transform(value: string, _metadata: ArgumentMetadata): string {
    const result = uuidSchema.safeParse(value);
    if (!result.success) {
      throw new AppError("VALIDATION_ERROR", "O identificador indicado não é válido.", 400, [
        { field: this.field, message: "Identificador inválido." },
      ]);
    }
    return result.data;
  }
}
