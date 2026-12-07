# Runbook — arranque e operação do piloto

Procedimento para colocar a API do Ngala boba num ambiente de piloto em Luanda e
mantê-lo operacional. Complementa `docs/runbook-backup.md` (backup e restauro) e
`docs/IMPLEMENTATION-LEDGER.md` (evidência das tarefas). O piloto usa a API, o
PostgreSQL/PostGIS e o armazenamento S3-compatible definidos em
`infra/docker/docker-compose.yml`; a app mobile é distribuída à parte.

## 1. Pré-requisitos

- Docker e Docker Compose no servidor alvo; portas 80 (Nginx) e 55432 (Postgres,
  apenas para backups/administração) acessíveis conforme a política de rede.
- Domínio público da API (`https://api.<dominio>/api/v1`) com TLS terminado no
  proxy do operador ou no Nginx do compose.
- Servidor SMTP com credenciais para enviar OTP.
- Bucket S3-compatible com leitura pública em `files/*` e credenciais restritas
  a escrita/leitura desse prefixo.
- Projecto Sentry (ou equivalente compatível com DSN) para erros 5xx.
- Cliente PostgreSQL 19 no host que gera backups (ou o modo `docker exec` de
  `docs/runbook-backup.md`).
- Node 26.13.1 e pnpm 9.12.3 se o deploy for feito a partir do código; a imagem
  Docker já fixa estas versões.

## 2. Configuração do ambiente

1. Copiar o template e substituir todos os valores `<...>`:

   ```bash
   cp .env.pilot.example .env
   chmod 600 .env
   ```

2. Gerar um segredo JWT novo (nunca reutilizar o de desenvolvimento):

   ```bash
   openssl rand -base64 48
   ```

3. Confirmar que ficam assim:

   | Variável | Valor obrigatório | Efeito |
   |---|---|---|
   | `DEV_OTP` | `false` | O código OTP nunca aparece na resposta da API |
   | `SEED_DEMO` | `false` | O seed não cria `admin@ngalaboba.ao` nem as contas `*@exemplo.ao` (cliente e cinco profissionais) |
   | `SENTRY_DSN` | DSN real | Erros 5xx enviados ao monitor |
   | `SENTRY_ENVIRONMENT` | `pilot` | Separa os eventos de produção |
   | `LOG_LEVEL` | `info` ou superior | Evita logs verbosos com dados pessoais |
   | `STORAGE_DRIVER` | `s3` | Imagens persistem fora do contentor efémero |
   | `S3_PUBLIC_BASE_URL` | `https://...` | URLs públicas das imagens |
   | `SMTP_HOST` / `SMTP_PORT` | servidor real | Envio do código de acesso |
   | `PUBLIC_SHARE_BASE_URL` | `https://.../api/v1` | Links de partilha abrem o domínio público, não `localhost` |

4. Validar o ficheiro antes de qualquer arranque:

   ```bash
   bash infra/scripts/pilot-preflight.sh .env
   ```

   O script falha se `DEV_OTP` não for `false`, se o `JWT_SECRET` for fraco ou de
   desenvolvimento, se faltar SMTP, `SENTRY_DSN`, configuração S3, ou se
   `SEED_DEMO=true`. Com `PILOT_CHECK_DATABASE=1` também consulta a base e falha
   se existirem as três contas de demonstração.

5. Garantir que `.env` não é versionado (já está no `.gitignore`) e que não é
   copiado para imagens nem para variáveis `EXPO_PUBLIC_*`.

## 3. Primeiro arranque

```bash
docker compose --env-file .env -f infra/docker/docker-compose.yml up -d --build
docker compose --env-file .env -f infra/docker/docker-compose.yml ps
docker compose --env-file .env -f infra/docker/docker-compose.yml logs -f api
```

O entrypoint da API:

1. aplica `prisma migrate deploy`;
2. confirma o estado com `prisma migrate status` e aborta, sem arrancar a API,
   se restar alguma migration pendente;
3. corre o seed com `SEED_DEMO=false`: cria/actualiza **apenas** as cinco
   categorias do MVP, subcategorias e geografia de Luanda;
4. arranca a API em `0.0.0.0:3000`, que repete a verificação no arranque.

O Postgres demora a ficar saudável no primeiro arranque; o `depends_on` já
espera pelo healthcheck. A API só é publicada através do Nginx (`:80`).

Verificações mínimas:

```bash
curl -fsS http://127.0.0.1/health
curl -fsS http://127.0.0.1/api/v1/categories | head -c 400
docker compose --env-file .env -f infra/docker/docker-compose.yml exec -T api \
  pnpm --filter api exec prisma migrate status
```

