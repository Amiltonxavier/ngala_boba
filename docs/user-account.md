# Ngala boba — contas de acesso

**Uso:** desenvolvimento, testes e validação do MVP.
**Actualizado:** 30 de novembro de 2026.
**Regras de acesso:** a autenticação é feita por e-mail + código OTP. Não existe palavra-passe. Estas contas são criadas pelo seed de demonstração e **não devem existir em piloto ou produção**.

## Como obter o código OTP

1. Fazer `POST /api/v1/auth/otp/request` com o e-mail da conta.
2. Em desenvolvimento local, com `DEV_OTP=true`, a resposta inclui `devCode` e o código também é impresso no servidor.
3. Confirmar com `POST /api/v1/auth/otp/verify` usando `email` + `code`. A resposta cria a sessão da app.
4. Em piloto/produção, `DEV_OTP=false`: o código vai por SMTP e não aparece na resposta da API.

## Contas do seed de demonstração

| E-mail | Perfil (`role`) | Dados de perfil | Telefone (seed) | Como usar |
|---|---|---|---|---|
| `admin@ngalaboba.ao` | `admin` — administração da plataforma | `Administração Ngala boba`, verificado | `+244923000222` | OTP → área de administração: aprovar profissionais, gerir catálogo, pedidos/reservas, denúncias e relatórios |
| `ana@exemplo.ao` | `provider` — profissional aprovada | `Ana Manuel`, cabeleireira em Luanda/Talatona, serviço “Tranças box braids”, portefólio e horário 09:00–17:00 | `+244923000111` | OTP → área profissional: perfil, serviços, horários, inbox de pedidos, propostas, reservas e pagamentos |
| `cliente@exemplo.ao` | `customer` — cliente | `Joana Silva`, verificada | `+244923000333` | OTP → área do cliente: pesquisa, reserva directa, pedido, propostas, notificações e avaliação |

Notas:

- O perfil é decidido pelo campo `role` da conta; `isVerified=true` é necessário para aceder às áreas protegidas.
- A profissional `ana@exemplo.ao` é a única conta com perfil público no seed actual; as outras duas não têm perfil de profissional.
- O telefone é obrigatório desde a T37: o registo exige um número angolano válido e grava-o sempre como `+2449XXXXXXXX`; o mesmo número não pode estar em duas contas (409).
- Contas anteriores à T37 que ainda não tenham telefone mantêm acesso, mas o campo torna-se obrigatório na primeira vez que guardam `C41` (editar perfil): a app não deixa guardar o perfil sem um número válido.

## Criar as contas localmente

```bash
# Base de desenvolvimento (PGlite) e seed de demonstração
pnpm db:dev
pnpm db:seed

# Base em Docker com PostgreSQL 19 + PostGIS 3.7
docker compose --env-file .env -f infra/docker/docker-compose.yml up -d postgres
DATABASE_URL='postgresql://kubika:kubika@localhost:5432/kubika?schema=public' pnpm db:seed
```

O seed é idempotente: repeti-lo não duplica contas. Em `NODE_ENV=production`, as contas de demonstração só são criadas com `SEED_DEMO=true`; em piloto/produção usar `SEED_DEMO=false`.

Para promover uma conta real a administrador sem seed de demonstração, depois de ela entrar uma vez por OTP:

```bash
ADMIN_EMAIL=operacao@exemplo.ao pnpm --filter api admin:grant
```

A promoção fica registada em `GET /api/v1/admin/audit` como `admin.granted`.

## Segurança

- `DEV_OTP=true` apenas em desenvolvimento: devolve o código na resposta e escreve-o no servidor. Nunca usar em piloto ou produção.
- Não partilhar códigos OTP, tokens de sessão nem o `JWT_SECRET`.
- Não reutilizar estas contas nem os seus e-mails num ambiente público.
- Os dados de demonstração servem para testar estados e fluxos; não representam pessoas reais.
