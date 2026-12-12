# Ngala boba — MVP

**Produto:** Ngala boba  
**Documento:** Minimum Viable Product (MVP)  
**Mercado inicial:** Angola — zonas-piloto seleccionadas de Luanda  
**Base:** Product Definition Document (PD.md)

---

## 1. Objectivo do MVP

Disponibilizar uma primeira versão funcional da Ngala boba que permita ligar clientes a profissionais de beleza e cuidados pessoais, através de dois modelos de contratação:

- **Reserva directa:** o cliente procura um serviço, consulta profissionais e solicita uma reserva.
- **Pedido sob demanda:** o cliente publica o serviço de que necessita e recebe propostas de profissionais.

O MVP deve validar a procura, a capacidade de resposta dos profissionais e a execução dos principais fluxos de contratação numa área geográfica limitada.

## 2. Plataformas a entregar

- **Aplicação mobile do cliente:** descoberta, contratação e acompanhamento dos serviços.
- **Aplicação mobile do profissional:** apresentação dos serviços e gestão dos pedidos e reservas.

## 3. Âmbito funcional

### 3.1. Aplicação do cliente

O cliente deve conseguir:

1. Criar uma conta e gerir o seu perfil.
2. Consultar as categorias e os serviços disponíveis.
3. Pesquisar serviços e aplicar filtros básicos.
4. Consultar perfis e portefólios dos profissionais.
5. Solicitar uma reserva directamente a um profissional.
6. Publicar um pedido de serviço, indicando a necessidade.
7. Receber e consultar propostas de profissionais.
8. Escolher uma proposta e acompanhar a contratação.
9. Consultar o histórico de pedidos e reservas.
10. Receber notificações relacionadas com os seus pedidos e reservas.
11. Avaliar o profissional após a conclusão do serviço.

### 3.2. Aplicação do profissional

O profissional deve conseguir:

1. Criar uma conta e submeter os dados necessários à verificação.
2. Criar e actualizar o seu perfil profissional.
3. Adicionar trabalhos ao seu portefólio.
4. Cadastrar serviços, respectivos preços e duração estimada.
5. Definir horários e zonas de atendimento.
6. Receber e consultar pedidos de clientes.
7. Enviar propostas para os pedidos recebidos.
8. Consultar e gerir as reservas.
9. Confirmar a conclusão dos serviços.
10. Consultar o histórico e receber notificações relacionadas com a sua actividade.

### 3.3. Usabilidade e melhorias incluídas nesta entrega

As seguintes melhorias passam a fazer parte do escopo e são executadas nas tarefas T36–T46 de `docs/task.md`:

1. Terminar sessão disponível para cliente, profissional e administrador, com revogação real da sessão.
2. Número de telefone obrigatório no registo e no perfil, validado e normalizado para o formato de Angola (`+2449XXXXXXXX`).
3. Partilhar no WhatsApp o perfil de um profissional e um pedido, através de links opacos que expõem apenas dados públicos.
4. Anexar imagens de referência a um pedido, visíveis para o cliente e para os profissionais elegíveis.
5. Obter a localização automaticamente quando o utilizador permitir, guardar a escolha e não voltar a apresentar o ecrã de localização a cada login; voltar a pedir apenas no ponto de uso (pesquisa, pedido ou proposta).
6. Mapa estático na aplicação com marcação do local acordado do serviço, com alternativa em texto quando não há coordenadas.
7. Recurso de áudio como anexo de pedido e/ou apresentação do profissional, com reprodução na aplicação. O uso exacto de “serviço audomício” ainda precisa de decisão de produto; nenhum código é escrito antes dessa decisão.
8. Base de dados PostgreSQL + PostGIS executada em Docker, com migrations, seed e credenciais de teste documentadas em `docs/user-account.md`.
9. Seed coerente com dados suficientes para testar os fluxos e estados da aplicação, sem dados de demonstração em produção.
10. Modo de atendimento explícito em cada serviço e pedido — **No estabelecimento**, **Ao domicílio** ou **Ambos** — com pré-selecção do serviço no pedido e migração de registos antigos para `ESTABLISHMENT`. Não altera preço nem disponibilidade; a morada estruturada continua fora do MVP.

Regras destas melhorias: localização e partilha dependem de consentimento e podem ser revogadas; ficheiros e áudio pertencem ao utilizador que os enviou; o mapa não é rastreamento em tempo real; links de partilha expiram e podem ser revogados.

### 3.4. Privacidade, consentimento e auditoria