`GET /api/v1/categories` deve devolver exactamente as cinco categorias de topo.
Se devolver contas ou profissionais de demonstração, o `SEED_DEMO` estava
activo: parar a API, corrigir o `.env` e remover esses registos antes de abrir o
piloto.

## 4. Primeiro administrador

Não existe conta de administração no seed de produção. O acesso é criado assim:

1. A pessoa responsável instala a app, regista-se com o e-mail institucional e
   confirma o OTP (isto prova a posse do e-mail).
2. No servidor, promover a conta já registada:

   ```bash
   ADMIN_EMAIL=operacao@<dominio> \
     docker compose --env-file .env -f infra/docker/docker-compose.yml exec -T api \
     pnpm --filter api admin:grant
   ```

3. Confirmar em `GET /api/v1/auth/me` (com a sessão dessa conta) que
   `role=admin`, e que a operação ficou em `GET /api/v1/admin/audit`
   (`admin.granted`).

O comando é idempotente, não cria utilizadores e recusa e-mails inexistentes.
Repetir para cada administrador adicional; remover acessos alterando o papel na
base apenas com registo de auditoria.

## 5. Teste de e-mail e upload no ambiente alvo

Pedir um OTP para uma conta real e confirmar a recepção do e-mail:

```bash
curl -fsS -X POST https://api.<dominio>/api/v1/auth/otp/request \
  -H 'content-type: application/json' \
  -d '{"email":"operacao@<dominio>"}'
```

A resposta deve conter `sentTo` e `expiresAt`, **nunca** `devCode`. Confirmar o
código recebido com `POST /api/v1/auth/otp/verify`. Se a resposta for
`EMAIL_DELIVERY_UNAVAILABLE`/`EMAIL_DELIVERY_FAILED`, corrigir SMTP antes de
continuar.

Com o token da sessão, carregar uma imagem pequena e abrir a URL devolvida num
navegador anónimo:

```bash
TOKEN='<accessToken>'
curl -fsS -X POST https://api.<dominio>/api/v1/files \
  -H "authorization: Bearer $TOKEN" \
  -F 'file=@/caminho/imagem.png'
```

Deve devolver `{ id, url, mimeType, sizeBytes }` com `url` sob
`S3_PUBLIC_BASE_URL`, e a URL deve responder 200 sem autenticação. Isto prova o
bucket, a política pública e o driver `s3`.

## 6. Monitorização de erros

1. `SENTRY_DSN` definido e a API reiniciada.
2. Provocar um 5xx controlado (por exemplo, pedir `GET /api/v1/bookings` com um
   `authorization` inválido bem formado não gera 5xx; usar o teste de caos do
   operador ou o endpoint de saúde interno apenas se existir) e confirmar o
   evento no projecto Sentry com `environment=pilot`, `request_id`, rota e
   método.
3. Confirmar nos logs (`LOG_LEVEL=info`) que erros de negócio 4xx aparecem como
   aviso e não como falha interna.
4. Alertas recomendados no monitor: qualquer 5xx, falha de envio SMTP repetida e
   indisponibilidade do healthcheck.

## 7. Migrações e alterações de catálogo

- Aplicar migrações novas: `docker compose ... exec -T api pnpm --filter api exec prisma migrate deploy`
  e reiniciar a API. O entrypoint já as aplica no arranque e confirma-as com
  `prisma migrate status`.
- Ver o estado sem alterar nada: `pnpm --filter api db:status`. A API recusa
  arrancar com histórico pendente e indica o comando de correcção;
  `SKIP_MIGRATION_CHECK=1` desliga a verificação e não deve ser usado no piloto.
- Nunca correr `prisma db push` no piloto (pode perder dados) nem `SEED_DEMO=true`.
- O seed de catálogo é idempotente: pode ser repetido para garantir as cinco
  categorias, sem tocar em utilizadores ou reservas.
- Alterações de categorias e serviços devem ser feitas em `A05`; ficam em
  `AuditLog`.

## 8. Backup e restauro

Seguir `docs/runbook-backup.md`. Resumo operacional:

```bash
DATABASE_URL='postgresql://ngala:<password>@<host>:55432/ngala' \
BACKUP_DIR=/var/backups/ngala \
bash infra/scripts/db-backup.sh
```

- Backup diário às 02:00 UTC, retenção local de 7 dias, cópia externa diária.
- Antes de abrir o piloto e mensalmente, executar a prova de restauro para uma
  base limpa (`db-restore.sh ... --yes`) e confirmar que as contagens coincidem.
- O dump contém dados pessoais: directoria `0700`, cópia externa encriptada,
  nunca versionar.

## 9. Incidentes

