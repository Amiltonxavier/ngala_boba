# Ngala boba — Plano de entrega do MVP funcional

> **Estado:** plano de execução e critérios de saída
> **Data da auditoria:** 25 de Novembro de 2026
> **Âmbito:** monorepo, aplicação Expo mobile, API NestJS, persistência, operação e qualidade
> **Documentos de produto relacionados:** [`prd.md`](./prd.md), [`architecture.md`](./architecture.md), [`database.md`](./database.md), [`task.md`](./task.md), [`IMPLEMENTATION-LEDGER.md`](./IMPLEMENTATION-LEDGER.md), [`memorias.md`](./memorias.md) e [`relatorio-erros-mobile.md`](./relatorio-erros-mobile.md)

Este documento converte os requisitos e o código actualmente existente num caminho verificável até um MVP que possa ser usado por clientes, profissionais e operadores em Luanda. Uma tela desenhada, um endpoint ou um teste unitário isolado não contam como fluxo funcional: cada capacidade incluída tem de funcionar de ponta a ponta, com dados persistidos, permissões correctas, estados de carregamento/erro e evidência de teste.

## 1. Decisão de produto para a primeira entrega

O MVP é um marketplace de serviços pessoais em Luanda, com três experiências operacionais:

1. **Cliente:** descobre um serviço, reserva-o ou publica um pedido, acompanha o estado e avalia o serviço concluído.
2. **Profissional independente:** cria um perfil, configura serviços e disponibilidade e trata reservas e propostas.
3. **Operação Ngala boba:** verifica profissionais e acompanha contas, catálogo e reservas através da consola administrativa.

A aplicação mobile Expo é a interface principal do cliente e do profissional. A consola web de administração permanece uma ferramenta interna. A primeira operação é limitada a **Luanda e moeda AOA (Kz)**. Os fluxos devem suportar português na interface e inglês nos segmentos técnicos de rota, conforme a convenção da aplicação.

### 1.1 Limites operacionais

- A reserva só é confirmada se o horário continuar disponível no momento da escrita na base de dados.
- O preço acordado, modalidade, adicionais e deslocação ficam registados como snapshot da contratação.
- Os estados de reserva e proposta têm transições explícitas e autorizadas por papel.
- Não existe pagamento dentro da aplicação no MVP: a aplicação não recolhe, inicia, regista nem confirma pagamentos.
- A API é a fonte de verdade; a aplicação não simula sucesso quando uma chamada falha.
- Dados de demonstração são identificados como demonstração e não se confundem com actividade real.
- OTP de produção é enviado por e-mail. `DEV_OTP` e exposição de `devCode` são exclusivos de desenvolvimento/testes.

## 2. O que existe hoje

Esta secção descreve evidência de código encontrada na auditoria. “Existe no código” não significa que o fluxo esteja aceite para lançamento.

| Área | Estado observado | O que falta para considerar pronto |
|---|---|---|
| Monorepo e API | NestJS, prefixo `/api/v1`, Prisma, contratos partilhados, Swagger, envelope uniforme de sucesso/erro e módulos de identidade, catálogo, geografia, profissionais, disponibilidade, reservas, pedidos/propostas, pagamentos, avaliações, notificações e administração. | Executar e validar o ambiente de produção, migrations e integrações reais; completar cobertura de integração e autorização. Os módulos de pagamento existentes ficam desactivados e fora do MVP. |
| Base de dados | Schema Prisma com entidades de identidade, catálogo, profissionais, disponibilidade, reservas, pedidos, pagamentos, comissões, avaliações, notificações e auditoria; seed com categorias, Luanda e contas de demonstração. | Confirmar migrations reproduzíveis em PostgreSQL + PostGIS; validar constraints e concorrência. Tabelas de pagamento/saldo não serão usadas no MVP e não devem receber novos dados de negócio. |
| Autenticação mobile | Registo/login por e-mail e OTP, armazenamento de sessão por plataforma, reenvio de código, validação e perfil básico existem. A implementação actual usa `localStorage` na web e SecureStore em iOS/Android. | Validar web e dispositivo; confirmar recuperação/expiração de sessão, rate limit, logout, estado de conta não verificada e envio SMTP real. `localStorage` não pode ser considerado armazenamento seguro para token numa aplicação web pública. |
| Descoberta mobile | Existem chamadas à API em categorias, pesquisa/listagem de profissionais, detalhe do profissional e detalhe do serviço. | Unificar pesquisa/filtros, localização e modalidade; verificar paginação, imagens, estados vazios/erro e navegação com IDs reais em todos os caminhos. |
| Reservas mobile | A API e o cliente móvel expõem operações de disponibilidade e reserva. Há uma lista de reservas dinâmica, mas a integração do fluxo inteiro não cobre todas as telas de calendário, resumo, confirmação, cancelamento e reagendamento. | Ligar selecção de horário ao preço final, confirmar com idempotência estável, mostrar a reserva criada e completar acompanhamento/cancelamento/reagendamento contra a API. |
| Pedidos e propostas mobile | O cliente já consegue criar um pedido e consultar a lista de pedidos por meio da API; há endpoints para propostas no backend. | Ligar detalhe, propostas recebidas, comparação, aceitação/rejeição, inbox do profissional e conversão da proposta aceite em reserva. |
| Profissional e negócio mobile | As rotas e telas dos perfis profissional e business existem visualmente. | A maior parte das telas de profissional/estabelecimento não está ligada a serviços, horários, reservas, propostas, portefólio ou financeiro reais. O registo e onboarding do profissional precisam de fluxo completo. |
| Administração | Há API administrativa e integração móvel observada no dashboard `A01`. | Ligar apenas as acções MVP: utilizadores/profissionais, categorias/serviços, verificações e reservas. Proteger cada acção por papel e auditar alterações. |
| Interface e navegação | Há 112 telas de referência dos perfis cliente, profissional, business e administração, com rotas e componentes. | Auditar rota por rota. Não tratar a existência de uma tela estática, botão ou imagem placeholder como funcionalidade concluída. Garantir que cada acção ou navega para destino correcto ou mostra indisponibilidade clara. |
| Testes | Existem testes Vitest para envelopes/erros/idempotência da API e utilitários, rotas/design e envelope mobile. CI executa lint, typecheck, testes e build. O ledger documenta um smoke HTTP executado no ambiente de desenvolvimento. | Os testes HTTP ponta a ponta e os cenários de marketplace não estão ainda mantidos como uma suite reproduzível do repositório. CI precisa aplicar schema/seed e executar testes integrados contra PostgreSQL. Faltam testes E2E da aplicação e validação manual em dispositivo. |
| Operação | Existe configuração Docker, workflow CI, scripts de verificação e suporte de OTP em desenvolvimento. | Exercitar deploy real, migrations, SMTP, storage privado de documentos de verificação, backups/restauro, monitorização, alertas e rollback. A auditoria anterior não executou o runtime Docker nem o lançamento. |

