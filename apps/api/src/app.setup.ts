import type { INestApplication } from "@nestjs/common";
import { AllExceptionsFilter } from "./common/all-exceptions.filter";
import { requestIdMiddleware } from "./common/observability";
import { ResponseInterceptor } from "./common/response.interceptor";

/** HTTP setup shared by `main.ts` and the integration tests. */
export function configureApp(app: INestApplication): void {
  app.use(requestIdMiddleware);
  app.setGlobalPrefix("api/v1");
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
}