1. Parar a API para impedir escritas:
   `docker compose --env-file .env -f infra/docker/docker-compose.yml stop api`.
2. Preservar a base actual e recolher evidência (logs com `request_id`, evento no
   monitor).
3. Avaliar a causa. Se for necessário restaurar, seguir a secção “Recuperação de
   incidente” de `docs/runbook-backup.md` e validar primeiro numa base temporária.
4. Confirmar `prisma migrate status` antes de arrancar a API; com pendentes ela
   recusa arrancar e lista as migrations em falta.
5. Smoke mínimo após o arranque: `/health`, `GET /categories`, OTP de um
   utilizador de teste, `GET /bookings` e `GET /admin/audit`.
6. Registar o incidente, duração e dados perdidos (RPO até 24 h).

## 10. Antes de abrir o piloto (checklist)

- [ ] `pilot-preflight.sh .env` sem falhas.
- [ ] `DEV_OTP=false` e OTP recebido por e-mail real.
- [ ] `SEED_DEMO=false`; `GET /categories` devolve 5 categorias e nenhuma conta
      de demonstração existe na base (`PILOT_CHECK_DATABASE=1`).
- [ ] Administrador criado por `admin:grant` e `admin.granted` na auditoria.
- [ ] Upload de imagem devolve URL pública 200 em janela anónima.
- [ ] `SENTRY_DSN` activo e um 5xx visível no monitor com `request_id`.
- [ ] Backup gerado, restaurado numa base limpa com contagens coincidentes e
      agendamento activo.
- [ ] TLS, domínio e `EXPO_PUBLIC_API_URL` da build mobile apontam para a API do
      piloto; a build não contém segredos.
- [ ] Push remoto continua desactivado (notificações são in-app).
- [ ] E2E em dispositivo Android/iOS executado com a build do piloto; este gate
      não é coberto pelo CI nem por browser.
- [ ] `GET /providers` e `GET /providers/:id` não devolvem telefone, e-mail nem
      `latitude`/`longitude`; um link público de partilha também não.
- [ ] `GET /admin/audit` mostra as últimas acções sensíveis com actor e data.

## 11. Privacidade, consentimento e auditoria

Comportamento a confirmar depois de aplicar as migrations:

1. **Consentimento de localização.** Guardar uma zona (`PATCH /auth/me` com
   `city`, `neighborhood` e `locationSource`) preenche `locationConsentAt` e
   `locationSource` e grava `location.updated`. `GET /auth/me` devolve a data; a
   app mostra-a em `C30`.
2. **Revogação.** `PATCH /auth/me` com `{"city":null,"neighborhood":null}`
   apaga a zona, anula `locationConsentAt`/`locationSource`, preenche
   `locationRevokedAt` e grava `location.revoked`. O próximo ecrã que use
   localização volta a pedir autorização ou usa o preenchimento manual.
3. **Telefone.** Alterar o número grava `profile.phone_changed` com valores
   mascarados (ex.: `+244***11`); o número completo não aparece na auditoria.
4. **Partilha.** Criar e revogar links grava `share_link.created` e
   `share_link.revoked`; links expirados/revogados respondem 410.
5. **Respostas públicas.** Verificar com sessão anónima que
   `GET /public/shares/:token`, `GET /providers` e `GET /providers/:id` não
   contêm `phone`, `email` nem coordenadas decimais. O detalhe protegido da
   reserva é a única resposta com coordenadas do estabelecimento.
6. **Logs.** Com `LOG_LEVEL=info`, confirmar que as linhas de 4xx/5xx têm apenas
   método, rota, estado, código, `request_id` e id de utilizador; nenhum corpo
   com telefone, áudio ou imagem. O Sentry não deve mostrar `request` nem
   breadcrumbs.

A consulta de auditoria não é pública: apenas `admin` acede a `GET /admin/audit`.
Não copiar telefones completos para tickets, e-mails ou capturas de ecrã de
suporte. O áudio continua condicionado à decisão de produto (T42) e, quando for
implementado, segue os mesmos controlos de dono e visibilidade dos ficheiros.

## 12. Limitações conhecidas

- Não há alta disponibilidade, PITR nem replicação: RPO até 24 horas.
- A API não processa pagamentos; o registo é operacional (dinheiro/Multicaixa
  Express confirmado manualmente).
- Não há push remoto, chat nem comissões automáticas (fora do MVP).
- O armazenamento local (`STORAGE_DRIVER=local`) é apenas para desenvolvimento;
  em piloto usar S3-compatible.
- A conta de operação não pode partilhar o token; a web móvel guarda a sessão no
  armazenamento do dispositivo e esse risco deve ser aceite para o piloto.
