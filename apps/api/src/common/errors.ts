import { HttpException, HttpStatus } from "@nestjs/common";

export class AppError extends HttpException {
  constructor(
    public readonly code: string,
    message: string,
    status: HttpStatus = HttpStatus.BAD_REQUEST,
    public readonly details: unknown = null,
  ) {
    super({ code, message, details }, status);
  }
}

export const Errors = {
  validation: (message: string) =>
    new AppError("VALIDATION_ERROR", message, HttpStatus.BAD_REQUEST),
  rateLimited: () =>
    new AppError("RATE_LIMITED", "Demasiados pedidos. Tenta novamente mais tarde.", HttpStatus.TOO_MANY_REQUESTS),
  invalidCredentials: () =>
    new AppError("INVALID_CREDENTIALS", "Código inválido ou expirado.", HttpStatus.BAD_REQUEST),
  alreadyRegistered: () =>
    new AppError("EMAIL_ALREADY_REGISTERED", "Já existe uma conta com este e-mail.", HttpStatus.CONFLICT),
  notFound: (entity: string) =>
    new AppError("NOT_FOUND", `${entity} não encontrado.`, HttpStatus.NOT_FOUND),
  forbidden: () =>
    new AppError("FORBIDDEN", "Não tens permissão para realizar esta operação.", HttpStatus.FORBIDDEN),
  slotUnavailable: () =>
    new AppError(
      "BOOKING_SLOT_UNAVAILABLE",
      "O horário seleccionado já não está disponível.",
      HttpStatus.CONFLICT,
    ),
  duplicateBooking: () =>
    new AppError("DUPLICATE_BOOKING", "Já existe uma reserva para este horário.", HttpStatus.CONFLICT),
  proposalExpired: () =>
    new AppError("PROPOSAL_EXPIRED", "Esta proposta já não é válida.", HttpStatus.CONFLICT),
  proposalClosed: () =>
    new AppError("PROPOSAL_CLOSED", "Esta proposta já foi encerrada.", HttpStatus.CONFLICT),
  reviewNotEligible: () =>
    new AppError(
      "REVIEW_NOT_ELIGIBLE",
      "Só podes avaliar serviços concluídos através da plataforma.",
      HttpStatus.BAD_REQUEST,
    ),
  idempotencyConflict: () =>
    new AppError(
      "IDEMPOTENCY_CONFLICT",
      "Esta operação já foi executada com outros dados.",
      HttpStatus.CONFLICT,
    ),
};
