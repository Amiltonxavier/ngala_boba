# TASK.TEST — Plano de testes de integridade da Ngala boba

**Produto:** Ngala boba
**Documento:** Plano de verificação e testes
**Referência funcional única:** `docs/MVP.md`
**Relação com o plano de execução:** complementa `docs/task.md`; não substitui nenhuma tarefa de implementação

> Este documento descreve **o que a aplicação deve testar** para garantir a integridade do MVP. Não descreve o estado actual do código nem propõe funcionalidades: cada verificação deriva de um requisito explícito do `docs/MVP.md`.
>
> Ordem de leitura: micro → macro. Primeiro o comportamento de um elemento (posição, estado, acção, erro), depois o ecrã, depois o fluxo, depois o critério de conclusão do MVP.

---

## 1. Objectivo e princípios

### 1.1. Objectivo

Garantir que os fluxos do MVP funcionam de ponta a ponta, com evidência, nas duas aplicações mobile (cliente e profissional), nas operações de administração e na API que os suporta.

### 1.2. Princípios

- **Testar o esperado, não o implementado.** O resultado esperado vem do `docs/MVP.md`; se o comportamento observado for diferente, o defeito é do produto.
- **Nenhuma verificação fora do MVP.** Elementos fora do âmbito (secção 9 do `docs/MVP.md`) não geram testes e, se existirem, contam como defeito de âmbito.
- **Um teste sem evidência não passa.** Evidência = código HTTP + corpo, captura de ecrã/vídeo, `requestId`, ou teste automatizado identificável.
- **Sem dados fixos.** Qualquer valor de demonstração apresentado como dado real num fluxo do MVP reprova o teste, mesmo que o ecrã “pareça” correcto.
- **Falha explícita.** Um ecrã branco, um botão sem reacção, um `500` ou um erro silencioso são sempre falha, nunca “limitação conhecida”.
- **Repetibilidade.** Cada teste deve poder ser repetido numa base limpa, por outra pessoa, com o mesmo resultado.

### 1.3. Níveis de teste

| Nível | O que valida | Onde |
|---|---|---|
| Contrato | Forma, tipos e códigos de resposta da API | Chamadas HTTP directas |
| Unidade | Regras isoladas (estado, validação, formatação) | `vitest` |
| Integração | Base real + API + permissões + efeitos colaterais | API com PostgreSQL |
| Ecrã | Elemento, posição, estado, acção, erro | App mobile em dispositivo/emulador |
| Fluxo | Sequência completa de um requisito do MVP | App + API + base |
| Regressão | Fluxos críticos após cada alteração | Suite + smoke manual |

---

## 2. Âmbito da verificação

### 2.1. Superfícies

- **API:** autenticação, sessões, perfis, catálogo, pesquisa, disponibilidade, reservas, pedidos, propostas, pagamentos operacionais, avaliações, notificações, ficheiros, administração, denúncias, relatórios.
- **Aplicação do cliente:** conta e perfil, descoberta, pesquisa e filtros, perfil público, reserva directa, pedidos e propostas, histórico, notificações, avaliação, registo de pagamento.
- **Aplicação do profissional:** conta e verificação, perfil, portefólio, serviços, horários e zonas, pedidos e propostas, reservas e conclusão, histórico, notificações.
- **Administração:** aprovação/rejeição de profissionais, catálogo, pedidos e reservas, denúncias, relatórios operacionais.
- **Infra-estrutura mínima:** persistência, armazenamento de imagens, backups/restauro, registo de erros.

### 2.2. Fora do âmbito (não testar como requisito)

Pesquisa visual com IA, rastreamento em tempo real, recompensas, marketplace de produtos, assinaturas, gestão de equipas/estabelecimentos, multi-país, integrações financeiras, gateway de pagamento, reembolsos/estornos, liquidação automática, recomendações, pacotes/eventos/grupos, destaques pagos, estatísticas avançadas, chat, favoritos, atendimento ao domicílio, push remoto.

### 2.3. Regra de âmbito

Se uma verificação exigir uma funcionalidade da lista 2.2, o teste está mal formulado: deve ser removido, não implementado.

---

## 3. Ambiente e dados de teste

### 3.1. Ambiente

- Base PostgreSQL limpa, criada e semeada de forma idempotente antes da execução.
- API a correr com OTP em modo de desenvolvimento (código observável apenas neste ambiente).
- Mobile ligado à API do ambiente de teste por `EXPO_PUBLIC_API_URL`.
- Armazenamento de ficheiros configurado (disco local em desenvolvimento, serviço compatível em piloto).
- Relógio do dispositivo e do servidor sincronizados; testes de expiração usam margem declarada.

### 3.2. Contas mínimas

| Conta | Estado | Uso |
|---|---|---|
| `cliente.novo@teste.ao` | sem histórico | registo, OTP, primeiro fluxo |
| `cliente.activo@teste.ao` | com reserva confirmada/concluída | histórico, avaliação, pagamento |
| `cliente.pedidos@teste.ao` | com pedido publicado e propostas | pedidos e propostas |
| `prof.aprovado@teste.ao` | verificado, com perfil, portefólio, serviços, horários e zonas | catálogo, reservas, propostas |
| `prof.pendente@teste.ao` | verificação em análise | onboarding e bloqueio de acesso |
| `prof.rejeitado@teste.ao` | verificação rejeitada com motivo | reenvio e leitura do motivo |
| `prof.fora.zona@teste.ao` | aprovado, sem zona compatível | matching e negação de proposta |
| `admin@teste.ao` | perfil administrador | aprovação, catálogo, denúncias, relatórios |

Todas as contas usam OTP real do ambiente de teste; nenhuma senha fixa é aceite como atalho.

### 3.3. Ficheiros de teste

- JPEG válido (retrato e paisagem).
- PNG válido com transparência.
- WebP válido.
- GIF válido (deve ser rejeitado se o contrato só aceita JPEG/PNG/WebP).
- Ficheiro vazio (0 bytes).
- Ficheiro acima do limite de tamanho.
- PDF renomeado para `.png` (validação por conteúdo, não por extensão).

### 3.4. Dados de catálogo

- Exactamente as cinco categorias iniciais do MVP: barbearia e cuidados masculinos; cabeleireiro, penteados e tranças; manicure e pedicure; aplicação e manutenção de perucas; maquilhagem e preparação para eventos.
- Serviços com preço **ou** modalidade de orçamento, e duração estimada.
- Profissionais em Talatona e fora de Talatona, para validar localização e matching.

### 3.5. Severidade de defeitos

| Severidade | Critério |
|---|---|
| Bloqueante | Impede um critério de conclusão do MVP; não há contorno |
| Crítico | Perda/corrupção de dados, falha de autorização, pagamento registado errado |
| Maior | Fluxo central degradado, erro 5xx em operação de negócio, ecrã inutilizável |
| Menor | Mensagem incorrecta, estado visual errado sem perda de função |
| Cosmético | Alinhamento, cópia, consistência visual |

---

## 4. Evidência e registo de defeito

### 4.1. Registo obrigatório por teste

1. ID do teste (ex.: `TT14.3`).
2. Conta e papel usados.
3. Pré-condições (base semeada, estado da reserva/pedido).
4. Passos executados, com o elemento tocado.
5. Resultado esperado (copiado do critério).
6. Resultado observado.
7. Evidência: `método rota` + código + corpo relevante; captura/vídeo; `requestId` do log.
8. Veredicto: passa / falha / bloqueado (com motivo).

### 4.2. Ordem de diagnóstico quando um botão “não funciona”

Antes de registar o defeito, percorrer esta ordem e anotar o ponto onde falha:

1. **Elemento** — o botão existe, está visível, dentro do ecrã e não coberto?
2. **Estado** — está habilitado quando devia? Reage ao toque (feedback visual)?
3. **Navegação** — o toque muda de ecrã? Abre o ecrã certo com o identificador certo?
4. **Pedido** — saiu algum pedido HTTP? Método, rota, cabeçalho de autenticação e corpo correctos?
5. **Resposta** — qual o código e o `code` do erro? O corpo foi interpretado?
6. **Render** — o resultado apareceu no ecrã, na posição esperada, sem dados fixos?
7. **Persistência** — sair e voltar ao ecrã mantém o resultado? Um novo `GET` confirma na API?
8. **Permissão** — o mesmo pedido com outro perfil é recusado com 403?

O ponto onde a cadeia quebra é o defeito; os passos anteriores contam como verificados.

### 4.3. Regra de erro da API

- Erro de negócio: 4xx com `code` estável e mensagem legível em português.
- Erro interno: 5xx apenas para falhas inesperadas, com `requestId` e sem dados sensíveis.
- Qualquer 5xx provocado por estado inválido do utilizador (reserva em estado errado, duplicado, permissão) é defeito **Maior**.
- Nenhuma mensagem de erro expõe stack, SQL, token ou dados de outro utilizador.

---

## 5. Protocolo de teste de UI (micro)

Aplicar a **todos** os ecrãs do MVP. Um ecrã só passa quando os seis blocos passam.

