import { Body, Controller, Get, Patch, Post, Inject } from "@nestjs/common";
import {
  registerSchema,
  requestOtpSchema,
  verifyOtpSchema,
  RegisterInput,
  RequestOtpInput,
  VerifyOtpInput,
} from "@ngala/contracts";
import { z } from "zod";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { IdentityService } from "./identity.service";

const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).optional(),
  phone: z.string().min(9).max(20).optional(),
  city: z.string().min(2).max(80).optional(),
  neighborhood: z.string().min(2).max(80).optional(),
  avatarUrl: z.url().optional(),
});

@Controller("auth")
export class IdentityController {
  constructor(@Inject(IdentityService) private readonly identity: IdentityService) {}

  @Post("register")
  register(@Body(new ZodValidationPipe(registerSchema)) body: RegisterInput) {
    return this.identity.register(body);
  }

  @Post("otp/request")
  requestOtp(@Body(new ZodValidationPipe(requestOtpSchema)) body: RequestOtpInput) {
    return this.identity.requestOtp(body);
  }

  @Post("otp/verify")
  verifyOtp(@Body(new ZodValidationPipe(verifyOtpSchema)) body: VerifyOtpInput) {
    return this.identity.verifyOtp(body);
  }

  @Get("me")
  @Protected()
  me(@CurrentUser() user: AuthUser) {
    return this.identity.me(user.id);
  }

  @Patch("me")
  @Protected()
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: z.infer<typeof updateProfileSchema>,
  ) {
    return this.identity.updateProfile(user.id, body);
  }

  @Post("refresh")
  @Protected()
  refresh(@CurrentUser() user: AuthUser) {
    return this.identity.refresh(user.id);
  }
}
