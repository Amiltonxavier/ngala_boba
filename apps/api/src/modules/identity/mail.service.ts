import { Injectable, Logger } from "@nestjs/common";
import { createTransport } from "nodemailer";
import { env } from "../../config/env";

@Injectable()
export class MailService {
  private readonly logger = new Logger("Mail");

  async sendOtp(email: string, code: string): Promise<void> {
    if (!env.SMTP_HOST) {
      this.logger.warn(`SMTP não configurado; código para ${email} ficou disponível via DEV_OTP`);
      return;
    }

    const transport = createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    });
    await transport.sendMail({
      from: env.MAIL_FROM,
      to: email,
      subject: "O teu código de acesso à Ngala boba",
      text: `O teu código é ${code}. Expira em ${env.OTP_TTL_MINUTES} minutos. Não o partilhes com ninguém.`,
    });
  }
}
