# TEST-MATRIX — ngala_boba

Matriz de cobertura por módulo e prioridade. Referência: `docs/testing/TEST-PLAN.md` secção 10.

| Módulo | Cenários positivos | Cenários negativos | Prioridade |
|---|---|---|---|
| Autenticação | registo válido, OTP válido, login, sessão persistente, logout | email inválido/duplicado, OTP inválido/expirado, token inválido, rota protegida | P0 |
| Perfil cliente | criar/actualizar, localização | campos inválidos, sem sessão | P1 |
| Catálogo/descoberta | listar categorias, pesquisar, filtrar, paginar | filtros inválidos, profissional não aprovado invisível | P1 |
| Perfil profissional | criar/actualizar, foto, portefólio, zonas | outro utilizador 403, não aprovado invisível | P1 |
| Disponibilidade | criar horário/excepção/bloqueio, slots | horas inválidas, sobreposição, 403 | P0 |
| Reserva directa | criar, confirmar, iniciar, concluir, cancelar, reagendar | conflito, profissional ocupado, estado inválido, 403/401 | P0 |
| Pedido/proposta | publicar, propor, aceitar, fechar | não elegível, expirada, conflito | P1 |
| Pagamento operacional | registar, confirmar, falhar | duplicado, 403 | P1 |
| Avaliação | criar em completed, listar | em estado não completed, duplicada | P1 |
| Verificação | submeter, aprovar, rejeitar | segundo pendente, 403 | P1 |
| Administração | listar, moderar, relatório, auditoria | não-admin 403 | P1 |
| Notificações | listar, contagem, marcar lida, eventos | ownership, paginação | P1 |
| Partilha | criar, listar, revogar, acesso público | expirada/revogada | P2 |
| Ficheiros | upload válido | tipo/tamanho inválido, não autenticado | P1 |
| Concorrência | reserva concorrente, provider busy, lock | duplicação | P0 |
