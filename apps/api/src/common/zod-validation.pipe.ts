import { ArgumentMetadata, Injectable, PipeTransform } from "@nestjs/common";
import { ZodType } from "zod";
import { AppError } from "./errors";

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private readonly explicitSchema?: ZodType) {}

  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    const schema = this.explicitSchema ?? (metadata.metatype as ZodType | undefined);
    if (!schema || typeof schema.safeParse !== "function") return value;

    const result = schema.safeParse(value);
    if (!result.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        "Os dados enviados não são válidos.",
        400,
        result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      );
    }
    return result.data;
  }
}
