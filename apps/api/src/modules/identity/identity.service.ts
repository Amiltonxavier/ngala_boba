import { Injectable, Inject } from "@nestjs/common";
import { createHash, createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import {
  normalizeAngolaPhone,
  RegisterInput,
  RequestOtpInput,
  Session,
  UpdateProfileInput,
  VerifyOtpInput,
} from "@ngala/contracts";
import { PrismaService } from "../../prisma/prisma.service";
import { env, isDevOtp } from "../../config/env";
import { Errors } from "../../common/errors";
import { hashToken } from "../../common/auth.guard";
import { MailService } from "./mail.service";

function hashValue(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Audit metadata keeps only enough of the phone to recognise the change. */
function maskPhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  return phone.length <= 4 ? "***" : `${phone.slice(0, 4)}***${phone.slice(-2)}`;
}

@Injectable()
export class IdentityService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(MailService) private readonly mail: MailService,
  ) {}

  async register(input: RegisterInput, ipAddress: string): Promise<{ sentTo: string; expiresAt: string; devCode?: string }> {
    await this.prisma.user.upsert({
      where: { email: input.email },
      create: {
        email: input.email,
        fullName: input.fullName,
        phone: input.phone,
        role: "customer",
        profile: { create: {} },
      },
      update: {},
    });
    // Keep registration responses indistinguishable for existing and new emails.
    return this.requestOtp({ email: input.email }, ipAddress);
  }

  async requestOtp(input: RequestOtpInput, ipAddress: string): Promise<{ sentTo: string; expiresAt: string; devCode?: string }> {
    const user = await this.prisma.user.findUnique({ where: { email: input.email } });
    const now = new Date();
    const requestIpHash = createHmac("sha256", env.JWT_SECRET).update(ipAddress || "unknown").digest("hex");
    const windowStart = new Date(now.getTime() - 60 * 60_000);
    const code = String(randomInt(100000, 1000000));
    const expiresAt = new Date(now.getTime() + env.OTP_TTL_MINUTES * 60_000);

    // Counting and inserting must be atomic per e-mail/IP, otherwise two
    // concurrent requests both observe a count below the limit and both pass.
    // The two advisory locks are always taken in the same order to avoid
    // deadlocks between requests from the same address for different e-mails.
    await this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`otp:email:${input.email}`}, 0))`;
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`otp:ip:${requestIpHash}`}, 0))`;

      const emailRequests = await tx.verificationCode.count({
        where: { email: input.email, createdAt: { gte: windowStart } },
      });
      const ipRequests = await tx.verificationCode.count({
        where: { requestIpHash, createdAt: { gte: windowStart } },
      });
      if (emailRequests >= 3 || ipRequests >= 10) throw Errors.rateLimited();

      await tx.verificationCode.updateMany({
        where: { email: input.email, consumedAt: null },
        data: { consumedAt: new Date() },
      });
      await tx.verificationCode.create({
        data: {
          email: input.email,
          codeHash: hashValue(code),
          expiresAt,
          requestIpHash,
          ...(!user ? { consumedAt: now } : {}),
        },
      });
    });

    const mailPreviewUrl = user ? await this.mail.sendOtp(input.email, code) : null;
    return {
      sentTo: input.email,
      expiresAt: expiresAt.toISOString(),
      ...(isDevOtp && user ? { devCode: code } : {}),
      ...(mailPreviewUrl ? { mailPreviewUrl } : {}),
    };
  }

  async verifyOtp(input: VerifyOtpInput): Promise<Session> {
    const record = await this.prisma.verificationCode.findFirst({
      where: { email: input.email, consumedAt: null },
      orderBy: { createdAt: "desc" },
    });
    if (!record || record.expiresAt < new Date() || record.attempts >= 5) throw Errors.invalidCredentials();

    const expectedHash = Buffer.from(record.codeHash, "hex");
    const receivedHash = Buffer.from(hashValue(input.code), "hex");
    if (expectedHash.length !== receivedHash.length || !timingSafeEqual(expectedHash, receivedHash)) {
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

  async refresh(userId: string, currentToken: string): Promise<Session> {
    const next = await this.createSession(userId);
    await this.prisma.session.deleteMany({ where: { userId, tokenHash: hashToken(currentToken) } });
    return next;
  }

  async logout(userId: string, currentToken: string): Promise<{ success: true }> {
    await this.prisma.session.deleteMany({ where: { userId, tokenHash: hashToken(currentToken) } });
    return { success: true };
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
      // Rows created before T37 may hold a raw number; expose the canonical form.
      phone: user.phone ? (normalizeAngolaPhone(user.phone) ?? user.phone) : null,
      role: user.role,
      isVerified: user.isVerified,
      providerIsVerified: user.provider?.isVerified ?? false,
      city: user.profile?.city ?? null,
      neighborhood: user.profile?.neighborhood ?? null,
      locationConsentAt: user.profile?.locationConsentAt ?? null,
      locationSource: (user.profile?.locationSource as "device" | "manual" | null) ?? null,
      avatarUrl: user.profile?.avatarUrl ?? null,
      providerId: user.provider?.id ?? null,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const current = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: { profile: true },
    });
    const now = new Date();
    const previousCity = current.profile?.city ?? null;
    const previousNeighborhood = current.profile?.neighborhood ?? null;
    const nextCity = input.city !== undefined ? input.city : previousCity;
    const nextNeighborhood = input.neighborhood !== undefined ? input.neighborhood : previousNeighborhood;
    const locationInput = input.city !== undefined || input.neighborhood !== undefined;
    // Clearing both values is an explicit revocation, not an empty selection.
    const revokingLocation = input.city === null && input.neighborhood === null;
    const hadLocation = Boolean(
      previousCity || previousNeighborhood || current.profile?.locationConsentAt,
    );
    const locationChanged =
      locationInput && (nextCity !== previousCity || nextNeighborhood !== previousNeighborhood);
    const locationSource = input.locationSource ?? "manual";
    const phoneChanged = input.phone !== undefined && input.phone !== current.phone;

    const profileData = {
      ...(input.city !== undefined ? { city: input.city } : {}),
      ...(input.neighborhood !== undefined ? { neighborhood: input.neighborhood } : {}),
      ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
      ...(revokingLocation
        ? { locationConsentAt: null, locationSource: null, locationRevokedAt: now }
        : locationChanged
          ? { locationConsentAt: now, locationSource, locationRevokedAt: null }
          : {}),
    };

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
        },
      });
      await tx.userProfile.upsert({
        where: { userId },
        create: { userId, ...profileData },
        update: profileData,
      });

      if (phoneChanged) {
        await tx.auditLog.create({
          data: {
            actorId: userId,
            action: "profile.phone_changed",
            entityType: "user",
            entityId: userId,
            metadata: { from: maskPhone(current.phone), to: maskPhone(input.phone) },
          },
        });
      }

      if (revokingLocation && hadLocation) {
        await tx.auditLog.create({
          data: {
            actorId: userId,
            action: "location.revoked",
            entityType: "user_profile",
            entityId: userId,
            metadata: { source: current.profile?.locationSource ?? null },
          },
        });
      } else if (locationChanged) {
        await tx.auditLog.create({
          data: {
            actorId: userId,
            action: "location.updated",
            entityType: "user_profile",
            entityId: userId,
            metadata: { city: nextCity, neighborhood: nextNeighborhood, source: locationSource },
          },
        });
      }
    });

    return this.me(userId);
  }

  private async createSession(userId: string): Promise<Session> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        provider: { select: { isVerified: true } },
        profile: { select: { city: true, neighborhood: true } },
      },
    });
    // A unique jti keeps two sessions created in the same second distinct.
    const token = jwt.sign({ sub: userId, jti: randomUUID() }, env.JWT_SECRET, {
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
        providerIsVerified: user.provider?.isVerified ?? false,
        city: user.profile?.city ?? null,
        neighborhood: user.profile?.neighborhood ?? null,
      },
    };
  }
}
