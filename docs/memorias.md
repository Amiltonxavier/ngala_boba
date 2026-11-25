# Memórias operacionais — Ngala boba

> Estado verificado em 25 de Novembro de 2026, no `HEAD` actual. Este documento descreve o código presente; o plano de lançamento e os critérios de aceitação estão em [`mvp.md`](./mvp.md). Uma tela ou endpoint existente não é prova de fluxo aceite para piloto.

## Estado actual

- Monorepo com `apps/api` (NestJS + Prisma), `apps/mobile` (Expo Router), `packages/contracts` e `packages/shared`. A consola admin web não existe neste checkout; a API mantém endpoints administrativos.
- A app mobile tem 112 ecrãs de referência (C01–C60, P01–P24, E01–E12, A01–A16), além de telas de autenticação e feedback. Os adaptadores de rota estão em `apps/mobile/src/app/`; os componentes estão em `apps/mobile/src/features/`.
- A estrutura mobile activa inclui `src/app`, `src/assets`, `src/core`, `src/features`, `src/services`, `src/shared`, `src/store` e `src/theme`. O Expo Router reconheceu `src/app` como raiz no export web.
- As telas são de estados mistos: há fluxos cliente ligados à API, mas várias telas de cliente, profissional, business e admin continuam estáticas ou usam conteúdo de demonstração. Consultar `mvp.md` para o escopo autorizado e os gates; não inferir que as 112 telas estão integradas.

## Stack e execução local

| Item | Configuração no repositório |
|---|---|
| Node | `26.13.1` em `.nvmrc`, `package.json`, CI e imagem Docker da API |
| pnpm | `9.12.3` em `package.json` |
| Expo / Expo Router | Expo `~58.0.26`, Router `~58.0.26` |
| API | NestJS, Prisma e prefixo `/api/v1` |
| Database local | PGlite via `pnpm db:dev`; não substitui validação em PostgreSQL + PostGIS real |
| API mobile | `EXPO_PUBLIC_API_URL`, exemplo `http://localhost:3000/api/v1` |

O Node escolhido para desenvolvimento/CI é `26.13.1`, fixado em `.nvmrc` e verificado pelo workflow. A imagem da API usa `node:26.13.1-alpine3.23`.

Comandos disponíveis a partir da raiz:

```bash
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:dev                 # manter num terminal
pnpm db:push
pnpm db:seed
pnpm dev
pnpm lint
pnpm typecheck
pnpm test
pnpm --filter mobile exec expo export --platform web
```

`localhost` serve para browser no mesmo computador; emulador ou dispositivo físico precisa do host/IP alcançável a partir desse dispositivo. Não copiar segredos de `.env` para `.env.example` nem para variáveis `EXPO_PUBLIC_*`.

## Inicialização, rede e sessão mobile

- `apps/mobile/src/app/_layout.tsx` carrega fontes, estilos, `GestureHandlerRootView`, providers e navegação Expo Router.
- `src/core/config/environment.ts` obtém a URL de API de `EXPO_PUBLIC_API_URL`/configuração Expo e usa `http://localhost:3000/api/v1` como fallback local. `src/core/config/apiUrl.ts` valida URL absoluta HTTP(S), host e sufixo `/api/v1`; erro de configuração chega à UI pelo cliente HTTP. Em erro de rede no native com host loopback, a mensagem orienta a usar o IP LAN do computador. A validação não consegue provar conectividade do host.
- `src/core/network/httpClient.ts` centraliza headers, timeout, token, envelope e erros de rede/API.
- `src/core/providers/AppProviders.tsx` inicializa sessão e disponibiliza React Query.
- `src/store/sessionStore.ts` usa `localStorage` no browser e `expo-secure-store` em iOS/Android. O `localStorage` não é armazenamento seguro para token numa aplicação web pública; trocar para cookie `httpOnly` ou fechar uma decisão de segurança antes do piloto.
- Autenticação por e-mail/OTP está em `src/features/auth`. O ecrã OTP usa seis caixas, reenvio e navegação após verificação. `DEV_OTP`/`devCode` são apenas para desenvolvimento/testes; verificar a configuração efectiva do deploy e SMTP antes do piloto.

