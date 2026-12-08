import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import pino from "pino";
import { AppModule } from "./app.module";
import { env } from "./config/env";
import { configureApp } from "./app.setup";
import { initErrorMonitoring } from "./common/observability";
import { PrismaService } from "./prisma/prisma.service";
import {
  asDatabaseConnectionError,
  ensureMigrationsCurrent,
  DatabaseConnectionError,
  PendingMigrationsError,
} from "./prisma/migration-guard";
import { localStorageRoot } from "./modules/files/storage/local.storage";

initErrorMonitoring();

const pinoLogger = pino({
  level: env.LOG_LEVEL,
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

  configureApp(app);
  if (env.STORAGE_DRIVER === "local") {
    // Development-only storage: production uploads go to the configured S3 bucket.
    app.useStaticAssets(localStorageRoot(), { prefix: "/uploads/", index: false });
  }
  app.enableCors({ origin: true, credentials: true });
  app.enableShutdownHooks();

  const swagger = new DocumentBuilder()
    .setTitle("Ngala boba API")
    .setDescription("API do marketplace de serviços pessoais em Luanda")
    .setVersion("1.0")
    .addBearerAuth()
    .addServer(`http://localhost:${env.PORT}`)
    .build();
  SwaggerModule.setup("docs", app, SwaggerModule.createDocument(app, swagger));

  const prisma = app.get(PrismaService);
  try {
    await prisma.$connect();
  } catch (error) {
    const connectionError = asDatabaseConnectionError(error, env.DATABASE_URL);
    if (connectionError) throw connectionError;
    throw error;
  }
  // Refuse to accept requests with a schema older than prisma/migrations:
  // otherwise the first query touching a missing column fails with a 500.
  const migrationLogger = new Logger("Migrations");
  try {
    await ensureMigrationsCurrent(prisma, {
      skip: env.SKIP_MIGRATION_CHECK === "true" || env.SKIP_MIGRATION_CHECK === "1",
      log: (message, level) =>
        level === "warn" ? migrationLogger.warn(message) : migrationLogger.log(message),
    });
  } catch (error) {
    const connectionError = asDatabaseConnectionError(error, env.DATABASE_URL);
    if (connectionError) throw connectionError;
    throw error;
  }
  await app.listen(env.PORT, "0.0.0.0");
  new Logger("Bootstrap").log(`API disponível em http://localhost:${env.PORT}/api/v1`);
}

bootstrap().catch((error: unknown) => {
  if (error instanceof DatabaseConnectionError) {
    const cause = error.causeError as { code?: string; message?: string } | null;
    pinoLogger.error(
      {
        database: error.target,
        code: cause?.code,
        reason: cause?.message,
      },
      error.message,
    );
  } else if (error instanceof PendingMigrationsError) {
    pinoLogger.error({ pending: error.pending }, error.message);
  } else {
    pinoLogger.error({ err: error }, "Não foi possível arrancar a API");
  }
  process.exit(1);
});