### 5.1. Posição e hierarquia

- O elemento principal está no local esperado do ecrã (topo, conteúdo, barra inferior), na ordem de leitura definida no desenho.
- Não é cortado em ecrã pequeno (360×640), com texto ampliado, nem com teclado aberto.
- Respeita a área segura (notch, barra de gestos) e não fica sob a tab bar.
- Acções destrutivas (cancelar, rejeitar, desactivar) não partilham posição com a acção principal.
- Tab bar: cada item abre rota existente, com o rótulo correcto; nenhum item aponta para ecrã removido.

### 5.2. Identidade do elemento

- O texto do botão descreve a acção exacta (“Confirmar reserva”, não “OK”).
- O idioma é português e consistente com o resto da app.
- Estados de erro e vazio têm texto próprio, não placeholders.
- Nenhum controlo visível promete o que o MVP não faz (pagamento automático, chat, push, domicílio).

### 5.3. Estado

- Desabilitado enquanto a validação falha (campo obrigatório vazio, data não escolhida, proposta já enviada).
- Desabilitado com indicador durante o pedido; um segundo toque não gera pedido duplicado.
- Volta a habilitar após sucesso ou erro, salvo quando a acção deixou de ser possível.
- Acção inválida para o estado actual fica escondida ou desactivada — nunca produz erro 500.

### 5.4. Acção

- Um toque produz exactamente um pedido, com método, rota, corpo e identificadores correctos.
- Há feedback em menos de 100 ms (loading, desactivação, skeleton).
- O resultado esperado aparece no ecrã e sobrevive a um reload do ecrã.
- A navegação de saída leva ao destino correcto e o regresso não perde o estado.

### 5.5. Falha

Cada acção crítica é testada em quatro cenários:

| Cenário | Esperado |
|---|---|
| Rede desligada | Mensagem clara, botão de repetir, sem ecrã branco, estado preservado |
| 4xx de negócio | Mensagem do `code`, campos corrigíveis, botão reabilitado |
| 5xx | Mensagem genérica com possibilidade de retry; erro registado com `requestId` |
| Timeout / pedido repetido | Sem duplicação de efeitos; estado final consistente com a API |

### 5.6. Consistência

- Sem dados fixos de demonstração em fluxos do MVP.
- Valores monetários, datas e durações apresentados de forma consistente (moeda, fuso, formato).
- Listas longas carregam progressivamente, sem bloquear o ecrã.
- A alteração feita num ecrã reflecte-se nos ecrãs que a mostram, sem reiniciar a app.

---

## 6. Matriz de autenticação e autorização

Testar sempre com **cinco** contextos: sem token, token inválido/expirado, cliente, profissional (aprovado, pendente e rejeitado) e administrador.

| Operação | Sem token | Cliente | Profissional | Admin |
|---|---|---|---|---|
| `GET /auth/me` | 401 | 200 (próprio) | 200 (próprio) | 200 (próprio) |
| `PATCH /auth/me` | 401 | 200 (próprios campos) | 200 (próprios campos) | 200 |
| `POST /providers` | 401 | permitido (torna-se profissional) | 409 se já existe | permitido conforme regra |
| `PATCH /providers/:id` | 401 | 403 | 200 só no próprio | 200 |
| `POST /providers/:id/verifications` | 401 | 403 | 201 só no próprio; 409 se pendente | 403 (não submete por outro) |
| `POST /files` | 401 | 201 | 201 | 201 |
| `POST /bookings` | 401 | 201 | 201 como cliente | 201 |
| `POST /bookings/:id/confirm` | 401 | 403 | 200 só na reserva sua | 200 |
| `POST /bookings/:id/complete` | 401 | 403 | 200 só na sua, em `confirmed`/`in_progress` | 200 |
| `POST /payments` | 401 | 201 só na sua reserva | 403 | 403 |
| `PATCH /payments/:id/confirm` | 401 | 403 | 200 só na reserva sua | 200 |
| `POST /requests/:id/proposals` | 401 | 403 | 201 só se elegível | 403 |
| `POST /proposals/:id/accept` | 401 | 200 só no seu pedido | 403 | 403 |
| `GET /admin/*` | 401 | 403 | 403 | 200 |
| `POST /support-tickets` | 401 | 201 | 201 | 201 |
| `PATCH /admin/tickets/:id` | 401 | 403 | 403 | 200 |

Regras adicionais a verificar em todas as linhas:

- Token de outro utilizador nunca dá acesso a recursos alheios.
- Profissional **não aprovado** não acede a reservas, pedidos nem propostas; se a API permitir, o defeito é Crítico.
- Token expirado devolve 401 com `code` estável, nunca 500.
- O corpo do erro não revela se o recurso existe mas pertence a outro (403 e 404 coerentes por recurso).

---

## 7. Fases e tarefas de teste

Cada tarefa tem âmbito, pré-condições, verificações e critério de conclusão. Executar por ordem de ID; uma tarefa só é considerada concluída com evidência registada.

### Fase 0 — Fundação do ambiente de teste

#### TT01 — Ambiente, seed e contas de teste

- **Âmbito:** api + infra
- **Objectivo:** garantir que qualquer pessoa reproduz os testes numa base limpa.
- **Pré-condições:** base vazia; API parada.
- **Verificações:**
  1. Criar base, aplicar schema e executar o seed; o seed cria exactamente as cinco categorias do MVP.
  2. Executar o seed duas vezes; não há duplicação de categorias, utilizadores, profissionais nem serviços.
  3. As oito contas da secção 3.2 existem com os estados declarados.
  4. As variáveis de ambiente necessárias (base, JWT, OTP de desenvolvimento, armazenamento, URL da API) estão documentadas e carregam sem valores por omissão inseguros.
  5. `GET /api/v1/categories` devolve as cinco categorias com identificadores estáveis.
- **Critério de conclusão:** ambiente recriado do zero em menos de 15 minutos, com documento de comandos e uma chamada HTTP bem-sucedida.
- **Dependências:** nenhuma.

#### TT02 — Contratos partilhados e forma das respostas

- **Âmbito:** api + mobile
- **Objectivo:** impedir que o mobile e a API divirjam na forma dos dados.
- **Pré-condições:** TT01.
- **Verificações:**
  1. Cada resposta consumida pelo mobile valida contra o contrato partilhado (campos, tipos, nulos permitidos, datas ISO).
  2. `GET /availability/slots` devolve objectos com `start`, `end`, `available` (não strings) e o mobile só selecciona `available: true`.
  3. Listas devolvem `items` + `meta.nextCursor` (ou `null`) e o mobile pagina com o cursor recebido.
  4. Propostas expõem o campo de mensagem com o mesmo nome no contrato, na API e na renderização.
  5. Nenhum `as` no mobile mascara divergência de tipo nos fluxos do MVP; `tsc` passa sem supressões novas.
- **Critério de conclusão:** um teste de contrato por fluxo crítico (slots, propostas, reservas, pagamentos, notificações) passa, e o mobile compila sem casts inseguros.
- **Dependências:** TT01.

#### TT03 — Camada de rede e estados do mobile

- **Âmbito:** mobile
- **Objectivo:** assegurar que falhas de conectividade não quebram a app.
- **Pré-condições:** TT02; app ligada à API de teste.
- **Verificações:**
  1. Todas as chamadas passam por um cliente único com base URL configurável e cabeçalho `Authorization` quando há sessão.
  2. Cada ecrã de lista tem estado de carregamento, vazio, erro de rede e repetir.
  3. Desligar a rede e abrir cada ecrã: mensagem legível, sem ecrã branco, sem crash.
  4. Repetir com a API devolvendo 5xx: mensagem genérica e retry sem perda do formulário.
  5. 401 numa chamada autenticada conduz a renovação de sessão ou regresso ao início, sem ciclo de redireccionamento.
- **Critério de conclusão:** nenhum ecrã do MVP fica inutilizável por falta de rede ou 5xx, e não há ecrã branco em nenhum dos cenários.
- **Dependências:** TT02.

---

### Fase 1 — Autenticação, sessão e acesso

#### TT04 — Registo e OTP

- **Âmbito:** api + mobile cliente + mobile profissional
- **Objectivo:** validar criação de conta e verificação por OTP em todos os pontos de entrada.
- **Pré-condições:** TT01; `cliente.novo@teste.ao` inexistente.
- **Verificações:**
  1. Registo com nome, e-mail e telefone válidos devolve resposta de sucesso **sem** sessão e envia OTP para o e-mail indicado.
  2. Registo com e-mail já existente não revela se a conta existe (resposta indistinguível).
  3. E-mail inválido, telefone inválido e campos vazios devolvem 4xx `VALIDATION_ERROR` com o campo.
  4. `POST /auth/otp/request` reenvia código; pedidos acima do limite por e-mail (3/hora) e por IP (10/hora) devolvem 429.
  5. `POST /auth/otp/verify` com código correcto devolve sessão (`accessToken`, `expiresAt`, `user`).
  6. Código errado devolve 401 `INVALID_CREDENTIALS` e incrementa tentativas; à 5.ª tentativa o código é invalidado.
  7. Código expirado devolve 401 e obriga a novo pedido.
  8. Código de um e-mail não pode ser usado noutro e-mail.
  9. No ecrã: campo OTP com 6 dígitos, botão “Verificar” desabilitado até estar completo, um único pedido por toque, mensagem de erro junto ao campo e opção de reenviar com contagem.
  10. Registar conta na app conduz ao ecrã de OTP existente (nunca a rota inexistente).