**Integrações de API actualmente chamadas pelo mobile observadas no código:** autenticação; categorias; pesquisa e detalhe de profissionais; detalhe de serviço; criação/lista de pedidos; lista de reservas; perfil do utilizador; dashboard administrativo. Os serviços para disponibilidade, avaliações e notificações existem, mas não há evidência de que todas as telas e mutações estejam integradas. As chamadas e telas de pagamento/financeiro não fazem parte do MVP, mesmo que existam serviços ou módulos backend.

## 3. O que deve ficar fora nesta entrega

Os itens abaixo podem existir no schema, nos endpoints ou nas 112 telas de referência. Não devem aumentar o critério de lançamento do MVP inicial.

| Fora do MVP agora | Decisão para a primeira versão |
|---|---|
| Chat em tempo real, anexos e presença online | Usar notificações de estado e dados de contacto apenas quando a operação permitir. Chat requer desenho de segurança, moderação, retenção e suporte próprios. |
| Push remoto e campanhas | Manter notificações in-app e e-mail transaccional essenciais. Push remoto depende de registo/remoção de tokens e validação de entrega em produção. Notificações locais não substituem notificações do servidor. |
| **Todos os pagamentos dentro da aplicação**: checkout, Multicaixa/transferência integrada, cartão, carteira, comprovativo, estado de pagamento, reembolso ou liquidação | **Não haverá qualquer fluxo de pagamento no MVP.** Não recolher nem confirmar pagamento, não criar transacções e não apresentar reserva como paga. O acerto financeiro entre cliente e profissional fica fora da aplicação e segue procedimento operacional separado. |
| Saldo, rendimentos, levantamentos, payout, comissões, taxas e reconciliação financeira | Não apresentar saldo nem permitir levantamento. Não calcular nem cobrar comissão nesta versão. Rever o modelo comercial após o piloto. |
| Favoritos, listas guardadas e alertas para favoritos | Remover da navegação e das rotas do MVP; a descoberta usa pesquisa e categorias. |
| Atendimento ao domicílio, deslocação e serviços em local combinado | No piloto, aceitar apenas atendimento no estabelecimento do profissional. Não oferecer modalidade `home`, calcular deslocação, pedir morada exacta ou mostrar o fluxo `C54`. |
| Matching por IA, recomendações preditivas e preços dinâmicos | Usar filtros e regras determinísticas por categoria, zona, modalidade e disponibilidade. |
| Feed social, seguidores, comentários sociais, lives e comunidades | Não fazem parte da contratação do serviço. |
| Expansão para outras províncias/países, outras moedas e idiomas | Operar inicialmente em Luanda/AOA. Modelar sem bloquear expansão, mas não a testar como requisito de lançamento. |
| Estabelecimentos, equipas, convites, múltiplas filiais, agenda de equipa, folha salarial, POS, stock, ERP e logística | Adiar todo o perfil `business` para depois da validação com profissionais independentes. As rotas `E01–E12` não podem ser renderizadas nesta fase. |
| BI/warehouse, relatórios avançados, segmentação e dashboards analíticos | Usar consultas operacionais básicas e métricas de produto definidas nesta spec. |
| Portefólio com upload pelo profissional e gestão avançada de media | Nesta fase, usar apenas imagens de demonstração ou conteúdo carregado por operação; não expor upload até existir storage seguro, consentimento e moderação. |
| Histórico de pesquisa, preferências extensas, personalização e recomendações | Manter apenas preferências indispensáveis para completar reserva/pedido; sem tracking de pesquisa ou perfilamento. |
| Mapa interactivo, tracking GPS contínuo e navegação até ao profissional | Usar cidade/zona escolhida manualmente. Geolocalização precisa, tracking e direcções ficam fora da primeira versão. |
| Promoções, cupões, referral, subscrições, anúncios e destaque pago | Preços publicados são os únicos valores apresentados; sem campanha ou cobrança promocional. |
| Centro de suporte/ticketing e moderação de denúncias pela aplicação | Disponibilizar contacto operacional simples fora da app; sem workflow completo de tickets, denúncias e moderação nesta fase. |
| Personalização cosmética extensa, gamificação e funcionalidades de retenção não essenciais | Priorizar acessibilidade, clareza de estados e conclusão dos fluxos principais. |
| Suporte offline transaccional | Impedir criação ou alteração de reservas/propostas sem resposta do servidor. Estados de erro de rede continuam a ser apresentados dentro dos fluxos MVP. |

