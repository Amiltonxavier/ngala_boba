import { Module } from "@nestjs/common";
import { EmailModule } from "../../common/email.module";
import { IdentityController } from "./identity.controller";
import { IdentityService } from "./identity.service";
import { MailService } from "./mail.service";

@Module({ imports: [EmailModule], controllers: [IdentityController], providers: [IdentityService, MailService], exports: [IdentityService] })
export class IdentityModule {}
