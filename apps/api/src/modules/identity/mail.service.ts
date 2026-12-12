import { HttpStatus, Injectable, Inject, Logger } from "@nestjs/common";
import { env, isDevOtp } from "../../config/env";
import { AppError } from "../../common/errors";
import { EmailService } from "../../common/email.service";
import { buildAccessMail } from "./access-mail.template";

@Injectable()
export class MailService {
  private readonly logger = new Logger("Mail");

  constructor(
    @Inject(EmailService) private readonly email: EmailService,
    private readonly devOtp: boolean = isDevOtp,
  ) {}

  async sendOtp(email: string, code: string): Promise<string | null> {
    if (this.devOtp) {
      this.logger.warn("DEV_OTP activo; código disponibilizado na resposta da API.");
      return null;
    }

    if (!this.email.isConfigured()) {
      throw new AppError(
        "EMAIL_DELIVERY_UNAVAILABLE",
        "O envio de e-mail está temporariamente indisponível.",
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const mail = buildAccessMail(code, env.OTP_TTL_MINUTES);
    const result = await this.email.send({
      to: email,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
    });
    return result.previewUrl;
  }
}