**Permanecem no MVP:** autenticação fiável, descoberta, reserva directa, pedidos/propostas, gestão básica de perfil/serviço/agenda do profissional, estados de contratação, avaliação após serviço concluído, administração mínima e testes integrados. Pagamentos, saldo, comissões, favoritos, chat e business são explicitamente excluídos.

### 3.1 Inventário explícito das rotas e telas

O inventário `C01–C60`, `P01–P24`, `E01–E12` e `A01–A16` é uma biblioteca de referência, não uma lista de funcionalidades aprovadas para lançamento. A allowlist proposta abaixo é a única que pode ser exposta nesta fase. Qualquer rota fora dela deve ser removida do navigator/export ou responder com redirect seguro para uma rota MVP (ou página 404); esconder o botão não basta, pois a URL pode ser introduzida manualmente ou aberta por deep link.

**Cliente — rotas MVP:** `C01–C11`, `C13–C16`, `C18–C23`, `C25–C26`, `C28–C31`, `C37–C38`, `C41`, `C43`, `C45–C46` e `C51–C52`. Aplicar as decisões seguintes: `C02` oferece apenas os perfis cliente e profissional; `C10` lista apenas profissionais independentes; `C13` apenas apresenta portefólio já aprovado, sem upload; `C16` é resumo sem checkout, método, comprovativo ou estado de pagamento; `C18` confirma apenas a criação da reserva e nunca afirma que houve pagamento; `C20` e `C43` não oferecem modalidades fora do estabelecimento; `C28` contém apenas notificações transaccionais necessárias; `C30` limita-se a conta, sessão e privacidade; `C31` só avalia contratação concluída; `C43/C45/C46` aceitam uma proposta e confirmam a contratação, sem pagamento.

**Cliente — não renderizar como tela/rota MVP:**

- `C17` Pagamento; `C39` Comprovativo; `C40` Pagamento não concluído; `C44` Confirmar no Multicaixa.
- `C27` Favoritos.
- `C12` Estúdio Raiz (perfil de estabelecimento/business); `C33` Filtros como tela autónoma; filtros básicos podem existir dentro da pesquisa MVP.
- `C24` Conversa com profissional; `C47` Mensagens; `C57` Conversa após reagendar.
- `C32` Histórico autónomo (o histórico necessário fica dentro de `C25`/`C26`).
- `C42` Ajuda e apoio/ticketing; `C53` Pedido de apoio enviado. Um link de contacto externo não deve criar estas rotas internas.
- `C55–C60` páginas duplicadas de confirmação/estado após reagendar ou cancelar; o resultado deve actualizar `C25`/`C26` e mostrar feedback dentro do próprio fluxo.

**Profissional — rotas MVP:** `P01–P04`, `P06–P15`, `P19–P20` e `P22`. `P21` upload de portefólio é removida; `P19` apenas consulta avaliações reais; `P24` histórico de serviços, se necessário, integra-se em `P14`/`P15`.

**Profissional — não renderizar como tela/rota MVP:** `P05` O meu negócio; `P16` Conversa com cliente; `P17` Rendimentos; `P18` Levantar saldo; `P21` Adicionar ao portefólio; `P23` Levantamento solicitado; `P24` Histórico de serviços autónomo.

O fluxo profissional MVP publica apenas atendimento no estabelecimento. Opções de atendimento ao domicílio ou local combinado não podem aparecer no formulário nem ser aceites pela API nesta fase.

**Business — não renderizar nenhuma rota:** `E01–E12` (registo de estabelecimento, equipa, convites, catálogo/agenda multi-profissional, reservas do espaço, propostas e indicadores/saldo). Não oferecer entrada de perfil business nem deixar estas URLs acessíveis por deep link.

**Admin — rotas MVP:** `A01–A03`, `A05–A08`, `A13–A14`. Ficam limitadas a operações básicas reais e protegidas por papel.

**Admin — não renderizar como tela/rota MVP:** `A04` Estabelecimentos; `A09` Moderação e denúncias; `A10` Comissões e taxas; `A11` Relatórios; `A12` Analisar denúncia; `A15` Rever regras; `A16` Denúncia resolvida.

**Estados, não páginas:** `C34` sem resultados, `C35` sem ligação, `C36` OTP inválido, `C48` carregamento, `C49` sem reservas e `C50` sem propostas são estados condicionais dos respectivos ecrãs MVP, não rotas independentes. Só podem ser mostrados quando o estado real da funcionalidade os exigir; não devem aparecer como páginas de demonstração ou destinos de navegação.