## Serviços mobile observados

Os serviços e hooks partilhados estão em `src/services/`, `src/features/*/services/` e `src/shared/hooks/`. Os fluxos cliente de disponibilidade, criação idempotente de reserva, detalhe, cancelamento, reagendamento e avaliação chamam API. Isso ainda não equivale a conclusão: nenhum passou no gate E2E com PostgreSQL + PostGIS e autorização real.

Não assumir como funcional uma ação apenas porque há um botão, rota, contrato ou endpoint. Registar para cada fluxo: rota, endpoint, payload/ID real, estados loading/vazio/erro/sucesso, regra de autorização, persistência e teste integrado.

## Persistência e dados de demonstração

- Migrations versionadas estão em `apps/api/prisma/migrations/`; o schema e seed ficam em `apps/api/prisma/`.
- O seed usa `upsert` para categorias, geografia e utilizadores de demonstração; modalidades permitidas são agora apenas `salon` e o seed já não cria regra de comissão. Continua a ser conteúdo de demonstração; não executar em produção sem garantir isolamento desses dados.
- O histórico local `apps/api/.data/postgres` contém ficheiros de runtime e não deve entrar em commits. `.freebuff/` e `.turbo/` também ficam fora do versionamento.
- Ainda é necessário validar migrations e constraints num PostgreSQL + PostGIS limpo; PGlite local não cobre esse gate.

## Verificações e limitações conhecidas

- Em 25/11/2026, com Node 22.23.3 e pnpm 9.12.3, `pnpm install --frozen-lockfile --offline` instalou os 998 pacotes numa cópia limpa em `/tmp/ngala-boba-clean-phase0`, sem `.env`, `.freebuff`, dados locais ou `node_modules` preexistente. O runtime foi depois padronizado em Node 26.13.1 e CI/Docker alinhados; esta etapa regista validações actualizadas em `IMPLEMENTATION-LEDGER.md`.
- Após a validação de URL API, os testes mobile passaram com 14 casos; inclui URL inválida, sufixo `/api/v1` e orientação para host loopback. O export web também passou com o tratamento de configuração integrado.
- `pnpm --filter api exec prisma validate`, `pnpm --filter api db:generate` passaram. `db:push` e `db:seed` foram executados duas vezes contra uma instância PGlite temporária em `/tmp`; o seed repetiu sem erro. Isto não valida migrations PostGIS nem PostgreSQL real.
- A API arrancou na porta local 3301 ligada à PGlite temporária; `GET /api/v1/categories` devolveu `success: true` com as categorias semeadas. A raiz de dados da PGlite ficou em `/tmp/ngala-boba-mvp-db`, sem tocar em `apps/api/.data/postgres`.
- A cópia limpa exportou web e o Expo confirmou `src/app` como raiz. PostgreSQL + PostGIS real, migrations PostGIS, SMTP, testes E2E e instalação de dispositivo continuam pendentes.
- Este registo não atesta testes E2E, execução em dispositivo, SMTP real, migrations em PostGIS, segurança de papéis, backup ou deploy.
- O ledger contém verificações históricas de 20/11/2026, incluindo smoke temporário e caminhos anteriores. Tratar essas linhas como evidência histórica, não como prova do estado actual do MVP.

## Próximos passos normativos

1. Fechar os gates restantes da Fase 0 de `mvp.md`: confirmar a versão Node escolhida no pipeline e validar migrations em PostgreSQL + PostGIS real.
2. Fechar os P0 pela ordem de dependência definida em `mvp.md`; não expor fluxos fora do MVP por rota directa/deep link.
3. Actualizar o ledger com comandos reproduzíveis e resultado, incluindo limitações do ambiente. Não marcar um fluxo como concluído sem teste integrado com persistência e autorização.
