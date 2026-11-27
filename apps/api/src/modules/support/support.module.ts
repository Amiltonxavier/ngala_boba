import { Module } from "@nestjs/common";
import { AdminTicketsController, SupportTicketsController } from "./support.controller";
import { SupportService } from "./support.service";

@Module({
  controllers: [SupportTicketsController, AdminTicketsController],
  providers: [SupportService],
})
export class SupportModule {}