## 4. Fluxos obrigatórios e critérios de aceitação

### 4.1 Cliente: registar, verificar e entrar

- Registar nome, e-mail e telefone opcional; validar campos e devolver erros associados ao campo em vermelho.
- Criar utilizador sem duplicados e enviar OTP por SMTP. Reenvio tem limite e novo código invalida ou controla o anterior conforme a regra de domínio.
- Verificar o OTP e navegar para localização/onboarding; sessão sobrevive a reinício e expira de forma previsível.
- Iniciar sessão com e-mail já registado; e-mail desconhecido não cria uma conta por acidente.
- Logout limpa estado local e rejeita chamadas seguintes sem token.
- API nunca devolve `devCode` em produção; OTP não aparece em logs de produção.

### 4.2 Cliente: descobrir e seleccionar

- Listar categorias e serviços activos, com informação de preço, duração, modalidade e profissional.
- Pesquisar por texto e filtrar por categoria e zona; resultados vazios, falha de rede, carregamento e retry têm UI explícita.
- Abrir perfil profissional e serviço por ID da API, sem conteúdo de demonstração misturado com conteúdo real.
- Fotos têm origem válida, dimensões/formatos limitados e fallback legível; links inválidos não quebram o layout.
- O cliente escolhe cidade/zona manualmente; não pedir GPS nem morada exacta. No piloto, só são pesquisados profissionais com atendimento no próprio estabelecimento.

### 4.3 Cliente e profissional: reserva directa

1. Cliente escolhe um serviço activo, data e slot retornado pelo backend no estabelecimento do profissional.
2. O resumo mostra o preço publicado e a política de cancelamento. Não apresenta checkout, método de pagamento, deslocação ou valor pago.
3. Confirmação envia uma chave de idempotência persistente para a tentativa e recebe uma reserva com ID/estado.
4. Dois pedidos simultâneos para o mesmo slot não podem criar duas reservas. Retry com a mesma chave e payload devolve o mesmo resultado; payload diferente com a mesma chave dá conflito.
5. Cliente vê a reserva em lista/detalhe e consegue cancelar/reagendar apenas nos estados e prazos autorizados.
6. Profissional vê a reserva recebida e actualizações relevantes; pode concluir/cancelar conforme as permissões definidas.
7. A conclusão habilita avaliação única do cliente; uma reserva não concluída/cancelada não pode ser avaliada.

### 4.4 Cliente e profissional: pedido e proposta

- Cliente publica descrição, categoria, zona e data pretendida; os pedidos aceites nesta fase restringem-se a serviços no estabelecimento.
- API cria pedido e atribui apenas a profissionais elegíveis; pedidos privados não vazam para outros clientes.
- Profissional vê inbox filtrado e envia preço, validade e condições.
- Cliente compara propostas e aceita apenas uma. Aceitação concorrente ou proposta expirada não cria contratações duplicadas.
- Proposta aceite cria/relaciona a contratação com snapshots do preço acordado; rejeição/expiração altera estado e gera notificação. Não cria pagamento nem comissão.
- Lista, detalhe e estados são persistidos e recarregáveis após fechar/reabrir a aplicação.

### 4.5 Profissional: onboarding e operação

- Registar ou mudar para perfil profissional através de um fluxo explícito, com papéis controlados na API.
- Completar perfil mínimo: nome público, descrição, categoria, município/zona e dados de contacto permitidos.
- Submeter documentação mínima para verificação por canal seguro; estado pendente, aprovado e rejeitado tem mensagem e possibilidade de corrigir/re-submeter.
- Criar/editar/desactivar serviços com preço inteiro em AOA, duração e adicionais. Publicar apenas atendimento no estabelecimento; remover modalidades `home` e `agreed` da UI.
- Definir horário semanal, excepções e bloqueios; slots apresentados ao cliente derivam desta fonte.
- Consultar e tratar reservas, propostas e avaliações; operações de um profissional não podem ler nem alterar dados de outro.
- Consultar apenas os preços acordados nas contratações. Não apresentar rendimentos, comissões, saldo, payout ou levantamento.

### 4.6 Administração mínima

- Acesso exclusivo ao papel `admin`; negar por padrão a qualquer outro utilizador.
- Dashboard apresenta agregados calculados dos dados reais e informa quando não existem dados.
- Rever documentação com motivo, operador, data e trilho de auditoria.
- Consultar utilizadores, profissionais, categorias/serviços e reservas; permitir acções MVP com confirmação e histórico.
- Não disponibilizar acções destrutivas sem autorização, validação e auditoria.

### 4.7 Critério de saída de cada fluxo

Cada fluxo acima só passa a “concluído” quando: a tela usa API real; payloads e respostas respeitam `packages/contracts`; estados de carregamento/vazio/erro/sucesso estão presentes; a autorização é testada; os dados persistem; existe teste automatizado; e o fluxo foi executado num ambiente integrado com PostgreSQL. Screenshots ou export do bundle, isoladamente, não satisfazem estes critérios.

## 5. Lacunas prioritárias a implementar

### P0 — Bloqueiam qualquer piloto real

