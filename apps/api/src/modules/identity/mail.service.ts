import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { createTransport } from "nodemailer";
import { env, isDevOtp } from "../../config/env";
import { AppError } from "../../common/errors";

@Injectable()
export class MailService {
  private readonly logger = new Logger("Mail");

  async sendOtp(email: string, code: string): Promise<void> {
    if (isDevOtp) {
      this.logger.warn("DEV_OTP activo; código disponibilizado na resposta da API.");
      return;
    }

    if (!env.SMTP_HOST) {
      throw new AppError(
        "EMAIL_DELIVERY_UNAVAILABLE",
        "O envio de e-mail está temporariamente indisponível.",
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const transport = createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    });
    try {
      await transport.sendMail({
        from: env.MAIL_FROM,
        to: email,
        subject: "O teu código de acesso à Ngala boba",
        text: `O teu código é ${code}. Expira em ${env.OTP_TTL_MINUTES} minutos. Não o partilhes com ninguém.`,
      });
    } catch {
      this.logger.error("Falha ao enviar o código OTP por SMTP.");
      throw new AppError(
        "EMAIL_DELIVERY_FAILED",
        "Não foi possível enviar o código de acesso. Tenta novamente mais tarde.",
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
