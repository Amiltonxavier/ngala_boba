import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { createTransport, getTestMessageUrl } from "nodemailer";
import type { Transporter } from "nodemailer";
import { env } from "../config/env";
import { AppError } from "./errors";

export interface EmailAddress {
  name?: string;
  address: string;
}

export interface EmailMessage {
  to: string | string[] | EmailAddress | EmailAddress[];
  from?: string;
  subject: string;
  text?: string;
  html?: string;
  replyTo?: string;
}

export interface EmailSendResult {
  messageId: string | null;
  previewUrl: string | null;
}

export interface EmailTransport {
  sendMail(message: Record<string, unknown>): Promise<{ messageId?: string } & Record<string, unknown>>;
}

export interface EmailServiceOptions {
  transport?: EmailTransport;
  configured?: boolean;
  maxAttempts?: number;
  baseDelayMs?: number;
}

function buildSmtpTransport(): EmailTransport {
  return createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    requireTLS: env.SMTP_PORT === 587,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } : undefined,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  }) as unknown as EmailTransport;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger("Email");
  private readonly transport: EmailTransport;
  private readonly configured: boolean;
  private readonly maxAttempts: number;
  private readonly baseDelayMs: number;

  constructor(options: EmailServiceOptions = {}) {
    this.transport = options.transport ?? buildSmtpTransport();
    this.configured = options.configured ?? Boolean(env.SMTP_HOST && env.SMTP_HOST.trim().length > 0);
    this.maxAttempts = Math.max(1, options.maxAttempts ?? 3);
    this.baseDelayMs = Math.max(0, options.baseDelayMs ?? 200);
  }

  isConfigured(): boolean {
    return this.configured;
  }

  async send(message: EmailMessage): Promise<EmailSendResult> {
    if (!this.configured) {
      throw new AppError(
        "EMAIL_DELIVERY_UNAVAILABLE",
        "O envio de e-mail está temporariamente indisponível.",
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    const from = message.from ?? env.MAIL_FROM;
    const payload = {
      from,
      to: message.to,
      subject: message.subject,
      text: message.text,
      html: message.html,
      replyTo: message.replyTo,
    };

    let lastError: unknown;
    for (let attempt = 1; attempt <= this.maxAttempts; attempt++) {
      try {
        const info = await this.transport.sendMail(payload);
        const previewUrl = getTestMessageUrl(info as unknown as Parameters<typeof getTestMessageUrl>[0]) || null;
        if (previewUrl) {
          this.logger.warn(`E-mail capturado (Ethereal, não entregue a caixa real): ${previewUrl}`);
        } else {
          this.logger.log(`E-mail enviado para ${Array.isArray(message.to) ? message.to.join(", ") : String(message.to)}.`);
        }
        return { messageId: (info as { messageId?: string }).messageId ?? null, previewUrl };
      } catch (error) {
        lastError = error;
        const reason = error instanceof Error ? error.message : String(error);
        this.logger.warn(`Tentativa ${attempt}/${this.maxAttempts} falhou ao enviar e-mail: ${reason}`);
        if (attempt < this.maxAttempts) {
          await sleep(this.baseDelayMs * Math.pow(2, attempt - 1));
        }
      }
    }

    const reason = lastError instanceof Error ? lastError.message : String(lastError);
    this.logger.error(`Falha definitiva ao enviar e-mail: ${reason}`);
    throw new AppError(
      "EMAIL_DELIVERY_FAILED",
      "Não foi possível enviar o e-mail. Tenta novamente mais tarde.",
      HttpStatus.SERVICE_UNAVAILABLE,
    );
  }
}