1. **Reconciliar a documentação e o estado do mobile.** `memorias.md` descreve uma estrutura anterior (`app/_screens`, `src/lib`) e reporta erros antigos; o código actual está em `src/features`, `src/core`, `src/services`, `src/store` e `src/theme`. Actualizar memória/ledger para reflectir o estado após auditoria e manter `mvp.md` como critérios de saída.
2. **Ambientes e conectividade.** Validar `EXPO_PUBLIC_API_URL` com URL absoluta, host acessível pelo browser/emulador/dispositivo e sufixo `/api/v1`. `localhost` dentro de um telemóvel não aponta para o computador de desenvolvimento. Ter `.env.example` sem segredos e erro de configuração accionável.
3. **Persistência real.** Fixar versão e ambiente suportados, migrations versionadas e executadas no boot/deploy; testar PostgreSQL + PostGIS real. Diagnosticar o `P1001` do histórico garantindo que `DATABASE_URL` aponta para host/porta realmente alcançáveis, sem mascarar falha de DB como erro genérico.
4. **Autenticação de produção.** Exercitar SMTP, geração/hash/expiração/uso único do OTP, rate limit por IP/e-mail, enumeração de contas, refresh, revogação, logout e guarda por papel. `DEV_OTP=true` proibido fora do ambiente de teste.
5. **Fluxo cliente completo.** Ligar telas de data/horário, resumo sem checkout, criação, confirmação, lista, detalhe, cancelar/reagendar e avaliação aos endpoints.
6. **Fluxo de profissional.** Implementar autenticação/seleção de papel, onboarding, perfil, verificação, catálogo, agenda, reservas e propostas. Hoje as telas existem, mas não há integração observada equivalente ao lado cliente.
7. **IDs e navegação.** Passar IDs reais entre telas; retirar texto, preço, data e referências hardcoded das telas dinâmicas; garantir back/replace não perde o estado do fluxo nem cria loops. Aplicar allowlist por papel antes de renderizar qualquer rota.
8. **Ficheiros de verificação.** Definir storage privado para documentos de verificação, upload autenticado, validação MIME/tamanho, acesso temporário e remoção/retenção. Upload de portefólio e imagens pelo utilizador está fora do MVP; usar somente media já aprovada ou assets de demonstração identificados.
9. **Erros e observabilidade.** Preservar códigos do envelope, mostrar mensagens úteis e dados de validação por campo; não expor stack trace, PII ou segredos. Adicionar health/readiness para API e DB, logs com request/correlation ID e alertas para erros de OTP/reserva.
10. **Testes integrados.** Criar suite versionada no repositório para API e mobile. O smoke citado no ledger correu a partir de script temporário em `/tmp`, logo não é uma verificação reproduzível pelo próximo contribuinte nem pela CI.

### P1 — Necessário para operação do piloto

- Inbox de notificações vindo da API, marcar como lida e conteúdo correspondente ao estado de negócio; e-mail transaccional para OTP e eventos críticos.
- Regras claras e testadas para cancelamento, reagendamento, conclusão e não comparência. O acerto financeiro entre as partes é tratado fora da app e não é registado no produto.
- Consola de administração com verificação e gestão básica de reservas realmente ligadas à API.
- Telemetria sem PII, dashboards de API/DB, alertas, backup e exercício de restauro.
- Testes de acessibilidade, diferentes dimensões de ecrã, Android físico/emulador e web suportado.
- Política de privacidade, termos, consentimento para localização/imagens, retenção e processo de eliminação de conta.

### P2 — Pode entrar após piloto

- Push remoto, se métricas mostrarem necessidade e o endpoint de tokens estiver implementado.
- Upload de portefólio, múltiplos álbuns e moderação automatizada de imagens.
- Favoritos e notificações/alertas para profissionais guardados.
- Chat, tickets de suporte e moderação comunitária.
- Pagamentos integrados, carteira, saldo, comissões, taxas e levantamentos — apenas com nova decisão de produto, parceiro contratado e reconciliação testada.
- Várias filiais, equipas e permissões delegadas de business.
- Relatórios históricos, exportação e análises avançadas.
- Optimização de pesquisa geoespacial e escala, além do necessário para os volumes do piloto.

## 6. Plano de execução por fases

Cada fase termina com um gate demonstrável. Dependências podem ser executadas em paralelo, mas o gate P0 bloqueia piloto.

### Fase 0 — Baseline reproduzível

- Confirmar a única estrutura oficial mobile e corrigir documentos antigos contraditórios.
- Definir versões de Node/pnpm/Expo/Prisma e lockfile; verificar instalação limpa.
- Criar ambiente `.env.example` e comandos documentados para API, mobile, migrations, seed e testes.
- Definir dados de seed idempotentes e resetável; separar contas de teste das contas reais.

**Gate:** clone limpo instala, valida schema, semeia DB e sobe app/API por comandos documentados.

### Fase 1 — API, segurança e contratos

- Fechar schemas Zod dos requests/responses partilhados e erros conhecidos.
- Rever autenticação, papéis, propriedade dos recursos, rate limiting e transições de estado.
- Adicionar health/readiness, request ID, timeouts e configuração de CORS por ambiente.
- Definir upload privado de documentos de verificação. Não implementar contrato de pagamento no MVP.
- Desactivar a exposição das rotas de pagamento/financeiro existentes e remover qualquer indicador financeiro da consola incluída.

