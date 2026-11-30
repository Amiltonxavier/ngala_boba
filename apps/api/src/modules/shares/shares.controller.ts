import { Controller, Delete, Get, Inject, Param, Post, Query, Res, Body } from "@nestjs/common";
import type { Response } from "express";
import {
  createShareLinkSchema,
  listShareLinksQuerySchema,
  type CreateShareLinkInput,
  type ListShareLinksQuery,
} from "@ngala/contracts";
import { Protected } from "../../common/roles.decorator";
import { AuthUser } from "../../common/auth.guard";
import { CurrentUser } from "../../common/current-user.decorator";
import { ZodValidationPipe } from "../../common/zod-validation.pipe";
import { UuidPipe } from "../../common/uuid.pipe";
import { Errors } from "../../common/errors";
import { SharesService } from "./shares.service";
import { renderSharePage, renderShareUnavailable } from "./share-page";

@Controller()
export class SharesController {
  constructor(@Inject(SharesService) private readonly shares: SharesService) {}

  @Post("shares")
  @Protected("customer", "provider", "admin")
  create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(createShareLinkSchema)) body: CreateShareLinkInput,
  ) {
    return this.shares.create(user, body);
  }

  @Get("shares")
  @Protected("customer", "provider", "admin")
  list(
    @CurrentUser() user: AuthUser,
    @Query(new ZodValidationPipe(listShareLinksQuerySchema)) query: ListShareLinksQuery,
  ) {
    return this.shares.list(user, query.kind, query.targetId);
  }

  @Delete("shares/:id")
  @Protected("customer", "provider", "admin")
  revoke(@CurrentUser() user: AuthUser, @Param("id", UuidPipe) id: string) {
    return this.shares.revoke(user, id);
  }
}

/** Public, session-free endpoints used by the shared link and its HTML page. */
@Controller()
export class PublicSharesController {
  constructor(@Inject(SharesService) private readonly shares: SharesService) {}

  @Get("public/shares/:token")
  async json(@Param("token") token: string) {
    const result = await this.shares.resolvePublic(token);
    if (result.status === "not_found") throw Errors.notFound("Link de partilha");
    if (result.status === "unavailable") throw Errors.shareUnavailable();
    return result.share;
  }

  @Get("s/:token")
  async page(@Param("token") token: string, @Res() response: Response) {
    const result = await this.shares.resolvePublic(token);
    if (result.status === "not_found") {
      response
        .status(404)
        .type("html")
        .send(renderShareUnavailable("Link inválido", "Este link não existe ou está incompleto."));
      return;
    }
    if (result.status === "unavailable") {
      response
        .status(410)
        .type("html")
        .send(
          renderShareUnavailable(
            "Link indisponível",
            "Este link foi revogado ou expirou. Pede um novo link a quem partilhou.",
          ),
        );
      return;
    }
    response.status(200).type("html").send(renderSharePage(result.share));
  }
}