- **Localização.** Guardar uma zona de pesquisa registra `locationConsentAt`, a origem (`device` ou `manual`) e limpa qualquer revogação anterior; `GET /auth/me` devolve esses campos e `C30` mostra a data do consentimento. Revogar em `C30` (`PATCH /auth/me` com `city` e `neighborhood` nulos) apaga a zona guardada, anula o consentimento e grava `location.revoked` em `AuditLog`. Na mesma sessão a app não volta a ler a posição em silêncio; o ponto de uso seguinte volta a mostrar o pedido de autorização/fallback manual. A localização nunca é partilhada com profissionais nem enviada para respostas públicas.
- **Partilha.** Os links são opacos, guardados só como hash, expiram (30 dias para perfil, 14 para pedido) e podem ser revogados pelo dono. Criação e revogação ficam em `AuditLog`. As páginas e o JSON públicos não contêm telefone, e-mail, coordenadas exactas, cliente, propostas nem reservas; um link revogado ou expirado responde 410.
- **Telefone.** É obrigatório, validado e normalizado para `+2449XXXXXXXX`. Uma alteração fica em `AuditLog` (`profile.phone_changed`) com valores mascarados; o número completo só é devolvido ao próprio em `GET /auth/me` e, na reserva, a quem já tem acesso ao detalhe protegido.
- **Ficheiros.** Cada `File` tem dono (`uploadedBy`); imagens de referência só são visíveis ao cliente dono do pedido, ao profissional candidato e à administração, e são guardadas sem EXIF/GPS. Os URLs de perfil/portefólio são públicos por desenho (imagem de apresentação). O áudio, enquanto a decisão de produto da T42 estiver pendente, não é implementado; quando existir seguirá os mesmos controlos de dono, MIME/tamanho/duração e visibilidade.
- **Respostas públicas.** Listagens e detalhe público de profissionais expõem zona/endereço em texto e etiquetas de localização, não `latitude`/`longitude`; o pedido expõe o centro do bairro. As coordenadas exactas do estabelecimento existem apenas no detalhe protegido da reserva. A página de partilha é a superfície pública mais restrita.
- **Logs e monitorização.** Os logs de erro e aviso incluem apenas método, rota sem query string, estado, código, `request_id` e id do utilizador; nunca corpo, telefone, áudio, conteúdo de imagem ou tokens. O Sentry recebe o mesmo contexto e descarta `request` e breadcrumbs antes do envio.
- **Auditoria.** As acções sensíveis desta iteração ficam em `AuditLog` com actor e data: `share_link.created`, `share_link.revoked`, `profile.phone_changed`, `location.updated` e `location.revoked`, a par das acções operacionais já existentes. A administração consulta-as em `GET /admin/audit`.

## 4. Categorias iniciais

O catálogo inicial deve concentrar-se nas seguintes categorias:

- Barbearia e cuidados masculinos.
- Cabeleireiro, penteados e tranças.
- Manicure e pedicure.
- Aplicação e manutenção de perucas.
- Maquilhagem e preparação para eventos.

A disponibilização efectiva deve respeitar a existência de profissionais aptos a prestar os serviços nas zonas-piloto.

## 5. Fluxos principais

### 5.1. Reserva directa

1. O cliente consulta uma categoria ou pesquisa um serviço.
2. O cliente consulta os profissionais disponíveis no catálogo.
3. O cliente analisa o perfil, portefólio, preço e informação do serviço.
4. O cliente solicita uma reserva.
5. O profissional recebe e gere a solicitação.
6. A reserva é acompanhada na plataforma até à conclusão.
7. O profissional confirma a conclusão do serviço.
8. O cliente pode submeter uma avaliação.

### 5.2. Pedido sob demanda

1. O cliente publica um pedido com a descrição da necessidade.
2. Os profissionais elegíveis recebem ou consultam o pedido.
3. Os profissionais interessados enviam propostas.
4. O cliente consulta as propostas recebidas.
5. O cliente escolhe uma proposta.
6. A contratação passa a ser acompanhada como reserva.
7. O profissional confirma a conclusão do serviço.
8. O cliente pode submeter uma avaliação.

### 5.3. Entrada de um profissional

1. O profissional cria uma conta.
2. Submete os dados necessários à verificação.
3. A administração analisa o registo.
4. A administração aprova ou rejeita o profissional.
5. Após aprovação, o profissional pode disponibilizar o perfil, portefólio e catálogo de serviços na plataforma.

## 6. Pagamentos e comissões