- **Critério de conclusão:** um cliente novo cria conta e entra na app apenas com OTP; todos os negativos devolvem 4xx com `code`, e nenhum caminho termina em ecrã branco ou 500.
- **Dependências:** TT01, TT03.

#### TT05 — Sessão, refresh e logout

- **Âmbito:** api + mobile
- **Objectivo:** garantir sessões persistentes, renováveis e revogáveis.
- **Pré-condições:** TT04; sessão activa.
- **Verificações:**
  1. `POST /auth/refresh` devolve novo `accessToken` com `expiresAt` futuro e invalida o token anterior.
  2. Usar o token antigo após refresh devolve 401.
  3. `POST /auth/logout` apaga a sessão; o token deixa de autenticar imediatamente.
  4. Sessão persiste após fechar e reabrir a app; sessão expirada volta ao ecrã inicial sem erro visível.
  5. “Terminar sessão” na app chama `/auth/logout`, limpa o estado local e regressa ao início.
  6. Sem sessão, a app abre no ecrã inicial; cliente em C07; profissional em área profissional; admin em A01 — sem ciclo de redireccionamento.
  7. Um utilizador no dispositivo A faz logout e o token não funciona no dispositivo B.
- **Critério de conclusão:** todas as transições de sessão são observáveis e nenhum ecrã fica preso num estado autenticado inválido.
- **Dependências:** TT04.

#### TT06 — Contrato de `GET /auth/me`

- **Âmbito:** api + mobile
- **Objectivo:** fixar exactamente o que a rota de identidade devolve e como o mobile a consome.
- **Pré-condições:** TT04; uma conta de cada papel.
- **Verificações:**
  1. Sem token → 401 com `code`; token inválido → 401; token de outro utilizador devolve **os dados do dono do token**, nunca do pedido.
  2. Com token, `GET /auth/me` devolve 200 com os campos:
     - `id` (UUID do utilizador)
     - `fullName` (string)
     - `email` (string, igual ao autenticado)
     - `phone` (string ou `null`)
     - `role` (`customer` | `provider` | `admin`)
     - `isVerified` (boolean — e-mail verificado)
     - `city` (string ou `null`)
     - `neighborhood` (string ou `null`)
     - `avatarUrl` (URL absoluta ou `null`)
     - `providerId` (UUID ou `null`; não nulo para profissional com perfil criado)
     - `createdAt` (ISO 8601)
  3. Após `PATCH /auth/me`, um novo `GET /auth/me` reflecte nome, telefone, cidade, bairro e avatar actualizados.
  4. Após criar perfil profissional, `role` passa a `provider` e `providerId` fica preenchido **sem reiniciar a app**.
  5. O ecrã de perfil do cliente mostra os mesmos valores da resposta, sem dados fixos, e sobrevive a reload.
  6. Nenhum campo sensível (hash, token, dados de outro utilizador) aparece no corpo.
- **Critério de conclusão:** o contrato é verificado campo a campo nos três papéis, e o mobile renderiza exactamente o que a API devolve.
- **Dependências:** TT05.

#### TT07 — Autorização por perfil nos ecrãs e nas rotas

- **Âmbito:** mobile + api
- **Objectivo:** impedir acesso indevido entre cliente, profissional e administração.
- **Pré-condições:** TT06; contas dos três papéis.
- **Verificações:**
  1. Executar a matriz da secção 6; cada linha devolve o código esperado.
  2. Cliente que tenta abrir rota de profissional/admin é redireccionado para o próprio início, sem expor conteúdo.
  3. Profissional pendente não acede a reservas, pedidos nem propostas e vê o estado de verificação.
  4. Profissional rejeitado vê o motivo e a opção de reenviar; não acede à operação.
  5. Cada item de tab bar abre rota existente para o papel respectivo; nenhum item é inerte.
  6. Deep link para rota de outro papel não renderiza o ecrã antes do gate.
- **Critério de conclusão:** nenhuma operação de outro papel é executável a partir da app nem por chamada directa, e não existe ciclo de redireccionamento.
- **Dependências:** TT06.

#### TT08 — Protecção de credenciais e abuso

- **Âmbito:** api
- **Objectivo:** validar a protecção de dados e acessos exigida pelo MVP.
- **Pré-condições:** TT04.
- **Verificações:**
  1. OTP é guardado como hash; o código só é devolvido no ambiente de desenvolvimento.
  2. Mensagens de erro não distinguem “e-mail inexistente” de “código errado”.
  3. Limite de pedidos de OTP por e-mail e por IP funciona e devolve 429 sem bloquear outros utilizadores.
  4. Sessões guardam hash do token, não o token em claro.
  5. Respostas de erro não incluem stack, SQL nem segredos; logs de autenticação não registam códigos OTP.
- **Critério de conclusão:** nenhuma credencial recuperável em base, log ou resposta; limites comprovados com chamadas repetidas.
- **Dependências:** TT04.

---

### Fase 2 — Catálogo, pesquisa e perfis públicos

#### TT09 — Categorias e serviços

- **Âmbito:** api + mobile cliente
- **Objectivo:** garantir que o catálogo apresentado corresponde ao MVP.
- **Pré-condições:** TT01.
- **Verificações:**
  1. `GET /categories` devolve exactamente as cinco categorias activas, sem duplicados e na ordem definida.
  2. `GET /services` devolve apenas serviços activos de profissionais aprovados.
  3. Cada serviço traz preço **ou** modalidade de orçamento, duração estimada e profissional associado.
  4. Categoria desactivada deixa de aparecer na API pública e na app.
  5. No ecrã de categorias, cada cartão abre a listagem filtrada pela categoria tocada (identificador correcto no pedido).
  6. Categoria sem profissionais/serviços mostra estado vazio próprio, não grelha vazia silenciosa.
- **Critério de conclusão:** catálogo público coincide com as cinco categorias do MVP e nenhum item inactivo ou não aprovado é visível.
- **Dependências:** TT01, TT07.

#### TT10 — Pesquisa por texto, categoria e localização

- **Âmbito:** api + mobile cliente
- **Objectivo:** cumprir “pesquisar serviços e aplicar filtros básicos”.
- **Pré-condições:** TT09; dados em Talatona e fora de Talatona.
- **Verificações:**
  1. `GET /providers?q=` pesquisa por nome de serviço e de profissional; resultado relevante aparece primeiro.
  2. `categoryId` filtra correctamente; combinação `q` + `categoryId` aplica ambos.
  3. `city` e `neighborhood` filtram por localização real; localização sem resultados devolve lista vazia com estado próprio.
  4. `GET /services` respeita os mesmos filtros via profissional.
  5. Profissional não aprovado e serviço inactivo nunca aparecem, mesmo com filtro explícito.
  6. No ecrã de pesquisa: texto escrito chega ao pedido com debounce razoável; limpar o campo repõe a lista.
  7. Botão de filtros abre o ecrã de filtros; “Aplicar” devolve à lista filtrada; “Limpar” remove todos os filtros activos.
  8. Filtros activos estão visíveis (chips/contagem) e sobrevivem à navegação de ida e volta.
  9. Pesquisa sem rede mostra erro com repetir, mantendo o texto introduzido.
- **Critério de conclusão:** qualquer combinação de texto/categoria/localização devolve o conjunto correcto, e aplicar/limpar filtros é observável na UI e no pedido HTTP.
- **Dependências:** TT09.

#### TT11 — Perfil público e portefólio do profissional

- **Âmbito:** api + mobile cliente
- **Objectivo:** validar consulta de perfil, portefólio, avaliações e serviços.
- **Pré-condições:** TT09; `prof.aprovado` com foto, portefólio e avaliações.
- **Verificações:**
  1. `GET /providers/:id` devolve `photoUrl` real (não `null` fixo) e `portfolio` com itens reais.
  2. Listagem devolve `photoUrl`, resumo de portefólio, `rating`, `reviewCount` e preço mínimo.
  3. Profissional sem portefólio devolve lista vazia real e a UI mostra estado vazio, sem erro.
  4. Perfil público de profissional não aprovado devolve 404.
  5. No ecrã de perfil: foto no topo, nome, avaliação, serviços com preço/duração, grelha de portefólio e botão “Solicitar reserva”.
  6. Tocar num item do portefólio abre a imagem correcta (não a primeira da lista).
  7. “Ver avaliações” abre a lista paginada do profissional certo.
  8. “Solicitar reserva” abre o fluxo de reserva com `providerId` e serviço pré-selecionados.