**Gate:** testes de autorização e validação passam; nenhum endpoint protegido permite acesso transversal entre contas.

### Fase 2 — Cliente e descoberta

- Integrar localização, categorias, pesquisa/filtros, profissional e serviço.
- Passar IDs de API, incluir loading, vazio, retry, erro e paginação quando necessário.
- Validar imagem/fallback e preservar os dados ao navegar.

**Gate:** cliente sem conta pode descobrir conteúdo publicado sem dados hardcoded.

### Fase 3 — Profissional e publicação

- Criar fluxo de registo/onboarding e verificação do profissional.
- Implementar edição de perfil, serviços, preço, duração, modalidades, adicionais, horários e bloqueios.
- Publicar apenas perfis/serviços aprovados ou estados explicitamente aceites pela regra de negócio.

**Gate:** profissional de teste configura serviço e agenda e essa oferta fica visível na pesquisa pública.

### Fase 4 — Reserva e contratação

- Ligar calendário/slots, resumo sem checkout, criação idempotente, estados, detalhe e histórico.
- Implementar cancelamento/reagendamento segundo políticas documentadas.
- Concluir reserva e habilitar avaliação verificada.

**Gate:** cliente e profissional completam a reserva end-to-end; conflito de horário e retry não duplicam operação.

### Fase 5 — Pedidos e propostas

- Integrar publicação, matching determinístico, inbox do profissional, envio e comparação de propostas.
- Aceitação atómica e conversão para contratação; notificar as duas partes.

**Gate:** pedido publicado é visto pelos profissionais elegíveis e uma proposta aceite gera exactamente uma contratação.

### Fase 6 — Operação e administração

- Integrar verificação, consulta de actividade MVP e auditoria na consola; o suporte funciona apenas pelo canal externo definido para o piloto.
- Implementar inbox/notificações in-app e e-mail de eventos seleccionados.

**Gate:** operador consegue aprovar/corrigir verificação e acompanhar reservas sem acesso directo à base de dados.

### Fase 7 — QA, segurança e lançamento piloto

- Executar suites unitárias, integração, contrato e E2E; corrigir todos os bloqueadores.
- Testar web e Android; confirmar iOS se for plataforma de lançamento.
- Exercitar deploy, migrations, seed operacional, backups, restauro, alertas e rollback.
- Aprovar termos, privacidade, suporte, métricas e playbook de incidentes.

**Gate:** todos os critérios da secção 9 passam em staging com configurações de produção, sem `DEV_OTP` e sem dados de teste expostos.

## 7. Estratégia completa de testes

### 7.1 Pirâmide obrigatória

| Camada | Alvo e cobertura mínima | Ferramenta proposta |
|---|---|---|
| Unitários de domínio | Cálculo de preço total do serviço, regras de estado, slot/horário, OTP, matching, permissões e normalização de erros. Comissão não é regra activa no MVP. | Vitest (padrão actual). |
| Contratos | Schemas de `packages/contracts`, exemplos válidos/inválidos e compatibilidade entre API/mobile/admin. | Vitest + Zod. |
| Integração da API | Cada controller/service incluído no MVP contra PostgreSQL isolado: autenticação, catálogo, providers, disponibilidade, reservas, pedidos/propostas, reviews, notifications e admin. Rotas de pagamentos/financeiro devem ser verificadas como indisponíveis no perfil de deploy MVP. | Vitest + Supertest + DB de CI. |
| Persistência/migrations | Aplicar migrations do zero, seed repetido, constraints e queries; testar PostGIS real no mesmo major usado em deploy. | PostgreSQL + PostGIS em serviço CI. |
| Concorrência e idempotência | Dois clientes competem pelo mesmo slot; repetir request; mesma chave com payload alterado; duas propostas aceites ao mesmo tempo. | Integração concorrente com DB real. |
| Segurança | Sem token, token expirado, papel incorrecto, object ID de outro utilizador, rate limit, OTP expirado/usado, payload inválido e CORS por ambiente. | Supertest + testes de configuração. |
| Mobile unit/component | Validação dos formulários, estado de loading/error/success, OTP de seis dígitos, navegação, storage web/nativo e apresentação de envelope API. | Vitest + React Native Testing Library (a adicionar se ainda ausente). |
| E2E web | Registo/OTP de teste, descoberta, reserva, cancelamento, pedido/proposta e logout com API/DB reais. | Playwright sobre Expo Web (a adicionar). |
| E2E nativo | Abrir sessão, OTP, navegação, reserva e interrupção/reabertura em Android; iOS conforme distribuição. | Maestro ou Detox, escolher e fixar uma ferramenta. |
| Visual/acessibilidade | Ecrãs principais, teclado/scroll, contraste, foco/erro, leitor de ecrã, alvos de toque e diferentes larguras. | Teste manual guiado + snapshots seleccionados. |
| Carga e resiliência | Pesquisa, slots, confirmação idempotente, timeout/retry, recuperação após indisponibilidade de DB/SMTP. | k6 apenas após os fluxos funcionais; não é pré-requisito de piloto pequeno se limites operacionais forem definidos. |

### 7.2 Cenários de integração que não podem faltar

