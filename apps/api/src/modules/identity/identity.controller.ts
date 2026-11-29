import { Body, Controller, Get, Patch, Post, Inject, Req } from "@nestjs/common";
import type { Request } from "express";
import {
  registerSchema,
  requestOtpSchema,
  updateProfileSchema,
  verifyOtpSchema,
  RegisterInput,
  RequestOtpInput,
  UpdateProfileInput,
  VerifyOtpInput,
} from "@ngala/contracts";
import { AllowUnverified, Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { IdentityService } from "./identity.service";

@Controller("auth")
export class IdentityController {
  constructor(@Inject(IdentityService) private readonly identity: IdentityService) {}

  @Post("register")
  register(@Req() request: Request, @Body(new ZodValidationPipe(registerSchema)) body: RegisterInput) {
    return this.identity.register(body, request.ip ?? request.socket.remoteAddress ?? "unknown");
  }

  @Post("otp/request")
  requestOtp(@Req() request: Request, @Body(new ZodValidationPipe(requestOtpSchema)) body: RequestOtpInput) {
    return this.identity.requestOtp(body, request.ip ?? request.socket.remoteAddress ?? "unknown");
  }

  @Post("otp/verify")
  verifyOtp(@Body(new ZodValidationPipe(verifyOtpSchema)) body: VerifyOtpInput) {
    return this.identity.verifyOtp(body);
  }

  @Get("me")
  @Protected()
  @AllowUnverified()
  me(@CurrentUser() user: AuthUser) {
    return this.identity.me(user.id);
  }

  @Patch("me")
  @Protected()
  @AllowUnverified()
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput,
  ) {
    return this.identity.updateProfile(user.id, body);
  }

  @Post("refresh")
  @Protected()
  @AllowUnverified()
  refresh(@CurrentUser() user: AuthUser, @Req() request: Request) {
    return this.identity.refresh(user.id, request.headers.authorization!.slice(7));
  }

  @Post("logout")
  @Protected()
  @AllowUnverified()
  logout(@CurrentUser() user: AuthUser, @Req() request: Request) {
    return this.identity.logout(user.id, request.headers.authorization!.slice(7));
  }
}