A questão de pagamento foi retirada do MVP por agora (decisão de 5 de dezembro de 2026): não há pedido nem registo de pagamento na app. A reserva mostra o valor acordado e o cliente combina o pagamento directamente com o profissional. Os registos `Payment` que já existam ficam apenas como histórico para leitura/administração, sem novas escritas a partir do mobile. Comissões continuam fora do MVP.

O MVP não inclui processamento financeiro automatizado, liquidação automática aos profissionais ou reconciliação automática.

## 7. Regras essenciais

- Apenas profissionais aprovados pela administração podem disponibilizar serviços e receber oportunidades na plataforma.
- Os serviços publicados devem apresentar preço ou modalidade de orçamento e duração estimada.
- Os horários e as zonas de atendimento definidos pelo profissional devem ser considerados na contratação.
- Uma reserva só deve ser confirmada depois de validada a disponibilidade do profissional.
- O cliente deve poder consultar as propostas recebidas antes de seleccionar uma.
- A avaliação deve estar associada a um serviço concluído.
- As denúncias devem poder ser consultadas e tratadas pela administração.
- As operações administrativas relevantes devem respeitar os perfis e permissões de acesso.

## 8. Requisitos técnicos e operacionais mínimos

A entrega deve assegurar:

- Autenticação e gestão de sessões.
- Autorização por perfil: cliente, profissional e administrador.
- Protecção dos dados e dos acessos.
- API e persistência dos dados necessários aos fluxos do MVP.
- Armazenamento de imagens de perfil e portefólio.
- Pesquisa por categoria e localização, com filtros básicos.
- Paginação e carregamento progressivo de resultados.
- Prevenção de reservas duplicadas.
- Tratamento de erros e falhas de conectividade.
- Notificações relativas aos pedidos e reservas.
- Registo e monitorização de erros e operações críticas.
- Backups e capacidade de recuperação dos dados.
- Sessão terminável em todos os perfis, com revogação no servidor e limpeza no dispositivo.
- Validação do telefone no formato de Angola e normalização para `+2449XXXXXXXX`.
- Consentimento de localização com escolha guardada, revogação e alternativa manual.
- Partilha controlada de perfis e pedidos, com links opacos, expiração e revogação.
- Upload e validação de imagens de referência e de áudio, com dono e visibilidade definidos.
- Mapa estático do local acordado, acessível também em texto, implementado com `react-native-maps` (biblioteca obrigatória para toda a aplicação; ver T105).
- Base de dados em Docker com PostGIS e seed de teste documentado.

## 9. Fora do âmbito do MVP

Os seguintes elementos não fazem parte desta entrega:

- Pesquisa visual com inteligência artificial.
- Rastreamento em tempo real (o mapa do MVP é estático e mostra apenas o local acordado).
- Feed social, seguidores ou partilha pública com identidade do utilizador; a partilha permitida é apenas de perfil/pedido por link opaco.
- Programa avançado de recompensas e fidelização.
- Marketplace de produtos.
- Planos e assinaturas complexos.
- Gestão empresarial avançada, incluindo gestão de equipas e estabelecimentos.
- Expansão internacional automatizada e operação multi-país.
- Integrações financeiras complexas sem parceiro validado.
- Integração automatizada com prestadores de pagamento.
- Reembolsos, estornos, liquidação e reconciliação automáticas.
- Recomendações inteligentes e funcionalidades avançadas de pesquisa.
- Pacotes de serviços, pedidos para eventos e serviços para grupos.
- Destaques patrocinados.
- Estatísticas e ferramentas avançadas de gestão profissional.

## 10. Critérios de conclusão do MVP

O MVP considera-se entregue quando:

