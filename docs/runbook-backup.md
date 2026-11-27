# Runbook — backup e recuperação

Procedimento operacional para a base PostgreSQL do Ngala boba. Os scripts estão em
`infra/scripts/db-backup.sh` e `infra/scripts/db-restore.sh`; a consulta de
contagens usada por ambos é `infra/scripts/db-counts.sql`.

## Política do MVP

| Item | Valor |
|---|---|
| Tipo | dump lógico completo (`pg_dump --format=custom`) |
| Frequência | diário às 02:00 UTC |
| Retenção local | 7 dias (`BACKUP_RETENTION_DAYS`) |
| Cópia externa | diária para armazenamento fora do servidor da base |
| RPO | até 24 horas |
| RTO alvo | cerca de 1 hora |
| Prova de restauro | mensal, numa base limpa, com comparação de contagens |

O dump é consistente para uma base em utilização (snapshot MVCC do `pg_dump`),
mas não substitui point-in-time recovery. WAL archiving/PITR não está configurado
neste MVP; se for exigido RPO inferior a 24 horas, configurar arquivo de WAL no
PostgreSQL e um servidor de recuperação.

## Pré-requisitos

- `pg_dump`, `pg_restore` e `psql` da mesma versão major do servidor (o compose
  usa PostgreSQL 19; instalar `postgresql-client-19` noutro host).
- `DATABASE_URL` da base de origem e `RESTORE_DATABASE_URL` de uma base de
  destino limpa. As URLs com `?schema=public` do Prisma são aceites: o script
  remove esse parâmetro antes de chamar as ferramentas do PostgreSQL.
- O utilizador precisa de ler todas as tabelas para o backup e de criar/alterar
  objectos na base de destino para o restauro.
- Node.js disponível (usado para normalizar e ocultar credenciais nas mensagens).

## Backup

Com acesso directo à base (runner de backup, host com cliente PostgreSQL):

```bash
DATABASE_URL='postgresql://utilizador:password@host:5432/kubika' \
BACKUP_DIR=/var/backups/ngala \
BACKUP_RETENTION_DAYS=7 \
bash infra/scripts/db-backup.sh
```

O script:

1. cria `ngala-<UTC>.dump` em formato custom, sem owner/grants;
2. grava `ngala-<UTC>.dump.sha256` e `ngala-<UTC>.dump.counts` (categorias,
   utilizadores, profissionais, serviços, reservas e pagamentos);
3. limita a directoria a `0700`, falha se o dump ou as contagens ficarem vazios
   e remove dumps mais antigos do que a retenção;
4. imprime a URL com a password oculta.

Exemplo de agendamento no host (crontab do utilizador que corre o backup). O
ficheiro `/etc/ngala/backup.env` deve ser `0600` e conter apenas
`DATABASE_URL=postgresql://...`:

```cron
0 2 * * * cd /srv/ngala-boba && set -a && . /etc/ngala/backup.env && set +a && BACKUP_DIR=/var/backups/ngala bash infra/scripts/db-backup.sh >> /var/log/ngala-backup.log 2>&1
```

Copiar os ficheiros para fora do servidor após cada execução, por exemplo com
`rsync` ou um cliente do armazenamento objectos. A cópia externa deve ser
encriptada e ter credenciais próprias; o script não encripta o dump.

Num host sem cliente PostgreSQL mas com Docker, gerar o dump dentro do contentor
e repetir manualmente o checksum/contagens:

```bash
docker compose --env-file .env -f infra/docker/docker-compose.yml exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > /var/backups/ngala/ngala-$(date -u +%Y%m%dT%H%M%SZ).dump
```

Este modo não aplica retenção, checksum nem contagens; preferir o script num
runner com o cliente instalado.

## Prova de restauro (mensal e antes de um deploy de risco)

1. Criar uma base limpa no mesmo servidor ou num servidor de ensaio:

   ```bash
   psql "postgresql://utilizador:password@host:5432/postgres" \
     -c 'DROP DATABASE IF EXISTS ngala_restore' \
     -c 'CREATE DATABASE ngala_restore'
   ```

2. Restaurar o dump mais recente com confirmação explícita:

   ```bash
   RESTORE_DATABASE_URL='postgresql://utilizador:password@host:5432/ngala_restore' \
   RESTORE_CONFIRM=yes \
   bash infra/scripts/db-restore.sh /var/backups/ngala/ngala-<UTC>.dump
   ```

3. O script confirma o checksum, restaura numa única transacção
   (`--clean --if-exists --exit-on-error`) e compara as contagens restauradas
   com as do backup. A prova só passa se o `diff` não tiver diferenças.

4. Registar data, ficheiro, checksum, contagens e duração no livro de operações.

Sem `--yes`/`RESTORE_CONFIRM=yes`, o script recusa o restauro. Também recusa
quando `RESTORE_DATABASE_URL` normalizada é igual a `DATABASE_URL`. O `--clean`
remove objectos existentes na base de destino, por isso nunca apontar o restauro
para a base de produção em funcionamento.

## Recuperação de incidente

1. Parar a API para impedir escritas (`docker compose ... stop api` ou parar o
   processo gerido).
2. Avaliar a causa e preservar a base actual (se ainda estiver acessível) antes
   de qualquer operação destrutiva.
3. Criar uma base limpa com o nome definitivo ou restaurar para uma base
   temporária e validar primeiro aí.
4. Executar o restauro com o dump mais recente que passe no checksum.
5. Confirmar `prisma migrate status` com o `DATABASE_URL` restaurado; migrations
   em falta indicam um dump anterior ao deploy e devem ser aplicadas antes de
   arrancar a API.
6. Arrancar a API e executar um smoke mínimo: `GET /api/v1/categories`, login
   OTP de um utilizador de teste, `GET /api/v1/bookings` e `GET /api/v1/admin/audit`.
7. Repetir a prova de restauro e documentar o incidente.

## CI

O workflow `.github/workflows/ci.yml` instala o cliente PostgreSQL 19, gera um
backup da base semeada, cria `kubika_restore`, restaura e compara as contagens.
O mesmo comando pode ser executado localmente contra uma base limpa.

## Segurança e limitações

- O dump contém dados pessoais (e-mails, telefones, URLs de documentos). A
  directoria é criada com `0700`, mas o ficheiro não é encriptado pelo script;
  restringir o acesso, encriptar a cópia externa e nunca versionar `backups/`.
- As passwords são ocultadas nas mensagens, mas continuam visíveis na linha de
  comando do processo enquanto corre; usar variáveis de ambiente ou ficheiro de
  credenciais do PostgreSQL em produção.
- É um dump lógico diário: não há PITR, replicação nem restauro incremental.
- O restauro assume uma versão major compatível; extensões como PostGIS exigem
  que o utilizador de destino possa criá-las.
- A retenção só limpa a directoria local; a política da cópia externa é
  responsabilidade do operador.