- **Critério de conclusão:** todos os campos visíveis vêm da API para o profissional correcto, e as acções do perfil levam ao destino com os identificadores certos.
- **Dependências:** TT10.

#### TT12 — Paginação e carregamento progressivo

- **Âmbito:** api + mobile
- **Objectivo:** garantir listas utilizáveis sem bloquear.
- **Pré-condições:** TT09; pelo menos 25 profissionais/serviços/avaliações semeados.
- **Verificações:**
  1. `GET /providers`, `/services`, `/bookings`, `/requests`, `/notifications`, `/providers/:id/reviews` respeitam `limit` e devolvem `meta.nextCursor` (ou `null`).
  2. `cursor` inválido devolve 400 `VALIDATION_ERROR`, nunca 500.
  3. Não há sobreposição nem omissão de itens ao percorrer todas as páginas.
  4. Na app, a lista carrega mais ao chegar ao fim, com indicador; fim da lista não repete pedidos.
  5. Puxar para actualizar repõe a primeira página sem duplicar itens.
  6. Lista que falha a meio mantém os itens já carregados e mostra erro no fim.
- **Critério de conclusão:** nenhuma lista do MVP é carregada com limite fixo que esconda resultados, e a paginação é estável entre páginas.
- **Dependências:** TT09, TT02.

---

### Fase 3 — Reserva directa, histórico, avaliação e pagamento

#### TT13 — Disponibilidade apresentada ao cliente

- **Âmbito:** api + mobile cliente
- **Objectivo:** garantir que só horários válidos e livres são seleccionáveis.
- **Pré-condições:** TT07; `prof.aprovado` com horários, sem excepções/bloqueios; `cliente.activo`.
- **Verificações:**
  1. `GET /availability/slots` devolve slots dentro do horário semanal do profissional, com duração compatível com o serviço.
  2. Dia sem horário, excepção de não-trabalho e período bloqueado não devolvem slots.
  3. Slot ocupado por reserva activa devolve `available: false`; slot expirado volta a `true`.
  4. Slots do passado nunca aparecem.
  5. Na app: calendário mostra dias com disponibilidade; dia seleccionado mostra apenas horários válidos.
  6. Horários `available: false` estão visivelmente desactivados e não respondem ao toque.
  7. Mudar o profissional/serviço recarrega os slots e limpa a selecção anterior.
  8. Sem slots, aparece estado vazio com sugestão de outra data (não erro).
- **Critério de conclusão:** a selecção na app corresponde exactamente aos slots `available: true` da API, e nenhuma alteração de horário do profissional é ignorada.
- **Dependências:** TT11.

#### TT14 — Criação de reserva directa

- **Âmbito:** api + mobile cliente
- **Objectivo:** validar reserva com idempotência, prevenção de duplicados e erros claros.
- **Pré-condições:** TT13.
- **Verificações:**
  1. `POST /bookings` com serviço, profissional, slot válido e `modalidade salon` devolve 201 em `pending`.
  2. A reserva criada aparece em `GET /bookings` do cliente e em `GET /bookings` do profissional.
  3. Repetir o mesmo `POST` com a mesma chave de idempotência devolve o mesmo recurso, sem duplicar.
  4. Repetir sem chave no mesmo horário devolve 409 `BOOKING_SLOT_UNAVAILABLE`.
  5. Profissional não aprovado, serviço inactivo, slot fora do horário, dia bloqueado ou serviço de outro profissional devolvem 4xx `code` (409/422), nunca 500.
  6. Valor total devolvido corresponde ao preço do serviço (ou ao acordado); duração corresponde ao serviço.
  7. Na app: resumo mostra profissional, serviço, data/hora, duração e valor antes de confirmar.
  8. Botão “Confirmar reserva” desabilitado sem slot/serviço; durante o pedido fica em loading e não duplica; em erro mostra a mensagem do `code` e reabilita.
  9. Duplo toque rápido não cria duas reservas.
  10. Após sucesso, o ecrã de estado mostra a reserva real em `pending`, com identificador e dados da API.
- **Critério de conclusão:** reserva criada uma única vez por intenção, duplicados recusados com mensagem clara, e o ecrã de confirmação mostra dados reais.
- **Dependências:** TT13.

#### TT15 — Ciclo de vida da reserva

- **Âmbito:** api + mobile cliente + mobile profissional
- **Objectivo:** garantir `pending → confirmed → completed` e transições inválidas recusadas.
- **Pré-condições:** TT14.
- **Verificações:**
  1. Profissional dono chama `POST /bookings/:id/confirm`; estado passa a `confirmed` e o cliente recebe notificação.
  2. Cliente e outro profissional recebem 403 ao confirmar.
  3. `POST /bookings/:id/complete` em `pending` devolve 409 com `code`; em `confirmed` passa a `completed` e notifica o cliente.
  4. Cancelar reserva `pending`/`confirmed` exige motivo, actualiza estado e histórico e liberta o slot.
  5. Rejeitar reserva `pending` notifica o cliente e liberta o slot.
  6. Reagendar reserva `confirmed` valida os novos slots; conflito devolve 409 e mantém o horário original.
  7. Reagendar reserva criada por proposta (sem `serviceId`) usa a duração registada e funciona.
  8. Cada transição inválida devolve 409 com `code` estável e não altera o estado.
  9. No detalhe da reserva, as acções visíveis correspondem ao estado: `pending` → confirmar/rejeitar (profissional); `confirmed` → concluir/cancelar/reagendar; `completed` → avaliar (cliente).
  10. Após cada acção, o detalhe e a lista reflectem o novo estado sem reiniciar a app.
- **Critério de conclusão:** a reserva percorre o ciclo completo com notificações, e nenhuma acção inválida produz 500, efeito parcial ou estado inconsistente.
- **Dependências:** TT14.

#### TT16 — Histórico e detalhe da reserva

- **Âmbito:** api + mobile cliente + mobile profissional
- **Objectivo:** cumprir “acompanhar pedidos e reservas, consultar histórico”.
- **Pré-condições:** TT15; reservas em vários estados.
- **Verificações:**
  1. `GET /bookings?upcoming` devolve apenas futuras activas; `?history` devolve concluídas/canceladas.
  2. Filtro `status` devolve exactamente o estado pedido, com paginação.
  3. Detalhe inclui serviço, profissional/cliente, data, duração, valor, pagamento, avaliação e histórico de estados.
  4. Cliente não vê reservas de outro cliente; profissional não vê reservas de outro profissional.
  5. Na app: abas “Próximas” e “Histórico” mostram dados reais e contagens correctas.
  6. Reserva confirmada pelo profissional migra de pendente para “Próximas”; concluída migra para “Histórico”.
  7. Histórico vazio tem estado próprio.
  8. Abrir uma reserva a partir da lista abre o detalhe correcto.
- **Critério de conclusão:** histórico e próximas reflectem a API para o utilizador certo, sem itens de outros utilizadores nem dados fixos.
- **Dependências:** TT15.

#### TT17 — Avaliação de serviço concluído

- **Âmbito:** api + mobile cliente + perfil público
- **Objectivo:** garantir avaliação apenas após conclusão e visível no perfil.
- **Pré-condições:** TT16; reserva `completed` sem avaliação.
- **Verificações:**
  1. `POST /reviews` para reserva `completed` do próprio cliente devolve 201 com nota, comentário e autor.
  2. Reserva `pending`/`confirmed`/`cancelled` devolve 409; outra reserva de outro cliente devolve 403.
  3. Segunda avaliação da mesma reserva devolve 409.
  4. Nota fora do intervalo e comentário demasiado longo devolvem 400 `VALIDATION_ERROR`.
  5. A avaliação aparece em `GET /providers/:id/reviews` e actualiza `rating`/`reviewCount` do profissional.
  6. Na app: botão “Avaliar” só existe em reserva `completed` sem avaliação; abre formulário com nota obrigatória.
  7. Após enviar, o detalhe mostra a avaliação e o botão desaparece; a avaliação consta no perfil público.
- **Critério de conclusão:** só existe uma avaliação por serviço concluído, com reflexo imediato no perfil público.
- **Dependências:** TT16.

#### TT18 — Registo operacional de pagamento

- **Âmbito:** api + mobile cliente + mobile profissional
- **Objectivo:** validar o registo de método e valor sem processamento financeiro.
- **Pré-condições:** TT15; reserva `pending`/`confirmed` sem pagamento.
- **Verificações:**
  1. `POST /payments` com `cash` ou `multicaixa_express` e valor igual ao total devolve 201 em `pending`.
  2. Valor diferente do acordado devolve 400 `PAYMENT_AMOUNT_MISMATCH`.
  3. Segunda tentativa para a mesma reserva devolve 409.
  4. Cliente de outra reserva recebe 403; profissional/admin não criam pagamento em nome do cliente.
  5. `PATCH /payments/:id/confirm` pelo profissional dono ou admin marca `paid` e notifica o cliente; outro profissional recebe 403.
  6. Confirmar o pagamento **não** altera o estado da reserva.
  7. `GET /bookings/:id` inclui método, valor e estado do pagamento para cliente, profissional e admin.
  8. Na app: ecrã de pagamento apresenta os dois métodos, valor fixo ao total acordado, aviso de que não há processamento automático.
  9. Botão “Registar pagamento” desabilitado sem método; loading impede duplo envio; duplicado mostra erro claro.
  10. Não existe campo de PIN, chamada a gateway, promessa de confirmação automática nem comprovativo automático.