1. Registar e-mail válido → OTP enviado → código correcto → sessão persistida → `GET /auth/me` retorna a conta.
2. OTP errado, expirado, reutilizado, reenviado e submetido após rate limit devolvem estados e códigos correctos sem criar sessão.
3. Cliente A não consegue ler perfil privado, reserva ou pedido do Cliente B alterando o UUID.
4. Profissional A não consegue alterar serviço/agenda/reserva do Profissional B.
5. Slot disponível → reserva criada → aparece em ambas as contas → conflito bloqueia segunda reserva.
6. Timeout do cliente após criação + retry com mesma chave não duplica reserva.
7. Pedido elegível → proposta → aceitação → uma contratação; rejeição/expiração não altera contratação aceite.
8. Reserva cancelada não permite conclusão/review; reserva concluída habilita uma única avaliação pelo cliente associado.
9. Falha de DB/SMTP/storage resulta em erro recuperável e log correlacionável, sem mostrar stack trace nem credenciais.
10. Refresh expirado limpa sessão e encaminha para autenticação; reiniciar app não deixa token antigo activo.
11. API de produção não inclui OTP de desenvolvimento; CORS só aceita origens aprovadas.
12. Upload de documento de verificação rejeita tipo/tamanho proibido e utilizador não consegue ler documento de outro perfil; upload de portefólio não está disponível.
13. Acesso directo às rotas de pagamento, saldo, favoritos, chat, business, estabelecimento (`C12`), filtros autónomos (`C33`), atendimento ao domicílio (`C54`), relatórios, denúncias e levantamentos é negado/redirect; nenhum conteúdo dessas telas aparece em tabs, menus ou resultados de pesquisa de rotas.

### 7.3 Comandos e automação