- [x] Um cliente consegue criar conta e gerir o seu perfil.
- [x] O cliente consegue consultar categorias, pesquisar serviços e aplicar filtros básicos.
- [x] O cliente consegue consultar perfis e portefólios de profissionais aprovados.
- [x] O cliente consegue solicitar uma reserva directa.
- [x] O cliente consegue publicar um pedido, receber propostas e seleccionar uma.
- [x] O cliente consegue acompanhar pedidos e reservas, consultar o histórico e receber notificações.
- [x] O cliente consegue avaliar um serviço concluído.
- [x] Um profissional consegue registar-se e submeter os dados para verificação.
- [x] A administração consegue aprovar ou rejeitar profissionais.
- [x] Um profissional aprovado consegue gerir o perfil, portefólio, serviços, preços, duração, horários e zonas de atendimento.
- [x] O profissional consegue receber pedidos, enviar propostas, gerir reservas e confirmar a conclusão dos serviços.
- [x] A administração consegue gerir categorias e serviços, consultar pedidos e reservas e tratar denúncias.
- [x] A reserva e a avaliação funcionam sem pedir nem registar pagamento na aplicação; o valor acordado continua visível.
- [x] A plataforma disponibiliza relatórios operacionais básicos.
- [x] Os acessos estão protegidos por autenticação e permissões adequadas.
- [x] Os fluxos críticos tratam erros e evitam reservas duplicadas.
- [x] Cliente, profissional e administrador conseguem terminar sessão e a sessão antiga deixa de funcionar.
- [x] O registo exige telefone válido de Angola e o perfil mostra o número normalizado.
- [x] Um perfil e um pedido podem ser partilhados no WhatsApp sem revelar contactos ou localização exacta.
- [x] Um pedido pode incluir imagem de referência e essa imagem é visível para o profissional elegível.
- [x] A localização é obtida com consentimento, não é pedida a cada login e pode ser revogada.
- [x] A reserva e a proposta aceite mostram o local acordado num mapa estático e em texto.
- [ ] O recurso de áudio acordado pode ser enviado e reproduzido.
- [ ] A base arranca em Docker com PostGIS, migrations e seed, e as contas de teste estão em `docs/user-account.md`.

---

## 11. Comportamento esperado dos fluxos (clarificações)

Esta secção responde às perguntas operacionais que o MVP não explicitava, de modo a que o comportamento da aplicação seja inequívoco para cliente, profissional e administração.

### 11.1. Depois de uma proposta ser aceite

- O cliente aceita uma proposta pendente e válida.
- A aplicação cria uma **reserva** com estado `confirmed` (a proposta já foi validada quanto a disponibilidade, preço e duração).
- O pedido (`ServiceRequest`) passa a `closed` e as restantes propostas pendentes passam a `closed`.
- O profissional recebe a notificação `proposal_accepted` com o identificador da reserva.
- A reserva segue o mesmo ciclo de vida das reservas directas: acompanhamento, conclusão pelo profissional, avaliação pelo cliente.
- O cliente pode cancelar/reagendar enquanto o estado for `pending`/`confirmed` (sujeito à janela de cancelamento gratuito).

### 11.2. Expiração e renovação de pedidos/propostas

- **Proposta:** tem `validUntil`; ao expirar passa a `expired` (lazy, na próxima leitura) e deixa de poder ser aceite; o cliente é informado.
- **Pedido:** não expira automaticamente no MVP; o cliente pode fechá-lo manualmente (cancelar pedido). A renovação é feita publicando um novo pedido (não há "renovar" automático).
- **Reserva pendente (hold):** expira aos 15 minutos se não for confirmada pelo profissional, libertando o horário.

### 11.3. Dados de registo e autenticação

- No MVP o registo recolhe **e-mail, nome completo e telefone** (validado/normalizado para `+2449XXXXXXXX`). **Não** recolhe género nem data de nascimento.
- A autenticação é **apenas por código OTP por e-mail**. Autenticação social (Google/Apple/Facebook) **não** faz parte do MVP.
- A criação de conta de profissional cria sempre uma conta `customer` com `role` posteriormente alterado após submissão/aprovação da verificação (ver T05/T18).

### 11.4. Como saber de um novo pedido / novo serviço

- **Profissional:** recebe notificação in-app `request_published` quando é candidato elegível; consulta o inbox em `GET /requests/inbox` (paginado). Não há push remoto no MVP.
- **Cliente:** recebe notificação in-app quando recebe uma proposta (`proposal_received`) e quando a reserva é confirmada/concluída; consulta `C28`.
- A app não usa polling em background; as notificações são carregadas ao abrir o ecrã e após acções relevantes.

### 11.5. Atraso, no-show e reclamação

- Se o profissional não comparecer no horário combinado, o cliente pode **cancelar** a reserva (enquanto `pending`/`confirmed`) e **abrir uma denúncia** (`SupportTicket`) com descrição.
- A avaliação (`Review`) só é possível após o serviço estar `completed`; não existe avaliação de "não realizado".
- O MVP **não** tem fluxo automático de compensação/reembolso; a denúncia é tratada manualmente pela administração.

### 11.6. Conclusão do serviço: quem termina e como evitar fraude

- **Apenas o profissional** (ou admin) pode chamar `complete` (transição `confirmed`/`in_progress` → `completed`).
- O cliente **não** pode marcar a conclusão; evita que o cliente fraudulamente declare concluído sem pagamento.
- Mitigações contra fraude do profissional: (a) o cliente pode cancelar antes da conclusão; (b) o cliente pode abrir denúncia; (c) a avaliação é pública e afecta a reputação; (d) a administração consulta o histórico de estados.
- O MVP **não** implementa confirmação dupla (cliente confirma recepção) nem temporizador automático; fica como melhoria futura (ver T97).