- **Critério de conclusão:** o pagamento é registado uma única vez, visível a cliente/profissional/admin, e nunca confirma a reserva sozinho.
- **Dependências:** TT15.

---

### Fase 4 — Pedidos sob demanda e propostas

#### TT19 — Publicação e consulta de pedidos (cliente)

- **Âmbito:** api + mobile cliente
- **Objectivo:** validar publicação de pedido com localização, data e modalidade.
- **Pré-condições:** TT09; `cliente.pedidos`.
- **Verificações:**
  1. `POST /requests` com categoria, descrição, localização, data desejada e modalidade `salon` devolve 201 em aberto.
  2. Campos obrigatórios em falta, categoria inexistente e data no passado devolvem 400 `VALIDATION_ERROR` com campo.
  3. Pedido aparece em `GET /requests` do cliente e em `GET /requests/:id` do próprio.
  4. Outro cliente recebe 404/403 ao consultar pedido alheio.
  5. Na app: formulário valida antes de enviar; botão “Publicar pedido” desabilitado enquanto inválido e em loading durante o envio.
  6. Após publicar, o pedido aparece na lista com estado real e opção de ver propostas.
  7. Abas de pedidos abertos/concluídos filtram correctamente e têm estado vazio próprio.
- **Critério de conclusão:** pedido publicado é imediatamente consultável pelo autor e apenas por ele.
- **Dependências:** TT09, TT07.

#### TT20 — Matching e envio de propostas (profissional)

- **Âmbito:** api + mobile profissional
- **Objectivo:** garantir que só profissionais elegíveis recebem pedidos e propõem.
- **Pré-condições:** TT19; `prof.aprovado` com zona compatível; `prof.fora.zona`.
- **Verificações:**
  1. `GET /requests/inbox` mostra o pedido ao profissional com categoria e zona compatíveis; não mostra a `prof.fora.zona` nem a profissional não aprovado.
  2. Profissional não elegível recebe 403 ao propor.
  3. `POST /requests/:id/proposals` com preço, mensagem, validade e horário devolve 201 em `pending`.
  4. Segunda proposta do mesmo profissional no mesmo pedido devolve 409.
  5. Proposta com preço inválido, horário indisponível ou validade no passado devolve 400/409 com `code`.
  6. `GET /proposals` lista as propostas do profissional com estados `pending/accepted/rejected/expired/closed`.
  7. Na app: inbox mostra pedidos compatíveis e detalhe com descrição, zona, data e contagem de propostas.
  8. Formulário de proposta valida preço e mensagem; enviar faz a proposta aparecer em “Propostas enviadas”.
  9. Tentar propor duas vezes mostra erro claro, não ecrã branco.
- **Critério de conclusão:** matching respeita categoria, localização e disponibilidade, e nenhum profissional inelegível consegue propor.
- **Dependências:** TT19.

#### TT21 — Consulta e aceitação de propostas (cliente)

- **Âmbito:** api + mobile cliente + profissional
- **Objectivo:** validar escolha de proposta e criação de contratação consistente.
- **Pré-condições:** TT20; pedido com três propostas de profissionais diferentes.
- **Verificações:**
  1. `GET /requests/:id` devolve ao dono todas as propostas com preço, horário, mensagem e reputação do profissional.
  2. O campo de mensagem é renderizado na app com o conteúdo enviado (sem campo vazio).
  3. `POST /proposals/:id/accept` valida disponibilidade e cria reserva com o horário e a duração correctos.
  4. As restantes propostas passam a `closed` e o profissional vê o novo estado.
  5. Proposta expirada, já aceite ou de outro cliente devolve 409/403 com `code`.
  6. Conflito de disponibilidade no momento da aceitação devolve 409 e o pedido mantém-se aberto.
  7. Na app: lista de propostas ordenada, com preço, horário, mensagem e botão “Escolher”.
  8. “Escolher” pede confirmação; aceitar abre o ecrã de contratação criada com dados reais.
  9. Após aceitar, a lista mostra a proposta aceite e as restantes como fechadas.
- **Critério de conclusão:** aceitar uma proposta cria exactamente uma reserva consistente e fecha as demais, sem duplicação por duplo toque.
- **Dependências:** TT20.

---

### Fase 5 — Onboarding do profissional

#### TT22 — Registo, perfil, documento e estado de verificação

- **Âmbito:** api + mobile profissional
- **Objectivo:** cumprir “criar conta e submeter dados para verificação”.
- **Pré-condições:** TT04; `prof.pendente` e `prof.rejeitado`; ficheiros de teste da secção 3.3.
- **Verificações:**
  1. Registo profissional cria conta e conduz ao OTP, sem saltar a verificação de e-mail.
  2. `POST /providers` cria perfil profissional com categoria, descrição e dados exigidos; o perfil fica não aprovado.
  3. Após criar perfil, `GET /auth/me` devolve `role: provider` e `providerId` preenchido; a app passa à área profissional sem reiniciar.
  4. `POST /files` aceita JPEG/PNG/WebP válidos e devolve `id`, `url`, `mimeType`, `sizeBytes`; recusa GIF, vazio, excesso de tamanho e PDF renomeado com 4xx.
  5. Documento enviado é do próprio profissional; outro utilizador não consegue associar a URL ao perfil alheio (403).
  6. `POST /providers/:id/verifications` com `documentType` e `documentUrl` válidos devolve 201 em `pending`.
  7. Segundo processo pendente devolve 409; nova submissão após rejeição é aceite.
  8. Processo pendente aparece em `GET /admin/verifications/pending`.
  9. Aprovação marca `isVerified: true` e torna o profissional visível em `GET /providers`; rejeição mantém invisível, guarda motivo e notifica.
  10. Na app: ecrã de estado mostra `pending` real, com texto de espera; após rejeição mostra o motivo e permite reenviar.
  11. Profissional pendente/rejeitado não acede a reservas, pedidos nem propostas.
  12. Nenhum ecrã do onboarding usa dados fixos nem promete atendimento ao domicílio.
- **Critério de conclusão:** um profissional novo completa conta → perfil → documento → submissão pela app, e o estado mostrado corresponde sempre ao da API.
- **Dependências:** TT05, TT07.

#### TT23 — Perfil profissional e serviços

- **Âmbito:** api + mobile profissional + perfil público
- **Objectivo:** garantir gestão de perfil, preços e duração.
- **Pré-condições:** TT22; `prof.aprovado`.
- **Verificações:**
  1. `PATCH /providers/:id` actualiza nome, descrição, categoria e foto; `GET /providers/:id` público reflecte a alteração.
  2. Outro profissional/cliente recebe 403; admin autorizado não recebe 403 indevido.
  3. `POST/PATCH /services` cria e edita serviço com categoria, preço **ou** orçamento, duração e modalidade; preço/duração ausentes devolvem 400.
  4. Serviço desactivado desaparece do catálogo público e não pode ser reservado.
  5. Profissional só edita os próprios serviços (403 nos alheios).
  6. Na app: alterações de perfil e foto aparecem no perfil público do cliente após reload.
  7. Formulário de serviço valida preço e duração antes de enviar; erros aparecem junto ao campo.
  8. Lista de serviços mostra activos/inactivos e permite alternar sem perder dados.
- **Critério de conclusão:** perfil, foto e catálogo do profissional são geridos pela app e visíveis ao cliente com os valores exactos.
- **Dependências:** TT22.

#### TT24 — Portefólio do profissional

- **Âmbito:** api + mobile profissional + perfil público
- **Objectivo:** validar CRUD de portefólio com upload.
- **Pré-condições:** TT23.
- **Verificações:**
  1. `POST /providers/:id/portfolio` com imagem carregada cria item com URL acessível, título e ordem.
  2. `PATCH` actualiza título/ordem; `DELETE` remove e o item desaparece do perfil público.
  3. Escritas de outro utilizador devolvem 403; item de outro profissional não é editável.
  4. Imagem inválida devolve 4xx sem criar item parcial.
  5. Na app: adicionar imagem mostra progresso e, no fim, o item real.
  6. Remover pede confirmação e actualiza a grelha; cancelar não remove.
  7. Perfil público do cliente mostra exactamente os itens activos, na ordem definida.
- **Critério de conclusão:** portefólio gerido na app coincide com o perfil público, sem itens órfãos ou imagens inacessíveis.
- **Dependências:** TT23.

#### TT25 — Horários, excepções, bloqueios e zonas