Comandos já existentes no monorepo:

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm --filter api prisma validate
pnpm --filter api db:generate
pnpm --filter mobile exec expo export --platform web
```

O pipeline de integração deve adicionalmente: iniciar PostgreSQL/PostGIS, preparar schema com migrations, semear fixtures, correr testes Supertest contra API iniciada, executar E2E web com OTP de teste isolado e guardar relatório/logs sem segredos. Testes de dispositivo e restauro de backup ficam como gate manual registado para release.

**Regra de qualidade:** não aceitar apenas lint/typecheck/export como evidência de funcionalidade. Cada bug corrigido deve vir acompanhado de teste de regressão no nível apropriado.

## 8. Ambiente, dados e segurança

- `EXPO_PUBLIC_API_URL` deve ser URL absoluta e terminar em `/api/v1`; exemplos distinguem browser, emulador Android, dispositivo na LAN e produção.
- A API recusa iniciar sem `DATABASE_URL` e `JWT_SECRET` forte. Segredos vêm do gestor de segredos, nunca do repositório ou de `EXPO_PUBLIC_*`.
- Produção usa PostgreSQL + PostGIS suportado pelo deploy; PGlite é apenas conveniência de desenvolvimento e não evidência de equivalência espacial.
- Migrations são imutáveis, revisadas, testadas num clone da produção e executadas com backup/rollback planeado.
- `DEV_OTP` é falso por padrão e CI injecta apenas um valor conhecido em base isolada. Logs ocultam OTP, token, e-mail completo, documentos e payloads sensíveis.
- Access tokens têm expiração curta e refresh/revogação definidos. Para web pública, substituir token em `localStorage` por cookie `httpOnly` ou justificar formalmente outra estratégia.
- Rate limiting obrigatório em registo, OTP, login, upload e endpoints de escrita. Validação de propriedade e papel acontece na API, não apenas por esconder botões.
- No build/deploy MVP, remover ou desactivar rotas/controllers de pagamento, métodos Multicaixa, comprovativos, transacções, saldo, comissão e levantamento; negar chamadas directas à API. Não basta esconder os botões no mobile.
- Catálogo, seed e validação da API devem rejeitar modalidades `home` e `agreed`; não basta ocultar a opção no formulário.
- Gerar allowlist de rotas mobile por papel e validar origem de cada deep link. Rotas excluídas devem responder com 404/redirect seguro sem montar o componente da tela. A mesma restrição aplica-se à navegação por botão, URL digitada e notificação.
- Não expor campos ou agregados de saldo/comissão em dashboard, contratos, logs funcionais ou ecrãs administrativos do MVP.
- CORS limitado por ambiente; HTTPS obrigatório fora de localhost; política de segurança e headers revisados.
- Upload usa allowlist de formatos, limites de tamanho, nome aleatório, validação real do conteúdo e URLs sem credenciais permanentes.
- A base de dados local `apps/api/.data/postgres` e caches/builds ficam fora de commits. Dados pessoais reais não são usados em fixtures.
- Backup diário no piloto, retenção definida e pelo menos um restauro completo demonstrado antes do lançamento.

## 9. Definition of Done para piloto

O MVP só pode ser declarado funcional quando todos os itens estiverem assinalados com evidência (link CI, relatório, vídeo de execução ou checklist de staging):

- [ ] Clonar e instalar dependências com lockfile numa máquina limpa.
- [ ] Subir API + PostgreSQL/PostGIS + mobile seguindo só o README/documentação actualizada.
- [ ] Aplicar migrations e seed duas vezes sem corrupção nem duplicação.
- [ ] Cliente regista/verifica/entra, descobre, reserva, consulta, cancela/reagenda e avalia uma reserva concluída.
- [ ] Cliente publica pedido, recebe propostas e aceita uma delas sem contratação duplicada.
- [ ] Profissional completa onboarding, submete verificação, publica serviço no estabelecimento/agenda e gere reservas/propostas.
- [ ] Admin aprova/rejeita profissional, acompanha actividade e cada acção fica auditada.
- [ ] Estados de vazio, loading, erro, retry, disabled e sucesso funcionam em ecrãs principais.
- [ ] API autoriza cada papel e proprietário do recurso; testes negativos passam.
- [ ] SMTP e storage privado de documentos de verificação estão configurados e verificados; não há checkout, pagamentos, saldo, comissão, favoritos, chat, business, atendimento ao domicílio ou GPS acessíveis.
- [ ] A allowlist de rotas está testada em navegação normal e deep links; nenhuma rota fora de escopo monta/renderiza uma tela.
- [ ] Todos os testes unitários, contratos, integração e E2E passam na CI; sem testes críticos ignorados.
- [ ] App passa export/build web, instala/abre em Android e navega nos fluxos reais; iOS passa se incluído no piloto.
- [ ] `DEV_OTP=false`, nenhuma credencial de demonstração acessível em produção, HTTPS/CORS/rate limit configurados.
- [ ] Backups, restauro, logs, alertas, responsável de suporte, política de privacidade e rollback documentados.
- [ ] Métricas de sucesso e metas quantitativas aprovadas antes de abrir o piloto.

## 10. Métricas de validação

Definir metas numéricas antes do piloto; não alterar metas depois de observar resultados sem registar a decisão.

- Conversão: visitantes → descoberta → perfil → início de contratação → reserva confirmada.
- Conclusão: reservas confirmadas que chegam a concluídas, canceladas e não comparência.
- Liquidez do marketplace: tempo mediano até primeira proposta e percentagem de pedidos com proposta válida.
- Qualidade: avaliações após conclusão, cancelamentos e reclamações recebidas pelo canal operacional definido.
- Oferta: profissionais aprovados, serviços activos, disponibilidade semanal e resposta a pedidos.
- Operação: falhas de OTP, erros API 5xx, conflitos de slots, latência p50/p95 e tempo de resolução de suporte.
- Confiança: taxa de perfis aprovados, cancelamentos tardios e denúncias por contratação.

## 11. Riscos e decisões que têm de ser fechadas

| Risco/decisão | Resolução necessária antes do gate |
|---|---|
| Documentação de estado desactualizada e contraditória | Actualizar `memorias.md`, `task.md` e ledger com os caminhos actuais; este documento define o alvo e não substitui prova de teste. |
| Endpoint OTP devolveu 500 com Prisma `P1001` no histórico | Confirmar host/porta de PostgreSQL acessíveis desde o processo da API e testar com DB limpa; `INTERNAL_ERROR` é envelope, não causa raiz. |
| `localhost` falha em dispositivo físico | Documentar IP LAN/host configurado por ambiente e testar conectividade real. |
| Apenas algumas telas mobile chamam serviços | Criar matriz rota → endpoint → estados → teste; manter telas não integradas ocultas/desactivadas até funcionarem. |
| Utilizadores podem inferir que a reserva inclui pagamento na plataforma | Não recolher nem registar pagamento no MVP. Definir em termos operacionais, antes do piloto, como as partes acertam fora da app; não expor comprovativos, transacções, saldo ou comissões. |
| Acesso inicial de profissional e business | Decidir admissão por convite/revisão manual; não expor auto-aprovação até haver verificação e suporte operacional. |
| Documentos de identidade sem storage operacional | Escolher storage privado, controlo de acesso, retenção e remoção antes de activar verificação self-service; não guardar documentos no filesystem efémero da API. |
| Dados e contas do seed | Garantir que seed de demonstração nunca corre em produção e credenciais não são utilizáveis num ambiente público. |
| Regras comerciais incompletas | Aprovar política de cancelamento, no-show, deslocação e adicionais antes de confirmar pedidos. Comissão e pagamento integrado não são cobrados nem registados neste MVP. |

## 12. Fontes e precedência

- [`prd.md`](./prd.md) define problema, perfis, capacidades e exclusões comerciais.
- [`architecture.md`](./architecture.md) e [`database.md`](./database.md) definem princípios de sistema e persistência.
- [`task.md`](./task.md) preserva a ordem histórica de construção; algumas notas de estado e decisões podem estar desactualizadas.
- [`IMPLEMENTATION-LEDGER.md`](./IMPLEMENTATION-LEDGER.md) regista verificações anteriores, incluindo limitações de Docker/PostGIS e smoke fora do repositório.
- [`memorias.md`](./memorias.md) e [`relatorio-erros-mobile.md`](./relatorio-erros-mobile.md) contêm observações históricas do mobile; validar sempre os caminhos e erros contra o código actual.

Se estes documentos divergirem sobre estado concluído, prevalece a evidência reproduzível no código e na CI. Para escopo do primeiro piloto prevalecem as decisões de produto da secção 1 e as exclusões da secção 3 deste documento, incluindo a exclusão total de pagamentos prevista no PRD §3.7 e de outras telas mostradas no protótipo, até que o PRD seja actualizado por decisão explícita.
