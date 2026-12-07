import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { createTransport, getTestMessageUrl } from "nodemailer";
import { env, isDevOtp } from "../../config/env";
import { AppError } from "../../common/errors";
import { buildAccessMail } from "./access-mail.template";

@Injectable()
export class MailService {
  private readonly logger = new Logger("Mail");

  async sendOtp(email: string, code: string): Promise<string | null> {
    if (isDevOtp) {
      this.logger.warn("DEV_OTP activo; código disponibilizado na resposta da API.");
      return null;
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
      // Port 587 upgrades to TLS through STARTTLS.
      requireTLS: env.SMTP_PORT === 587,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
      // Fail fast instead of hanging a request thread when SMTP is unreachable.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });

    const mail = buildAccessMail(code, env.OTP_TTL_MINUTES);
    try {
      const info = await transport.sendMail({ from: env.MAIL_FROM, to: email, ...mail });
      const previewUrl = getTestMessageUrl(info) || null;
      if (previewUrl) {
        this.logger.warn(`E-mail capturado (Ethereal, não entregue a caixa real): ${previewUrl}`);
      } else {
        this.logger.log(`Código OTP enviado por e-mail para ${email}.`);
      }
      return previewUrl;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.error(`Falha ao enviar o código OTP por SMTP: ${reason}`);
      throw new AppError(
        "EMAIL_DELIVERY_FAILED",
        "Não foi possível enviar o código de acesso. Tenta novamente mais tarde.",
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}