- **Âmbito:** api + mobile profissional + disponibilidade do cliente
- **Objectivo:** garantir que a disponibilidade do profissional é respeitada na contratação.
- **Pré-condições:** TT23; `cliente.activo`.
- **Verificações:**
  1. Criar/actualizar/remover horário semanal persiste e reflecte-se em `GET /availability/slots`.
  2. Horário com formato inválido ou início ≥ fim devolve 400 com campo; sobreposição devolve 409.
  3. Criar excepção de dia não útil remove os slots desse dia; remover a excepção repõe-nos.
  4. Criar bloqueio de período remove os slots do intervalo; remover repõe.
  5. Profissional diferente recebe 403 ao alterar; leitura de horários alheios não expõe dados privados.
  6. CRUD de zonas de atendimento funciona; zona removida deixa de condicionar matching e reserva.
  7. Na app: dias e horas editáveis com validação antes do envio; excepções e bloqueios listados com data e motivo.
  8. Cliente deixa de ver slots nos períodos removidos/bloqueados, imediatamente após a alteração.
  9. Reserva em zona fora das zonas do profissional devolve 409/422.
- **Critério de conclusão:** cada alteração de disponibilidade ou zona é observável nos slots e no matching, e dados privados não vazam entre profissionais.
- **Dependências:** TT23.

---

### Fase 6 — Operação do profissional

#### TT26 — Inbox de pedidos e propostas enviadas

- **Âmbito:** mobile profissional
- **Objectivo:** validar a operação diária de pedidos na app.
- **Pré-condições:** TT20, TT22.
- **Verificações:**
  1. Inbox lista apenas pedidos elegíveis, com filtro “disponíveis” e “minhas propostas”.
  2. Abrir um pedido mostra descrição, categoria, zona, data e contagem de propostas.
  3. Enviar proposta faz o item migrar para “minhas propostas” com estado `pending`.
  4. Estados `accepted/rejected/expired/closed` são visíveis e distinguíveis.
  5. Pedido expirado deixa de aceitar proposta e a UI desactiva o botão.
  6. Erro de rede ao enviar preserva o formulário e permite repetir sem duplicar.
- **Critério de conclusão:** o profissional gere pedidos e propostas inteiramente pela app, com estados sempre iguais aos da API.
- **Dependências:** TT20, TT22.

#### TT27 — Agenda, reservas e conclusão do serviço

- **Âmbito:** mobile profissional + api
- **Objectivo:** validar confirmação, conclusão e pagamento operacional pela app.
- **Pré-condições:** TT15, TT18, TT22.
- **Verificações:**
  1. Agenda por data mostra reservas reais do profissional, ordenadas por hora.
  2. Detalhe mostra cliente, serviço, valor, estado do pagamento e histórico.
  3. “Confirmar” só aparece em `pending` e, ao tocar, o cliente passa a ver `confirmed`.
  4. “Concluir” só aparece em `confirmed`/`in_progress`; ao tocar, a avaliação do cliente fica desbloqueada.
  5. “Cancelar” pede motivo e liberta o slot.
  6. Acção inválida está desactivada; chamada forçada devolve 409 com `code`.
  7. Pagamento registado é visível e pode ser confirmado operacionalmente, sem alterar o estado da reserva.
  8. Histórico do profissional usa dados reais e paginação.
  9. Duplo toque em “Confirmar” não produz dois efeitos nem erro.
- **Critério de conclusão:** o profissional conduz a reserva de `pending` a `completed` pela app, com o cliente a ver cada transição.
- **Dependências:** TT26, TT18.

#### TT28 — Notificações do profissional

- **Âmbito:** mobile profissional + api
- **Objectivo:** garantir avisos de pedido, proposta e verificação.
- **Pré-condições:** TT22, TT26, TT27.
- **Verificações:**
  1. Novo pedido elegível gera notificação para o profissional.
  2. Nova reserva, cancelamento e reagendamento geram notificação ao profissional correspondente.
  3. Decisão de verificação (aprovado/rejeitado) gera notificação com motivo, quando rejeitado.
  4. O actor da acção não recebe notificação da própria acção.
  5. `GET /notifications` pagina; `unread-count` conta apenas não lidas do utilizador; `PATCH /:id/read` funciona só no próprio.
  6. Na app: badge de não lidas actualiza; abrir uma notificação navega para reserva/pedido/verificação correctos.
  7. Marcar como lida actualiza lista e badge; abrir duas vezes não duplica.
  8. Acesso ao ecrã restrito a profissional autenticado.
- **Critério de conclusão:** cada evento esperado gera exactamente uma notificação ao destinatário certo, e a navegação abre o recurso correcto.
- **Dependências:** TT27.

---

### Fase 7 — Administração

#### TT29 — Aprovação e rejeição de profissionais

- **Âmbito:** mobile administração + api
- **Objectivo:** validar a fila de verificação e a decisão administrativa.
- **Pré-condições:** TT22; processos pendentes.
- **Verificações:**
  1. `A01` mostra contagens reais (profissionais pendentes/aprovados, reservas, pedidos).
  2. `A06` lista processos pendentes com profissional, documento e data.
  3. `A07` mostra detalhe e documento acessível.
  4. Aprovar altera `isVerified` para `true`, remove da fila, notifica e torna o profissional visível no catálogo.
  5. Rejeitar exige motivo, mantém invisível, notifica e permite novo pedido do profissional.
  6. A decisão fica registada em auditoria com administrador, data e resultado.
  7. Profissional/cliente recebem 403 em todas as rotas e ecrãs de administração.
  8. Pesquisa de utilizadores/profissionais devolve dados reais e paginados.
  9. Duplo toque em “Aprovar” não cria duas decisões nem erro.
- **Critério de conclusão:** toda a fila de verificação é tratada pela app, com efeito imediato no catálogo e no acesso do profissional.
- **Dependências:** TT22.

#### TT30 — Catálogo, reservas e pedidos na administração

- **Âmbito:** mobile administração + api
- **Objectivo:** validar gestão de catálogo e supervisão operacional.
- **Pré-condições:** TT29; TT19; TT15.
- **Verificações:**
  1. Administrador cria/edita/desactiva categoria; a alteração reflecte-se no catálogo público.
  2. Categoria desactivada não pode ser usada em novos pedidos/serviços.
  3. Serviço moderado/desactivado desaparece do catálogo e não pode ser reservado.
  4. `A08` lista reservas e pedidos da plataforma, com filtro por estado e paginação.
  5. Detalhe administrativo mostra cliente, profissional, estado, valor e pagamento.
  6. Dados de outro perfil não são expostos a cliente/profissional.
  7. Operações acima exigem admin; qualquer outro perfil recebe 403.
- **Critério de conclusão:** alterações de catálogo têm efeito imediato no público, e a supervisão mostra dados reais e conferíveis.
- **Dependências:** TT29.

#### TT31 — Denúncias

- **Âmbito:** api + mobile cliente + mobile profissional + administração
- **Objectivo:** cumprir “denúncias consultadas e tratadas pela administração”.
- **Pré-condições:** TT29; utilizador autenticado de cada papel.
- **Verificações:**
  1. `POST /support-tickets` autenticado cria denúncia com motivo, descrição e referência (reserva/utilizador).
  2. Denúncia sem autenticação devolve 401; referência inexistente devolve 400/404.
  3. `GET /admin/tickets` lista com estado e paginação; `GET /admin/tickets/:id` mostra detalhe.
  4. `PATCH /admin/tickets/:id` actualiza estado e nota de decisão, com auditoria.
  5. Não-admin recebe 403 em todas as rotas administrativas de denúncia.
  6. Na app: denúncia pode ser submetida a partir do recurso relevante, com confirmação de envio.
  7. Administração vê a denúncia na lista, abre o detalhe e resolve com nota; o estado actualiza sem reload manual.
- **Critério de conclusão:** uma denúncia submetida por qualquer papel é consultável e resolvida pela administração, com decisão auditada.
- **Dependências:** TT30.

#### TT32 — Relatório operacional

- **Âmbito:** api + mobile administração
- **Objectivo:** validar métricas básicas do MVP, sem comissões automáticas.
- **Pré-condições:** TT30; dados em vários estados.
- **Verificações:**
  1. Relatório devolve reservas por estado, serviços concluídos, valor acordado, profissionais pendentes/aprovados, pedidos e propostas.
  2. Cada valor confere com uma consulta directa à base.
  3. Não apresenta receita automática, comissão calculada, liquidação ou projecção.
  4. `A11` está acessível na tab bar de administração e renderiza os valores da API, sem dados fixos.
  5. Período/filtro, quando existir, altera os valores de forma coerente.
  6. Perfil não-admin recebe 403.
- **Critério de conclusão:** relatório confere com a base e não inclui nenhuma métrica fora do MVP.
- **Dependências:** TT30.

---

### Fase 8 — Requisitos técnicos transversais

#### TT33 — Armazenamento de imagens