### 11.7. Conflito de horários e concorrência

- Reservar um horário já ocupado devolve `409 BOOKING_SLOT_UNAVAILABLE`.
- Duas tentativas simultâneas no mesmo intervalo: a transacção com `assertBookingAvailability` garante que apenas uma sucede; a outra recebe 409.
- A janela de disponibilidade considera horários semanais, excepções, bloqueios e reservas activas (`pending`/`confirmed`/`in_progress`).

### 11.8. Estados de carregamento (spinner vs skeleton)

- **Spinner** é usado quando o conteúdo final é desconhecido ou a operação é curta (login, envio de formulário, acções pontuais).
- **Skeleton** deve ser usado em ecrãs de listagem/detalhe onde a estrutura é conhecida (home, perfil, histórico, inbox) para reduzir percepção de espera. A inconsistência actual é uma melhoria de UX (ver T98).

### 11.9. Atendimento ao domicílio e contagem de tempo

- O MVP permite apenas modalidade **`salon`** (no estabelecimento). O atendimento ao domicílio foi removido do âmbito (ver §9, fora do MVP).
- Os campos `serviceMode` (`ESTABLISHMENT`/`HOME`/`BOTH`), `travelKz`, `distanceKm` e `homeSurcharge*` existem no schema mas **não** são usados no fluxo do MVP.
- Quando (futuro) existir atendimento ao domicílio, a contagem de tempo do serviço começa no momento em que o profissional marca "início" (não na deslocação); a deslocação é cobrada à parte (`travelKz`) e não conta para a duração do serviço.

### 11.10. Cancelamento de reserva

- Cliente ou profissional podem cancelar enquanto o estado for `pending` ou `confirmed`.
- Cancelamento gratuito até `CANCEL_HOURS` antes do início; fora dessa janela pode haver penalidade operacional (manual).
- Após `completed` não é possível cancelar.

### 11.11. Notificações e descoberta de novos pedidos

- Ver §11.4. Adicionalmente: a app não recebe push em background; o utilizador deve abrir a app para ver notificações. O contador de não lidas é actualizado ao carregar `C28`/ecrã do profissional.

## 12. Perguntas em aberto para decisão de produto

As seguintes perguntas ainda não têm resposta no MVP e devem ser decididas antes de implementação:

1. O pedido deve ter data de expiração automática? Se sim, quantos dias?
2. Deve existir "renovar pedido" ou apenas criar um novo?
3. O registo deve recolher género e data de nascimento? → **Decisão:** Não. Apenas e-mail, nome e telefone (ver §11.3).
4. A autenticação social é desejável no MVP? → **Decisão:** Não. Apenas OTP por e-mail (ver §11.3).
5. Deve existir confirmação dupla de conclusão? → **Decisão:** Sim, implementado (T97): `complete` → `awaiting_confirmation`, cliente confirma/contesta, auto-complete em 24h.
6. Em caso de no-show do profissional, deve haver reembolso/compensação automática? → **Decisão:** Não. Apenas denúncia manual + no-show flag (T101).
7. A deslocação deve contar para o tempo total esperado do serviço? → **Decisão:** Separada (ver §11.9); atendimento ao domicílio fora do MVP.
8. Deve existir temporizador/contagem decrescente visível? → **Decisão:** Não no MVP; apenas estado `in_progress` (T100).
9. Quem pode terminar em caso de desacordo (mediação)? → **Decisão:** Administração trata via `SupportTicket` (T13).
10. Deve existir rastreamento em tempo real da deslocação? → **Decisão:** Não (fora do MVP, ver §9).
11. Como o cliente sabe que o profissional está a caminho? → **Decisão:** Notificação `booking_started` (T100).
12. Deve existir chat/mensagens? → **Decisão:** Não (fora do MVP, ver §9).
13. Os ecrãs de listagem devem usar skeleton em vez de spinner? → **Decisão:** Sim, skeleton em listagens/detalhe, spinner em acções (T98/T104).
14. O áudio como anexo (T42) deve ser implementado? → **Pendente** de decisão de produto.

---

**Princípio de controlo do âmbito:** qualquer funcionalidade que não esteja explicitamente identificada neste documento deve ser considerada fora do MVP, salvo decisão de âmbito aprovada.
