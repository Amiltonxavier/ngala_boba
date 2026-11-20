import { Injectable, Inject } from "@nestjs/common";
import { createHash, randomInt } from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { RegisterInput, RequestOtpInput, Session, VerifyOtpInput } from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { env, isDevOtp } from "../../config/env";
import { Errors } from "../../common/errors";
import { hashToken } from "../../common/auth.guard";
import { MailService } from "./mail.service";

function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

@Injectable()
export class IdentityService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(MailService) private readonly mail: MailService,
  ) {}

  async register(input: RegisterInput): Promise<Session> {
    const existing = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (existing) throw Errors.alreadyRegistered();

    const user = await this.prisma.user.create({
      data: {
        email: input.email,
        fullName: input.fullName,
        phone: input.phone,
        role: input.role,
        profile: { create: {} },
      },
    });
    return this.createSession(user.id);
  }

  async requestOtp(input: RequestOtpInput): Promise<{ sentTo: string; expiresAt: Date; devCode?: string }> {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (!user) throw Errors.notFound("Conta");

    const code = String(randomInt(100000, 1000000));
    const expiresAt = new Date(Date.now() + env.OTP_TTL_MINUTES * 60_000);

    await this.prisma.$transaction([
      this.prisma.verificationCode.updateMany({
        where: { email: input.email, consumedAt: null },
        data: { consumedAt: new Date() },
      }),
      this.prisma.verificationCode.create({
        data: { email: input.email, codeHash: hashValue(code), expiresAt },
      }),
    ]);

    await this.mail.sendOtp(input.email, code);
    return { sentTo: input.email, expiresAt, ...(isDevOtp ? { devCode: code } : {}) };
  }

  async verifyOtp(input: VerifyOtpInput): Promise<Session> {
    const record = await this.prisma.verificationCode.findFirst({
      where: { email: input.email, consumedAt: null },
      orderBy: { createdAt: "desc" },
    });
    if (!record || record.expiresAt < new Date() || record.attempts >= 5) throw Errors.invalidCredentials();

    if (record.codeHash !== hashValue(input.code)) {
      await this.prisma.verificationCode.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
      throw Errors.invalidCredentials();
    }

    await this.prisma.$transaction([
      this.prisma.verificationCode.update({ where: { id: record.id }, data: { consumedAt: new Date() } }),
      this.prisma.user.update({ where: { email: input.email }, data: { isVerified: true } }),
    ]);

    const user = await this.prisma.user.findUniqueOrThrow({ where: { email: input.email } });
    return this.createSession(user.id);
  }

  async refresh(userId: string): Promise<Session> {
    return this.createSession(userId);
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { profile: true, provider: true },
    });
    return {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      isVerified: user.isVerified,
      city: user.profile?.city ?? null,
      neighborhood: user.profile?.neighborhood ?? null,
      providerId: user.provider?.id ?? null,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(
    userId: string,
    input: { fullName?: string; phone?: string; city?: string; neighborhood?: string; avatarUrl?: string },
  ) {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.fullName ? { fullName: input.fullName } : {}),
        ...(input.phone ? { phone: input.phone } : {}),
      },
    });
    await this.prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        ...(input.city ? { city: input.city } : {}),
        ...(input.neighborhood ? { neighborhood: input.neighborhood } : {}),
        ...(input.avatarUrl ? { avatarUrl: input.avatarUrl } : {}),
      },
      update: {
        ...(input.city ? { city: input.city } : {}),
        ...(input.neighborhood ? { neighborhood: input.neighborhood } : {}),
        ...(input.avatarUrl ? { avatarUrl: input.avatarUrl } : {}),
      },
    });
    return this.me(userId);
  }

  private async createSession(userId: string): Promise<Session> {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    const token = jwt.sign({ sub: userId }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
    });
    const decoded = jwt.decode(token) as { exp: number };
    const expiresAt = new Date(decoded.exp * 1000);

    await this.prisma.session.create({
      data: { userId, tokenHash: hashToken(token), expiresAt },
    });

    return {
      accessToken: token,
      expiresAt: expiresAt.toISOString(),
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role as Session["user"]["role"],
        isVerified: user.isVerified,
      },
    };
  }
}
