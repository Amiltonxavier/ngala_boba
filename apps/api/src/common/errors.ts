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
  validation: (message: string, details: unknown = null) =>
    new AppError("VALIDATION_ERROR", message, HttpStatus.BAD_REQUEST, details),
  invalidCursor: () =>
    new AppError(
      "VALIDATION_ERROR",
      "O cursor de paginação não é válido.",
      HttpStatus.BAD_REQUEST,
      [{ field: "cursor", message: "Cursor inválido." }],
    ),
  providerProfileExists: () =>
    new AppError(
      "PROVIDER_PROFILE_EXISTS",
      "Este utilizador já tem um perfil de profissional.",
      HttpStatus.CONFLICT,
    ),
  providerProfileRequired: () =>
    new AppError(
      "PROVIDER_PROFILE_REQUIRED",
      "Cria primeiro um perfil de profissional.",
      HttpStatus.FORBIDDEN,
    ),
  invalidSchedule: (message: string) =>
    new AppError("INVALID_SCHEDULE", message, HttpStatus.BAD_REQUEST, [
      { field: "startTime", message },
    ]),
  scheduleAlreadyExists: () =>
    new AppError(
      "SCHEDULE_ALREADY_EXISTS",
      "Já existe um horário com esta hora de início para este dia.",
      HttpStatus.CONFLICT,
    ),
  scheduleOverlap: () =>
    new AppError(
      "SCHEDULE_OVERLAP",
      "Este horário sobrepõe-se a outro horário activo do mesmo dia.",
      HttpStatus.CONFLICT,
    ),
  invalidScheduleException: (message: string) =>
    new AppError("INVALID_SCHEDULE_EXCEPTION", message, HttpStatus.BAD_REQUEST, [
      { field: "startTime", message },
    ]),
  invalidTimeBlock: (message: string) =>
    new AppError("INVALID_TIME_BLOCK", message, HttpStatus.BAD_REQUEST, [
      { field: "endsAt", message },
    ]),
  serviceModalityUnavailable: () =>
    new AppError(
      "SERVICE_MODALITY_UNAVAILABLE",
      "Este serviço não está disponível na modalidade escolhida.",
      HttpStatus.BAD_REQUEST,
    ),
  modalityUnavailable: () =>
    new AppError("MODALIDADE_INDISPONIVEL", "Este serviço não está disponível na modalidade escolhida.", HttpStatus.BAD_REQUEST),
  outOfRadius: () =>
    new AppError("FORA_DO_RAIO", "O cliente está fora da zona de atendimento ao domicílio.", HttpStatus.UNPROCESSABLE_ENTITY),
  belowMinimum: () =>
    new AppError("ABAIXO_DO_MINIMO", "O valor total está abaixo do mínimo para atendimento ao domicílio.", HttpStatus.BAD_REQUEST),
  invalidPercentage: () =>
    new AppError("PERCENTAGEM_INVALIDA", "A percentagem de acréscimo tem de estar entre 0 e 100.", HttpStatus.BAD_REQUEST),
  invalidPrice: () =>
    new AppError("PRECO_INVALIDO", "O preço base tem de ser maior que zero.", HttpStatus.BAD_REQUEST),
  invalidTravelConfig: (message = "Configuração de deslocação inválida.") =>
    new AppError("CONFIG_DESLOCACAO_INVALIDA", message, HttpStatus.BAD_REQUEST),
  priceChanged: () =>
    new AppError("PRECO_ALTEROU", "O preço foi alterado. Confirma o novo valor antes de continuar.", HttpStatus.CONFLICT),
  modalityWithActiveRequests: () =>
    new AppError("MODALIDADE_COM_PEDIDOS_ACTIVOS", "Não é possível remover uma modalidade com pedidos ou reservas activos.", HttpStatus.CONFLICT),
  timeInPast: () =>
    new AppError(
      "BOOKING_TIME_IN_PAST",
      "Não é possível marcar ou reagendar para um horário no passado.",
      HttpStatus.BAD_REQUEST,
    ),
  bookingStartTooEarly: () =>
    new AppError(
      "BOOKING_START_TOO_EARLY",
      "O serviço só pode ser iniciado a partir da data e hora agendadas.",
      HttpStatus.CONFLICT,
    ),
  providerNotBookable: () =>
    new AppError(
      "PROVIDER_NOT_BOOKABLE",
      "Este profissional não está disponível para reservas.",
      HttpStatus.CONFLICT,
    ),
  bookingOutsideSchedule: () =>
    new AppError(
      "BOOKING_OUTSIDE_SCHEDULE",
      "O horário escolhido está fora da disponibilidade do profissional.",
      HttpStatus.CONFLICT,
    ),
  bookingDayOff: () =>
    new AppError(
      "BOOKING_DAY_OFF",
      "O profissional não trabalha nesta data.",
      HttpStatus.CONFLICT,
    ),
  bookingTimeBlocked: () =>
    new AppError(
      "BOOKING_TIME_BLOCKED",
      "O profissional tem este período bloqueado.",
      HttpStatus.CONFLICT,
    ),
  bookingOutsideServiceArea: () =>
    new AppError(
      "BOOKING_OUTSIDE_SERVICE_AREA",
      "O local do pedido está fora da zona de atendimento do profissional.",
      HttpStatus.UNPROCESSABLE_ENTITY,
    ),
  bookingNotPending: () =>
    new AppError("BOOKING_NOT_PENDING", "Esta reserva já não está pendente.", HttpStatus.CONFLICT),
  bookingNotCancellable: () =>
    new AppError("BOOKING_NOT_CANCELLABLE", "Esta reserva não pode ser cancelada.", HttpStatus.CONFLICT),
  bookingNotReschedulable: () =>
    new AppError("BOOKING_NOT_RESCHEDULABLE", "Esta reserva não pode ser reagendada.", HttpStatus.CONFLICT),
  bookingNotCompletable: () =>
    new AppError("BOOKING_NOT_COMPLETABLE", "A reserva ainda não pode ser concluída.", HttpStatus.CONFLICT),
  bookingProviderBusy: () =>
    new AppError(
      "BOOKING_PROVIDER_BUSY",
      "Já existe um serviço em execução. Conclui-o antes de iniciar outro.",
      HttpStatus.CONFLICT,
    ),
  invalidProposalValidity: () =>
    new AppError(
      "PROPOSAL_INVALID_VALIDITY",
      "A validade da proposta tem de ser futura.",
      HttpStatus.BAD_REQUEST,
    ),
  proposalAlreadySubmitted: () =>
    new AppError(
      "PROPOSAL_ALREADY_SUBMITTED",
      "Já submeteste uma proposta para este pedido.",
      HttpStatus.CONFLICT,
    ),
  reviewAlreadyExists: () =>
    new AppError("REVIEW_ALREADY_EXISTS", "Esta reserva já foi avaliada.", HttpStatus.CONFLICT),
  paymentNotPending: () =>
    new AppError("PAYMENT_NOT_PENDING", "Este pagamento já não está pendente.", HttpStatus.CONFLICT),
  paymentAlreadyExists: () =>
    new AppError("PAYMENT_ALREADY_EXISTS", "Já existe um pagamento para esta reserva.", HttpStatus.CONFLICT),
  paymentBookingClosed: () =>
    new AppError(
      "PAYMENT_BOOKING_CLOSED",
      "Esta reserva já não aceita registo de pagamento.",
      HttpStatus.CONFLICT,
    ),
  paymentAmountMismatch: () =>
    new AppError(
      "PAYMENT_AMOUNT_MISMATCH",
      "O valor indicado não corresponde ao valor acordado da reserva.",
      HttpStatus.BAD_REQUEST,
    ),
  rateLimited: () =>
    new AppError("RATE_LIMITED", "Demasiados pedidos. Tenta novamente mais tarde.", HttpStatus.TOO_MANY_REQUESTS),
  fileRequired: () =>
    new AppError(
      "FILE_REQUIRED",
      "É necessário enviar uma imagem no campo `file`.",
      HttpStatus.BAD_REQUEST,
    ),
  invalidFileType: (message = "Só são aceites imagens JPEG, PNG ou WebP.") =>
    new AppError("INVALID_FILE_TYPE", message, HttpStatus.UNSUPPORTED_MEDIA_TYPE),
  fileTooLarge: (maxBytes: number) =>
    new AppError(
      "FILE_TOO_LARGE",
      `A imagem excede o limite de ${Math.round(maxBytes / (1024 * 1024))} MB.`,
      HttpStatus.PAYLOAD_TOO_LARGE,
    ),
  invalidFileUpload: () =>
    new AppError("INVALID_FILE_UPLOAD", "O envio do ficheiro não é válido.", HttpStatus.BAD_REQUEST),
  imageMetadataMissing: () =>
    new AppError(
      "IMAGE_METADATA_MISSING",
      "As imagens de referência têm de ser enviadas com os metadados removidos.",
      HttpStatus.BAD_REQUEST,
      [{ field: "imageUrls", message: "Reenvia a imagem como referência do pedido." }],
    ),
  fileNotOwned: () =>
    new AppError("FILE_NOT_OWNED", "Este ficheiro não te pertence.", HttpStatus.FORBIDDEN),
  invalidFileUrl: () =>
    new AppError(
      "INVALID_FILE_URL",
      "A URL do ficheiro não corresponde a um upload válido.",
      HttpStatus.BAD_REQUEST,
    ),
  verificationPending: () =>
    new AppError(
      "VERIFICATION_ALREADY_PENDING",
      "Já existe um processo de verificação pendente.",
      HttpStatus.CONFLICT,
    ),
  verificationAlreadyReviewed: () =>
    new AppError(
      "VERIFICATION_ALREADY_REVIEWED",
      "Este processo de verificação já foi decidido.",
      HttpStatus.CONFLICT,
    ),
  invalidCredentials: () =>
    new AppError("INVALID_CREDENTIALS", "Código inválido ou expirado.", HttpStatus.BAD_REQUEST),
  alreadyRegistered: () =>
    new AppError("EMAIL_ALREADY_REGISTERED", "Já existe uma conta com este e-mail.", HttpStatus.CONFLICT),
  notFound: (entity: string) =>
    new AppError("NOT_FOUND", `${entity} não encontrado.`, HttpStatus.NOT_FOUND),
  geographyUnavailable: () =>
    new AppError(
      "GEOGRAPHY_UNAVAILABLE",
      "Ainda não há zonas conhecidas perto desta localização.",
      HttpStatus.NOT_FOUND,
    ),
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
  bookingStartTooLate: () =>
    new AppError(
      "BOOKING_START_TOO_LATE",
      "A janela de início do serviço já foi ultrapassada. Contacta o suporte para reagendar.",
      HttpStatus.CONFLICT,
    ),
  reviewNotEligible: () =>
    new AppError(
      "REVIEW_NOT_ELIGIBLE",
      "Só podes avaliar serviços concluídos através da plataforma.",
      HttpStatus.BAD_REQUEST,
    ),
  shareLimitReached: () =>
    new AppError(
      "SHARE_LINK_LIMIT_REACHED",
      "Criaste demasiados links de partilha. Tenta novamente mais tarde.",
      HttpStatus.TOO_MANY_REQUESTS,
    ),
  shareTargetUnavailable: () =>
    new AppError(
      "SHARE_TARGET_UNAVAILABLE",
      "Este perfil ainda não está visível publicamente.",
      HttpStatus.CONFLICT,
    ),
  shareUnavailable: () =>
    new AppError(
      "SHARE_LINK_UNAVAILABLE",
      "Este link de partilha expirou ou foi revogado.",
      HttpStatus.GONE,
    ),
  idempotencyConflict: () =>
    new AppError(
      "IDEMPOTENCY_CONFLICT",
      "Esta operação já foi executada com outros dados.",
      HttpStatus.CONFLICT,
    ),
};