- **Âmbito:** api + infra + mobile
- **Objectivo:** garantir imagens de perfil e portefólio realmente armazenadas e acessíveis.
- **Pré-condições:** TT22, TT24.
- **Verificações:**
  1. Todo upload cria registo `File` com dono, MIME, tamanho e chave única.
  2. A URL devolvida abre sem autenticação quando pública; a mesma imagem não é reutilizável por outro utilizador.
  3. Upload duplicado com a mesma chave não sobrescreve ficheiro de outro dono.
  4. Ficheiros inválidos não deixam registo órfão nem ficheiro no armazenamento.
  5. Remover item de portefólio remove a referência pública; a imagem deixa de ser servida.
  6. Configuração de armazenamento está documentada por ambiente e não usa credenciais por omissão.
- **Critério de conclusão:** nenhuma imagem exibida na app aponta para recurso inexistente, e nenhum utilizador acede a ficheiro de outro por URL adivinhada.
- **Dependências:** TT24.

#### TT34 — Notificações de todos os eventos

- **Âmbito:** api
- **Objectivo:** validar a cobertura completa de notificações do MVP.
- **Pré-condições:** TT15, TT18, TT20, TT22, TT28.
- **Verificações:**
  1. Eventos cobertos: reserva criada/confirmada/rejeitada/cancelada/reagendada/concluída, pedido publicado, proposta recebida/aceite/rejeitada, verificação aprovada/rejeitada, pagamento confirmado.
  2. Cada evento gera exactamente uma notificação para o destinatário esperado.
  3. Actor não é notificado da própria acção.
  4. Notificação contém referência suficiente para navegar (`bookingId`, `requestId`, `verificationId`).
  5. Listagem pagina, contagem de não lidas é exacta e marcação de leitura é idempotente.
  6. Sem push remoto: nenhuma notificação depende de serviço externo.
- **Critério de conclusão:** matriz evento → destinatário → referência é verificada linha a linha, sem duplicados nem destinatários errados.
- **Dependências:** TT28.

#### TT35 — Erros, observabilidade e auditoria

- **Âmbito:** api + infra
- **Objectivo:** garantir erros tratados e operações críticas registadas.
- **Pré-condições:** TT01; acesso aos logs de teste.
- **Verificações:**
  1. Erro de negócio aparece como 4xx nos logs, com `code`, rota e `requestId`; nunca como 500.
  2. Erro 5xx induzido fica registado com stack e `requestId`, sem tokens, OTP ou dados pessoais.
  3. O `requestId` devolvido ao cliente corresponde ao log.
  4. Aprovação/rejeição de verificação, alteração de papel, alteração de catálogo, confirmação de pagamento e transições de reserva geram `AuditLog` com actor e data.
  5. Monitorização de erros está activa quando configurada, e desactivável sem quebrar a API.
  6. Nenhum erro 4xx aparece como falha no painel de monitorização.
- **Critério de conclusão:** todo erro observado num teste é rastreável do cliente ao log, e as operações críticas são auditáveis.
- **Dependências:** TT01.

#### TT36 — Backups e restauro

- **Âmbito:** api + infra
- **Objectivo:** cumprir recuperação de dados do MVP.
- **Pré-condições:** base semeada com dados de todos os fluxos.
- **Verificações:**
  1. Script de backup produz dump consistente com a base em uso.
  2. Restauro numa base limpa reproduz categorias, utilizadores, profissionais, serviços, horários, reservas, pagamentos e avaliações.
  3. Contagens e relações críticas coincidem antes e depois do restauro.
  4. O procedimento é repetível e está documentado com periodicidade e retenção.
  5. Uma aplicação restaurada autentica e serve os fluxos principais sem intervenção manual.
- **Critério de conclusão:** restauro comprovado com dados verificáveis e procedimento executável por outra pessoa.
- **Dependências:** TT01.

#### TT37 — Protecção de dados e acessos

- **Âmbito:** api + mobile
- **Objectivo:** validar as regras de segurança transversais do MVP.
- **Pré-condições:** todos os papéis; dados de dois clientes.
- **Verificações:**
  1. Nenhum endpoint devolve dados de outro utilizador sem permissão (reservas, pedidos, propostas, notificações, ficheiros, pagamentos).
  2. Identificadores são UUID válidos; `id` malformado devolve 400, não 500.
  3. Escritas validam propriedade antes de alterar; tentativa alheia não deixa efeito parcial.
  4. Token revogado/expirado não autentica nenhuma rota protegida.
  5. Dados sensíveis não aparecem em respostas, logs ou URLs públicas.
  6. A app não guarda token em local inseguro nem o imprime em logs.
  7. Profissionais não aprovados não recebem oportunidades nem ficam visíveis, mesmo por acesso directo à API.
- **Critério de conclusão:** nenhuma operação permite ler ou alterar dados de outro utilizador fora das regras do MVP.
- **Dependências:** TT07, TT35.

#### TT38 — Desempenho mínimo e comportamento sob repetição

- **Âmbito:** api + mobile
- **Objectivo:** garantir utilização aceitável nas condições do piloto.
- **Pré-condições:** base com volume realista (25+ profissionais, 100+ reservas).
- **Verificações:**
  1. Listas paginadas respondem em tempo aceitável e não carregam todos os registos.
  2. Abrir home, perfil e agenda não bloqueia a interface; há estado de carregamento.
  3. Repetir toque em acções críticas (reserva, proposta, pagamento, confirmação) não duplica efeitos.
  4. Duas reservas concorrentes no mesmo slot: uma passa, outra recebe 409.
  5. Duas aceitações concorrentes da mesma proposta: apenas uma cria reserva.
  6. App volta de segundo plano e recupera sessão e ecrã sem perder dados.
- **Critério de conclusão:** nenhuma operação crítica duplica sob repetição ou concorrência, e a app mantém-se utilizável com volume realista.
- **Dependências:** TT12, TT15, TT21.

---

### Fase 9 — Validação final

#### TT39 — Fluxos completos de ponta a ponta

- **Âmbito:** api + mobile cliente + mobile profissional + administração
- **Objectivo:** provar os fluxos da secção 5 do `docs/MVP.md` de forma contínua.
- **Pré-condições:** TT01–TT38 executados.
- **Verificações:**
  1. **Fluxo cliente:** criar conta → OTP → pesquisa/filtros → perfil público → reserva → pagamento → confirmação pelo profissional → conclusão → avaliação.
  2. **Fluxo profissional:** criar conta → OTP → perfil → documento → submissão → aprovação → perfil/portfólio/serviços → horários/zonas → pedido/proposta → reserva → confirmação → conclusão.
  3. **Fluxo administração:** aprovação → catálogo → reservas/pedidos → denúncia → relatório.
  4. Cada passo produz a notificação esperada ao destinatário certo.
  5. Nenhum passo depende de dados fixos, atalho de base ou conta pré-semeada além das contas de teste declaradas.
  6. Interromper a app a meio de um fluxo e retomar não deixa estado inconsistente.
- **Critério de conclusão:** os três fluxos correm completos sem intervenção manual na base, com evidência de cada ecrã e pedido.
- **Dependências:** TT01–TT38.

#### TT40 — Aceitação dos critérios do MVP

- **Âmbito:** api + mobile
- **Objectivo:** fechar a entrega contra a secção 10 do `docs/MVP.md`.
- **Pré-condições:** TT39.
- **Verificações:**
  1. Cada um dos 16 critérios de conclusão do MVP tem evidência registada (pedido HTTP, ecrã ou teste automatizado).
  2. Nenhum ecrã do MVP apresenta dados de demonstração fixos.
  3. Nenhuma rota, tab bar ou navegação aponta para ecrã removido ou fora do MVP.
  4. Erros de negócio devolvem 4xx com `code`; 5xx são monitorizados.
  5. Backups e restauro comprovados.
  6. Funcionalidades fora do MVP ausentes ou desactivadas.
  7. Limitações residuais (push remoto, gateway, comissões automáticas) estão documentadas como fora do MVP, não como falha de teste.
- **Critério de conclusão:** todos os critérios marcados com veredicto e evidência; nenhum “passa por inspecção visual” sem teste funcional.
- **Dependências:** TT39.

---

## 8. Matriz de rastreabilidade MVP → testes

### 8.1. Aplicação do cliente

| Requisito (`docs/MVP.md` 3.1) | Testes |
|---|---|
| 1. Criar conta e gerir perfil | TT04, TT05, TT06 |
| 2. Consultar categorias e serviços | TT09 |
| 3. Pesquisar e filtrar | TT10, TT12 |
| 4. Consultar perfis e portefólios | TT11, TT24 |
| 5. Solicitar reserva directa | TT13, TT14, TT15 |
| 6. Publicar pedido | TT19 |
| 7. Receber e consultar propostas | TT20, TT21 |
| 8. Escolher proposta e acompanhar | TT21, TT15, TT16 |
| 9. Histórico de pedidos e reservas | TT16, TT19 |
| 10. Notificações | TT28, TT34 |
| 11. Avaliar serviço concluído | TT17 |

### 8.2. Aplicação do profissional

