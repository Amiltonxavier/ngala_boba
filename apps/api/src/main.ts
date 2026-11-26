import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import pino from "pino";
import { AppModule } from "./app.module";
import { env } from "./config/env";
import { AllExceptionsFilter } from "./common/all-exceptions.filter";
import { ResponseInterceptor } from "./common/response.interceptor";
import { PrismaService } from "./prisma/prisma.service";
import { localStorageRoot } from "./modules/files/storage/local.storage";

const pinoLogger = pino({
  level: process.env.LOG_LEVEL ?? "info",
  formatters: { level: (label) => ({ level: label }) },
});

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: {
      log: (message, context) => pinoLogger.info({ context }, message),
      error: (message, stack, context) => pinoLogger.error({ context, stack }, message),
      warn: (message, context) => pinoLogger.warn({ context }, message),
      debug: (message, context) => pinoLogger.debug({ context }, message),
      verbose: (message, context) => pinoLogger.trace({ context }, message),
    },
  });

  app.setGlobalPrefix("api/v1");
  if (env.STORAGE_DRIVER === "local") {
    // Development-only storage: production uploads go to the configured S3 bucket.
    app.useStaticAssets(localStorageRoot(), { prefix: "/uploads/", index: false });
  }
  app.enableCors({ origin: true, credentials: true });
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.enableShutdownHooks();

  const swagger = new DocumentBuilder()
    .setTitle("Ngala boba API")
    .setDescription("API do marketplace de serviços pessoais em Luanda")
    .setVersion("1.0")
    .addBearerAuth()
    .addServer(`http://localhost:${env.PORT}`)
    .build();
  SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, swagger));

  await app.get(PrismaService).$connect();
  await app.listen(env.PORT, "0.0.0.0");
  new Logger("Bootstrap").log(`API disponível em http://localhost:${env.PORT}/api/v1`);
}

void bootstrap();
