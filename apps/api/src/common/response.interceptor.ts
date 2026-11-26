import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { map, Observable } from "rxjs";
import { successEnvelope } from "@ngala/contracts";
import { isPage } from "./pagination";

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((data) => {
        // List handlers return `{ items, meta }`; the client keeps receiving the array in `data`
        // while pagination state travels in the envelope `meta`.
        if (isPage(data)) return successEnvelope(data.items, data.meta);
        return successEnvelope(data ?? null);
      }),
    );
  }
}