| Requisito (`docs/MVP.md` 3.2) | Testes |
|---|---|
| 1. Conta e submissão para verificação | TT04, TT22 |
| 2. Criar/actualizar perfil | TT23 |
| 3. Portefólio | TT24 |
| 4. Serviços, preços e duração | TT23 |
| 5. Horários e zonas | TT25 |
| 6. Receber/consultar pedidos | TT26 |
| 7. Enviar propostas | TT20, TT26 |
| 8. Gerir reservas | TT27 |
| 9. Confirmar conclusão | TT15, TT27 |
| 10. Histórico e notificações | TT27, TT28 |

### 8.3. Regras, pagamentos e requisitos técnicos

| Requisito (`docs/MVP.md` 4–8) | Testes |
|---|---|
| Cinco categorias iniciais | TT01, TT09 |
| Apenas profissionais aprovados | TT07, TT22, TT37 |
| Preço e duração visíveis | TT09, TT23 |
| Horários e zonas considerados | TT13, TT25 |
| Reserva confirmada após disponibilidade | TT14, TT15, TT21 |
| Cliente vê propostas antes de escolher | TT21 |
| Avaliação associada a serviço concluído | TT17 |
| Denúncias tratadas pela administração | TT31 |
| Permissões administrativas | TT07, TT29, TT30, TT31, TT32 |
| Autenticação e sessões | TT04, TT05, TT06, TT08 |
| Autorização por perfil | TT07, TT37 |
| Protecção de dados e acessos | TT08, TT33, TT37 |
| Armazenamento de imagens | TT22, TT24, TT33 |
| Pesquisa por categoria e localização | TT10 |
| Paginação e carregamento progressivo | TT12, TT38 |
| Prevenção de reservas duplicadas | TT14, TT38 |
| Erros e conectividade | TT03, TT35 |
| Notificações de pedidos e reservas | TT28, TT34 |
| Registo e monitorização de erros | TT35 |
| Backups e recuperação | TT36 |

---

## 9. Checklist de aceitação do plano de testes

Antes de considerar a aplicação íntegra para o MVP, confirmar:

- [ ] TT01–TT40 executados, com veredicto e evidência por teste.
- [ ] Nenhum teste passa apenas por inspecção visual de um ecrã estático.
- [ ] Todos os botões dos fluxos críticos têm posição, estado, acção e falha verificados.
- [ ] `GET /auth/me` validado campo a campo nos três papéis, incluindo `role`, `isVerified` e `providerId`.
- [ ] OTP testado nos caminhos positivo, expirado, errado, reenviado e limitado por taxa.
- [ ] Matriz de autorização da secção 6 executada em todas as linhas.
- [ ] Nenhum erro de negócio devolve 5xx.
- [ ] Nenhuma lista do MVP carrega dados sem paginação.
- [ ] Reservas duplicadas impedidas em criação, aceitação de proposta e concorrência.
- [ ] Ciclo `pending → confirmed → completed` comprovado com notificações.
- [ ] Pagamento registado operacionalmente, sem gateway, PIN ou confirmação automática da reserva.
- [ ] Denúncias e relatório operacional funcionais para administração.
- [ ] Backups e restauro testados.
- [ ] Defeitos registados com severidade, passos e ponto de quebra na cadeia de diagnóstico.

---

## 10. Limites deste documento

- Não substitui os critérios de conclusão de `docs/task.md`; complementa-os com verificações de comportamento.
- Não autoriza testar, implementar ou manter funcionalidades da secção 9 do `docs/MVP.md`.
- Não define ferramentas de automação nem pipeline de CI; define o comportamento que essas ferramentas devem comprovar.
- A ausência de um teste aqui não autoriza comportamento não especificado: vale sempre o `docs/MVP.md`.

---

## Anexo A — Grelha de verificação de elementos por ecrã

Usar como guião do bloco 5. Em cada linha: confirmar **posição**, **estado**, **acção** e **falha**; registar o ponto onde a cadeia quebra (secção 4.2).

| Ecrã | Elemento | Posição esperada | Estado esperado | Acção esperada | Falha típica a registar |
|---|---|---|---|---|---|
| Início | Botão “Criar conta” | Área de acções, abaixo do texto de entrada | Sempre habilitado | Abre registo | Rota inexistente ou ecrã branco |
| Início | Botão “Entrar” | Área de acções, abaixo de “Criar conta” | Habilitado | Abre pedido de OTP | Sem reacção ao toque |
| Registo | “Continuar” | Fundo do formulário, acima do teclado | Desabilitado até nome/e-mail/telefone válidos | Envia registo e abre OTP | Pedido não sai; erro 4xx não mostrado |
| OTP | “Verificar” | Sob o campo de 6 dígitos | Desabilitado até 6 dígitos | Verifica e entra no início do papel | Duplo pedido; código correcto rejeitado |
| OTP | “Reenviar código” | Sob “Verificar”, como acção secundária | Activo após contagem; bloqueado durante espera | Novo pedido de OTP | Reenvio ilimitado; sem contagem |
| Home | Cartão de profissional | Grelha de conteúdo | Habilitado | Abre perfil com `providerId` certo | Abre perfil errado ou nada |
| Pesquisa | Campo de texto | Topo do ecrã | Focável | Filtra com debounce | Texto não chega ao pedido |
| Pesquisa | “Filtros” | Topo, à direita do campo | Habilitado | Abre filtros | Filtros não aplicam ao voltar |
| Filtros | “Aplicar” | Fundo, acção principal | Habilitado com selecção válida | Aplica e volta à lista | Lista mantém filtros anteriores |
| Filtros | “Limpar” | Junto de “Aplicar”, acção secundária | Habilitado quando há filtros | Remove todos os filtros | Limpa só parte |
| Perfil público | “Solicitar reserva” | Fundo fixo, sempre visível | Habilitado para profissional aprovado | Abre reserva com serviço/profissional | Botão coberto pela tab bar |
| Reserva — slots | Cartão de horário | Grelha de horários do dia | Só `available: true` habilitado | Selecciona o horário tocado | Slot indisponível seleccionável |
| Reserva — resumo | “Confirmar reserva” | Fundo, acima da tab bar | Desabilitado sem slot; loading durante envio | Cria reserva uma única vez | Duas reservas por duplo toque |
| Detalhe da reserva | “Cancelar” | Área de acções, separado da principal | Só em `pending`/`confirmed` | Pede motivo e cancela | Cancela sem motivo ou não liberta slot |
| Detalhe da reserva | “Reagendar” | Área de acções | Só em `confirmed` | Abre slots e valida conflito | Mantém horário após 409 |
| Detalhe da reserva | “Avaliar” | Área de acções | Só em `completed` sem avaliação | Abre formulário de avaliação | Visível em estado errado |
| Pagamento | “Registar pagamento” | Fundo do ecrã de pagamento | Desabilitado sem método | Envia `POST /payments` | Pede PIN ou promete confirmação automática |
| Pedido | “Publicar pedido” | Fundo do formulário | Desabilitado com campos inválidos | Cria pedido e abre detalhe | Publica sem localização/data |
| Propostas | “Escolher” | Por cartão de proposta | Um por proposta pendente | Pede confirmação e aceita | Aceita duas propostas |
| Onboarding profissional | “Continuar” / “Submeter” | Fundo de cada passo | Desabilitado até dados/documento válidos | Avança passo, envia documento | Passo sem validação; estado fixo |
| Verificação | Estado “Em análise” | Topo da área profissional | Reflete `pending` real | — | Mostra aprovado sem decisão |
| Agenda profissional | “Confirmar” | Cartão/detalhe da reserva | Só em `pending` | Confirma e notifica cliente | Confirma reserva de outro profissional |
| Agenda profissional | “Concluir” | Detalhe da reserva | Só em `confirmed`/`in_progress` | Conclui e desbloqueia avaliação | 500 em estado inválido |
| Administração | “Aprovar” / “Rejeitar” | Fundo do detalhe de verificação | Rejeitar exige motivo | Decide, remove da fila, notifica | Duas decisões por duplo toque |
| Administração | “Resolver denúncia” | Fundo do detalhe da denúncia | Habilitado com estado e nota | Actualiza e audita | Decisão sem auditoria |

---

## Anexo B — Exemplo de registo de teste

```
ID: TT14.8
Conta: cliente.activo@teste.ao (customer)
Pré-condição: profissional aprovado com slot 10:00 livre; serviço "Tranças box braids"
Passos: Perfil público > Solicitar reserva > escolher 10:00 > Confirmar reserva
Esperado: botão desabilitado sem slot; loading durante envio; uma reserva pending;
          ecrã de estado com dados da API; segundo toque não cria nova reserva
Observado: botão habilitado sem slot; POST /bookings devolveu 422 VALIDATION_ERROR;
           mensagem exibida correctamente; botão reabilitado
Evidência: captura do ecrã + resposta 422 {code:"VALIDATION_ERROR", field:"slot"}; requestId abc-123
Diagnóstico: falha no passo 2 (estado do elemento)
Veredicto: FALHA — Maior
```

