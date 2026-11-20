# Ngala boba — Modelação da Base de Dados

> **Documento:** `DATABASE.md`  
> **Produto:** Ngala boba — «Estou aqui» em Kimbundu  
> **Versão:** 2.0  
> **Estado:** Proposta técnica para o MVP  
> **Fonte de referência:** `prd.md`  
> **SGBD:** PostgreSQL 19 + PostGIS 3.7  
> **ORM:** Prisma 7 (`apps/api/prisma/schema.prisma`)  
> **Mercado inicial:** Angola — Luanda

---

# 1. Objectivo e escopo

Este documento define o modelo de dados da Ngala boba, derivado directamente do `prd.md`.

A base de dados é o núcleo transaccional do marketplace e deve suportar as três capacidades fundamentais do produto:

1. **Descobrir** — encontrar profissionais e serviços por categoria, localização e proximidade.
2. **Contratar** — reservar directamente ou receber e escolher propostas para pedidos sob demanda.
3. **Gerir** — acompanhar reservas, pagamentos, avaliações e notificações.

## 1.1 O que faz parte do MVP

| PRD | Domínios de dados envolvidos |
|---|---|
| 3.1 Autenticação e perfis | `identity`, `users`, `providers`, `organizations` |
| 3.2 Catálogo e descoberta | `catalog`, `geography`, `reviews` |
| 3.3 Gestão de serviços | `catalog` |
| 3.4 Reservas directas | `availability`, `bookings` |
| 3.5 Pedidos sob demanda | `requests`, `matching` |
| 3.6 Notificações | `notifications` |
| 3.7 Pagamentos e comissões | `payments`, `finance` |
| 3.8 Avaliações e reputação | `reviews` |
| 3.9 Administração | `identity`, `support`, `audit` |

## 1.2 O que NÃO faz parte do MVP

O PRD (secção 4) e a decisão de produto sobre o chat definem o seguinte como fora de escopo. **Não devem ser criadas tabelas para estas funcionalidades na primeira entrega:**

- **Chat entre cliente e profissional** — não faz parte do MVP. Não existe schema `messaging`, nem tabelas de conversas ou mensagens. A comunicação limita-se a notificações.
- Matching preditivo, recomendações por IA e assistentes virtuais — o matching inicial usa apenas regras explícitas.
- Carteira digital, transferências entre utilizadores, crédito, parcelamentos e liquidação totalmente automatizada.
- Promoções, códigos de desconto e regras de preço avançadas.
- Reembolsos, razão/ledger completo e liquidações (settlements).
- Expansão geográfica, múltiplas moedas e múltiplos mercados — apenas AOA e Luanda.
- Feed social, seguidores, directos e comunidades.
- Facturação, stock, ERP e logística própria.

> Estas funcionalidades poderão ser introduzidas em versões futuras sem alterar os princípios deste modelo.

---

# 2. Princípios de modelação

1. Integridade referencial explícita — toda relação estrutural é uma foreign key.
2. Consistência transaccional nas operações de reserva, pagamento e comissão.
3. Prevenção de reservas sobrepostas no próprio banco de dados.
4. Histórico append-only para estados, auditoria e eventos.
5. Separação lógica por schemas PostgreSQL na mesma base de dados.
6. Snapshots de preço e localização para preservar o valor acordado no momento da contratação.
7. Identificadores não previsíveis e não sequenciais.
8. Nenhuma tabela de domínio fora do MVP «por antecipação».
9. O `schema.prisma` é a fonte de verdade; as migrations são geradas a partir dele.

---

# 3. Stack e ferramentas

| Ferramenta | Versão | Utilização no modelo de dados |
|---|---|---|
| PostgreSQL | 19 | Persistência transaccional principal |
| PostGIS | 3.7 | Tipo `geography`, índices GiST e pesquisa por proximidade |
| Prisma | 7 | `schema.prisma`, `migrate` e acesso a dados |
| Node.js | 26 LTS | Runtime do backend |
| TypeScript | 6 | Tipagem dos modelos e contratos |
| Redis | 8 | Cache e coordenação; não guarda estado de verdade |
| BullMQ | 6 | Jobs assíncronos alimentados pelo outbox |
| Docker Engine | 29 | Ambientes locais e de CI consistentes |

> As versões coincidem com as definidas em `ARCHITECTURE.md`, secção 25.

---

# 4. Schemas PostgreSQL

A separação é lógica (schemas na mesma base de dados), alinhada com os módulos do backend.

| Schema | Responsabilidade | MVP |
|---|---|---|
| `identity` | Sessões, códigos OTP, papéis e permissões | Sim |
| `users` | Contas e perfis de clientes | Sim |
| `organizations` | Estabelecimentos, filiais e equipas | Sim |
| `providers` | Profissionais, localizações, portefólio e verificação | Sim |
| `catalog` | Categorias, serviços, variantes e complementos | Sim |
| `geography` | País, província, município, localidade e coordenadas | Sim |
| `availability` | Horários, excepções e bloqueios | Sim |
| `bookings` | Reservas, itens, estados e reagendamentos | Sim |
| `requests` | Pedidos sob demanda | Sim |
| `matching` | Execuções, candidatos e propostas | Sim |
| `payments` | Métodos de pagamento e transacções | Sim |
| `finance` | Regras e registos de comissão | Sim |
| `reviews` | Avaliações de profissionais | Sim |
| `notifications` | Notificações e entregas (push/email) | Sim |
| `support` | Denúncias e ocorrências | Sim |
| `audit` | Auditoria das operações relevantes | Sim |
| `system` | Outbox, idempotência e ficheiros | Sim |
| `messaging` | Chat | **Não** |
| `pricing` | Promoções e descontos | **Não** |
| `statistics` | Tabelas agregadas de indicadores | **Não** |

> Indicadores básicos da administração são calculados por consultas sobre as tabelas transaccionais. Agregações passam a existir quando o volume o justificar.

---

# 5. Convenções

## 5.1 Identificadores

```sql
id UUID PRIMARY KEY DEFAULT gen_random_uuid()
```

- UUID para todas as entidades.
- Foreign keys terminadas em `_id`.
- O UUID não substitui autorização: a propriedade do recurso continua a ser validada na aplicação.

## 5.2 Datas e horas

```sql
TIMESTAMPTZ
```

- Instantes guardados em UTC.
- Timezone IANA aplicável guardado quando relevante (`Africa/Luanda`).
- Intervalos semi-abertos `[início, fim)` para disponibilidade e reservas.
- ` DATE` para dias sem hora (ex.: data pretendida num pedido).

## 5.3 Valores monetários

```sql
amount NUMERIC(19, 4)
currency CHAR(3)
```

- Nunca `FLOAT` ou `REAL`.
- Valor e moeda (`AOA`) sempre armazenados juntos.
- O total da reserva é gravado no momento da confirmação (`price_snapshot`) e não recalculado retroactivamente.

## 5.4 Estados

- `VARCHAR` com `CHECK` ou tabela de referência, nunca ENUM PostgreSQL rígido.
- Transições de estado validadas na camada de domínio e registadas em tabelas de histórico.

## 5.5 JSONB

Apenas para metadados, configurações, snapshots e payloads de eventos. Não substitui relações nem colunas que precisem de constraints ou filtros frequentes.

## 5.6 Nomenclatura

- `snake_case`, tabelas no plural.
- `created_at`, `updated_at` em todas as tabelas mutáveis.
- `deleted_at` apenas onde exista exclusão lógica.
- Prefixos `is_` / `has_` para booleanos.

---

# 6. Extensões

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

| Extensão | Utilização |
|---|---|
| `pgcrypto` | `gen_random_uuid()` e funções criptográficas |
| `postgis` | `geography(Point, 4326)` e `ST_DWithin` |
| `btree_gist` | Constraint de exclusão de reservas sobrepostas |
| `pg_trgm` | Pesquisa textual aproximada por nome |

As extensões são criadas na primeira migration.

---

# 7. Visão geral do modelo

```mermaid
flowchart TD
    ID[identity] --> USR[users]
    USR --> PRV[providers]
    USR --> ORG[organizations]
    PRV --> ORG
    PRV --> GEO[geography]
    PRV --> CAT[catalog]
    ORG --> CAT

    PRV --> AVA[availability]
    AVA --> BOOK[bookings]
    CAT --> BOOK
    USR --> BOOK

    USR --> REQ[requests]
    REQ --> MTC[matching]
    PRV --> MTC
    MTC --> BOOK

    BOOK --> PAY[payments]
    PAY --> FIN[finance]
    BOOK --> REV[reviews]

    USR --> NOT[notifications]
    BOOK --> NOT
    MTC --> NOT

    ORG --> SUP[support]
    USR --> SUP
    USR --> AUD[audit]
    BOOK --> OUT[system/outbox]
```

---

# 8. Domínio: Identidade

## 8.1 `identity.sessions`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → `users.users(id)` |
| `refresh_token_hash` | VARCHAR(255) | Único; nunca guardar o token em claro |
| `expires_at` | TIMESTAMPTZ | Obrigatório |
| `revoked_at` | TIMESTAMPTZ | Opcional |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

Regras: sessão revogada não pode ser reutilizada; limpeza periódica de sessões expiradas.

## 8.2 `identity.verification_codes`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → `users.users(id)`; nulo se ainda não existe conta |
| `email` | CITEXT | Destinatário |
| `code_hash` | VARCHAR(255) | Código OTP com hash |
| `purpose` | VARCHAR(30) | `login`, `email_verification` |
| `expires_at` | TIMESTAMPTZ | Obrigatório |
| `consumed_at` | TIMESTAMPTZ | Opcional |
| `attempts` | INTEGER | `DEFAULT 0`, máximo definido na aplicação |
| `created_at` | TIMESTAMPTZ | — |

Regras:

- Índice único parcial `(user_id, purpose)` onde `consumed_at IS NULL`.
- Código expirado ou com tentativas esgotadas não é válido.
- Envio por e-mail via Nodemailer; em desenvolvimento/teste via Ethereal Email.

## 8.3 `identity.roles`, `identity.permissions`, `identity.user_roles`, `identity.role_permissions`

| Tabela | Campos principais | Regra |
|---|---|---|
| `identity.roles` | `id`, `name`, `description`, `created_at` | `UNIQUE(name)`; `client`, `provider`, `organization_admin`, `platform_admin` |
| `identity.permissions` | `id`, `key`, `description`, `created_at` | `UNIQUE(key)` |
| `identity.user_roles` | `user_id`, `role_id`, `created_at` | PK `(user_id, role_id)` |
| `identity.role_permissions` | `role_id`, `permission_id`, `created_at` | PK `(role_id, permission_id)` |

---

# 9. Domínio: Utilizadores

## 9.1 `users.users`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `full_name` | VARCHAR(180) | Obrigatório |
| `email` | CITEXT | Único entre contas activas |
| `phone_number` | VARCHAR(30) | Opcional, único quando preenchido |
| `status` | VARCHAR(30) | `active`, `suspended`, `deleted` |
| `email_verified_at` | TIMESTAMPTZ | Opcional |
| `last_login_at` | TIMESTAMPTZ | Opcional |
| `created_at` / `updated_at` / `deleted_at` | TIMESTAMPTZ | — |

Regras: autenticação exclusivamente por e-mail + OTP — não existe coluna de palavra-passe.

## 9.2 `users.user_profiles`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → `users.users(id)`, `UNIQUE` |
| `bio` | TEXT | Opcional |
| `avatar_file_id` | UUID | FK → `system.files(id)` |
| `date_of_birth` | DATE | Opcional |
| `locality_id` | UUID | FK → `geography.localities(id)` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

---

# 10. Domínio: Organizações

## 10.1 `organizations.organizations`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `owner_user_id` | UUID | FK → `users.users(id)` |
| `name` | VARCHAR(180) | Obrigatório |
| `slug` | VARCHAR(200) | Único |
| `document_number` | VARCHAR(50) | Único quando preenchido |
| `email` / `phone_number` | VARCHAR | Contacto público |
| `status` | VARCHAR(30) | `pending`, `active`, `suspended` |
| `created_at` / `updated_at` / `deleted_at` | TIMESTAMPTZ | — |

## 10.2 `organizations.branches`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `organization_id` | UUID | FK → `organizations.organizations(id)` |
| `name` | VARCHAR(120) | — |
| `location_id` | UUID | FK → `geography.locations(id)` |
| `phone_number` | VARCHAR(30) | Opcional |
| `is_primary` | BOOLEAN | `DEFAULT false` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

`UNIQUE (organization_id, name)`. Apenas uma filial principal por organização (índice único parcial).

## 10.3 `organizations.members`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `organization_id` | UUID | FK |
| `user_id` | UUID | FK → `users.users(id)` |
| `role` | VARCHAR(30) | `owner`, `manager`, `staff` |
| `status` | VARCHAR(20) | `active`, `inactive` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

`UNIQUE (organization_id, user_id)`.

---

# 11. Domínio: Profissionais

## 11.1 `providers.providers`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → `users.users(id)`, `UNIQUE` |
| `display_name` | VARCHAR(120) | Nome público |
| `slug` | VARCHAR(150) | Único |
| `bio` | TEXT | Opcional |
| `verification_status` | VARCHAR(20) | `unverified`, `pending`, `verified`, `rejected` |
| `status` | VARCHAR(20) | `active`, `suspended` |
| `created_at` / `updated_at` / `deleted_at` | TIMESTAMPTZ | — |

O selo de «profissional verificado» na descoberta depende de `verification_status = 'verified'`.

## 11.2 `providers.provider_organizations`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `provider_id` | UUID | FK → `providers.providers(id)` |
| `organization_id` | UUID | FK |
| `branch_id` | UUID | FK → `organizations.branches(id)`, opcional |
| `relationship_type` | VARCHAR(20) | `independent`, `employee`, `partner` |
| `status` | VARCHAR(20) | `active`, `inactive` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

`UNIQUE (provider_id, organization_id, branch_id)` com `branch_id` opcional tratado por índice funcional.

## 11.3 `providers.provider_locations`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `provider_id` | UUID | FK |
| `location_id` | UUID | FK → `geography.locations(id)` |
| `is_primary` | BOOLEAN | `DEFAULT false` |
| `created_at` | TIMESTAMPTZ | — |

`UNIQUE (provider_id, location_id)`.

## 11.4 `providers.provider_service_areas`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `provider_id` | UUID | FK |
| `locality_id` | UUID | FK → `geography.localities(id)` |
| `radius_km` | NUMERIC(6,2) | `CHECK (radius_km > 0)` |
| `created_at` | TIMESTAMPTZ | — |

`UNIQUE (provider_id, locality_id)`. Base do matching por localização — não depende de IA.

## 11.5 `providers.provider_portfolios`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `provider_id` | UUID | FK |
| `file_id` | UUID | FK → `system.files(id)` |
| `caption` | VARCHAR(200) | Opcional |
| `display_order` | INTEGER | `DEFAULT 0` |
| `created_at` | TIMESTAMPTZ | — |

Necessário para «consulta de portefólio» no perfil público (PRD 3.2).

## 11.6 `providers.provider_verifications`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `provider_id` | UUID | FK |
| `document_type` | VARCHAR(30) | Tipo de documento profissional |
| `document_file_id` | UUID | FK → `system.files(id)` |
| `status` | VARCHAR(20) | `pending`, `approved`, `rejected` |
| `reviewed_by_user_id` | UUID | FK → `users.users(id)`, opcional |
| `reviewed_at` | TIMESTAMPTZ | Opcional |
| `rejection_reason` | TEXT | Obrigatório se `rejected` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

A aprovação actualiza `providers.providers.verification_status` na mesma transacção.

---

# 12. Domínio: Catálogo

## 12.1 `catalog.categories`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `parent_id` | UUID | FK → si própria; nulo para categoria raiz |
| `name` | VARCHAR(120) | — |
| `slug` | VARCHAR(140) | Único |
| `description` | TEXT | Opcional |
| `is_active` | BOOLEAN | `DEFAULT true` |
| `display_order` | INTEGER | `DEFAULT 0` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

## 12.2 `catalog.services`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `category_id` | UUID | FK → `catalog.categories(id)` |
| `name` | VARCHAR(150) | — |
| `slug` | VARCHAR(170) | Único |
| `description` | TEXT | Opcional |
| `default_duration_minutes` | INTEGER | `CHECK (> 0)` |
| `base_price_amount` | NUMERIC(19,4) | `CHECK (>= 0)` |
| `currency` | CHAR(3) | `DEFAULT 'AOA'` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

## 12.3 `catalog.service_variants`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `service_id` | UUID | FK |
| `name` | VARCHAR(100) | — |
| `duration_minutes` | INTEGER | `CHECK (> 0)` |
| `price_amount` | NUMERIC(19,4) | `CHECK (>= 0)` |
| `currency` | CHAR(3) | — |
| `is_active` | BOOLEAN | `DEFAULT true` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

`UNIQUE (service_id, name)`.

## 12.4 `catalog.service_addons`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `service_id` | UUID | FK |
| `name` | VARCHAR(100) | — |
| `description` | TEXT | Opcional |
| `price_amount` | NUMERIC(19,4) | `CHECK (>= 0)` |
| `currency` | CHAR(3) | — |
| `is_active` | BOOLEAN | `DEFAULT true` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

Cobre os «custos adicionais» do PRD 3.3.

## 12.5 `catalog.provider_services`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `provider_id` | UUID | FK |
| `service_id` | UUID | FK |
| `variant_id` | UUID | FK → `catalog.service_variants(id)`, opcional |
| `custom_price_amount` | NUMERIC(19,4) | Opcional; sobrepõe o preço base |
| `custom_duration_minutes` | INTEGER | Opcional |
| `currency` | CHAR(3) | — |
| `service_modes` | VARCHAR(30)[] | `in_establishment`, `at_home`, `agreed_location` |
| `is_active` | BOOLEAN | `DEFAULT true` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

`UNIQUE (provider_id, service_id, variant_id)` — tratar `variant_id` nulo com índice funcional. A activação/desactivação de serviços é feita aqui.

## 12.6 `catalog.organization_services`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `organization_id` | UUID | FK |
| `branch_id` | UUID | FK → `organizations.branches(id)` |
| `service_id` | UUID | FK |
| `is_active` | BOOLEAN | `DEFAULT true` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

`UNIQUE (organization_id, branch_id, service_id)`. Permite ao estabelecimento gerir o seu catálogo (PRD 2.3).

---

# 13. Domínio: Geografia

## 13.1 Hierarquia

| Tabela | Campos principais | Regra |
|---|---|---|
| `geography.countries` | `id`, `name`, `iso_code CHAR(2)`, `currency_code`, `timezone`, `created_at` | `UNIQUE(iso_code)`; registo inicial `AO`, `AOA`, `Africa/Luanda` |
| `geography.regions` | `id`, `country_id`, `name`, `created_at` | `UNIQUE(country_id, name)` — províncias |
| `geography.municipalities` | `id`, `region_id`, `name`, `created_at` | `UNIQUE(region_id, name)` |
| `geography.localities` | `id`, `municipality_id`, `name`, `created_at` | `UNIQUE(municipality_id, name)` |

## 13.2 `geography.locations`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `locality_id` | UUID | FK → `geography.localities(id)` |
| `address_line` | VARCHAR(220) | — |
| `complement` | VARCHAR(220) | Opcional |
| `latitude` | NUMERIC(10,7) | Opcional |
| `longitude` | NUMERIC(10,7) | Opcional |
| `geom` | GEOGRAPHY(Point, 4326) | Obrigatório se houver coordenadas |
| `created_at` | TIMESTAMPTZ | — |

Regras:

- `geom` é gerado a partir de `latitude`/`longitude`.
- Índice GiST em `geom` para `ST_DWithin` (pesquisa por proximidade).
- Coordenadas são opcionais porque o MVP opera apenas em Luanda e nem todas as localizações terão georreferenciação inicial.

---

# 14. Domínio: Disponibilidade

## 14.1 `availability.schedules`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `provider_id` | UUID | FK |
| `branch_id` | UUID | FK → `organizations.branches(id)`, opcional |
| `weekday` | SMALLINT | `CHECK (weekday BETWEEN 0 AND 6)` |
| `starts_at` | TIME | — |
| `ends_at` | TIME | `CHECK (ends_at > starts_at)` |
| `timezone` | VARCHAR(60) | `DEFAULT 'Africa/Luanda'` |
| `is_active` | BOOLEAN | `DEFAULT true` |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

`UNIQUE (provider_id, branch_id, weekday, starts_at)`.

## 14.2 `availability.schedule_exceptions`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `provider_id` | UUID | FK |
| `date` | DATE | — |
| `is_available` | BOOLEAN | — |
| `reason` | VARCHAR(200) | Opcional |
| `created_at` | TIMESTAMPTZ | — |

`UNIQUE (provider_id, date)`.

## 14.3 `availability.time_blocks`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `provider_id` | UUID | FK |
| `starts_at` | TIMESTAMPTZ | — |
| `ends_at` | TIMESTAMPTZ | `CHECK (ends_at > starts_at)` |
| `reason` | VARCHAR(200) | Opcional |
| `created_at` | TIMESTAMPTZ | — |

Bloqueios manuais (folga, indisponibilidade pontual). São considerados pela constraint de sobreposição de reservas.

---

# 15. Domínio: Reservas

## 15.1 `bookings.bookings`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `booking_number` | VARCHAR(30) | Único, legível para o utilizador |
| `client_user_id` | UUID | FK → `users.users(id)` |
| `provider_id` | UUID | FK → `providers.providers(id)` |
| `organization_id` | UUID | FK, opcional |
| `branch_id` | UUID | FK, opcional |
| `provider_service_id` | UUID | FK → `catalog.provider_services(id)` |
| `service_mode` | VARCHAR(30) | Modalidade escolhida |
| `location_id` | UUID | FK → `geography.locations(id)`, opcional |
| `starts_at` | TIMESTAMPTZ | — |
| `ends_at` | TIMESTAMPTZ | `CHECK (ends_at > starts_at)` |
| `status` | VARCHAR(30) | `pending`, `confirmed`, `in_progress`, `completed`, `cancelled` |
| `total_amount` | NUMERIC(19,4) | `CHECK (>= 0)` |
| `currency` | CHAR(3) | `DEFAULT 'AOA'` |
| `price_snapshot` | JSONB | Serviço, variante, complementos, preços e regras no momento da confirmação |
| `cancellation_reason` | TEXT | Obrigatório se `cancelled` |
| `cancelled_at` / `completed_at` | TIMESTAMPTZ | Opcionais |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

Regras:

- `price_snapshot` elimina a necessidade de um schema `pricing` no MVP.
- A constraint de exclusão impede sobreposição de reservas activas do mesmo profissional:

```sql
ALTER TABLE bookings.bookings
ADD CONSTRAINT ex_booking_no_overlap
EXCLUDE USING gist (
  provider_id WITH =,
  tstzrange(starts_at, ends_at, '[)') WITH &&
)
WHERE (status IN ('confirmed', 'in_progress'));
```

- A validação da aplicação (disponibilidade, bloqueios) complementa — nunca substitui — esta constraint.

## 15.2 `bookings.booking_items`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `booking_id` | UUID | FK → `bookings.bookings(id)` |
| `service_id` / `variant_id` / `addon_id` | UUID | FKs; `addon_id` opcional |
| `quantity` | INTEGER | `CHECK (> 0)` |
| `unit_price_amount` | NUMERIC(19,4) | — |
| `currency` | CHAR(3) | — |
| `created_at` | TIMESTAMPTZ | — |

## 15.3 `bookings.booking_status_history`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `booking_id` | UUID | FK |
| `from_status` / `to_status` | VARCHAR(30) | — |
| `changed_by_user_id` | UUID | FK, opcional |
| `reason` | TEXT | Opcional |
| `created_at` | TIMESTAMPTZ | — |

Tabela append-only — nunca actualizar ou apagar linhas.

## 15.4 `bookings.booking_reschedules`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `booking_id` | UUID | FK |
| `previous_starts_at` / `previous_ends_at` | TIMESTAMPTZ | — |
| `new_starts_at` / `new_ends_at` | TIMESTAMPTZ | — |
| `requested_by_user_id` | UUID | FK |
| `reason` | TEXT | Opcional |
| `created_at` | TIMESTAMPTZ | — |

O reagendamento cria um novo intervalo e regista o anterior; a alteração respeita a política definida e a constraint de sobreposição.

---

# 16. Domínio: Pedidos sob demanda

## 16.1 `requests.service_requests`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `client_user_id` | UUID | FK → `users.users(id)` |
| `category_id` | UUID | FK → `catalog.categories(id)` |
| `service_mode` | VARCHAR(30) | Modalidade pretendida |
| `locality_id` | UUID | FK → `geography.localities(id)` |
| `description` | TEXT | Obrigatório |
| `preferred_date` | DATE | Opcional |
| `budget_min` / `budget_max` | NUMERIC(19,4) | Opcionais |
| `currency` | CHAR(3) | `DEFAULT 'AOA'` |
| `status` | VARCHAR(20) | `open`, `matched`, `closed`, `expired` |
| `expires_at` | TIMESTAMPTZ | Obrigatório |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

Regras: `budget_max >= budget_min` quando ambos preenchidos; pedido expirado deixa de receber propostas.

---

# 17. Domínio: Matching e propostas

O matching inicial é baseado em regras explícitas: categoria, localização, disponibilidade e reputação (PRD 4.3).

## 17.1 `matching.matching_runs`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `service_request_id` | UUID | FK → `requests.service_requests(id)` |
| `algorithm_version` | VARCHAR(20) | Versionamento das regras |
| `criteria` | JSONB | Critérios utilizados |
| `created_at` | TIMESTAMPTZ | — |

## 17.2 `matching.match_candidates`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `matching_run_id` | UUID | FK |
| `provider_id` | UUID | FK → `providers.providers(id)` |
| `score` | NUMERIC(6,2) | `CHECK (score >= 0)` |
| `reason` | JSONB | Motivo do candidato |
| `notified_at` | TIMESTAMPTZ | Opcional |
| `created_at` | TIMESTAMPTZ | — |

`UNIQUE (matching_run_id, provider_id)`.

## 17.3 `matching.proposals`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `service_request_id` | UUID | FK |
| `provider_id` | UUID | FK |
| `message` | TEXT | Opcional |
| `price_amount` | NUMERIC(19,4) | `CHECK (>= 0)` |
| `currency` | CHAR(3) | — |
| `estimated_duration_minutes` | INTEGER | Opcional |
| `status` | VARCHAR(20) | `submitted`, `selected`, `rejected`, `expired` |
| `selected_at` | TIMESTAMPTZ | Opcional |
| `expires_at` | TIMESTAMPTZ | Obrigatório |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

Regras:

- `UNIQUE (service_request_id, provider_id)` — um profissional, uma proposta por pedido.
- Ao seleccionar uma proposta, as restantes passam a `rejected` e cria-se a reserva na mesma transacção.
- A conversão em contratação reutiliza `bookings.bookings`, com `price_snapshot` derivado da proposta.

---

# 18. Domínio: Pagamentos

## 18.1 `payments.payment_methods`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → `users.users(id)` |
| `type` | VARCHAR(20) | `cash`, `digital` |
| `provider` | VARCHAR(50) | Opcional; meio digital disponível na operação |
| `label` | VARCHAR(100) | — |
| `is_default` | BOOLEAN | `DEFAULT false` |
| `metadata` | JSONB | Opcional, sem dados sensíveis |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

## 18.2 `payments.transactions`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `booking_id` | UUID | FK → `bookings.bookings(id)` |
| `proposal_id` | UUID | FK → `matching.proposals(id)`, opcional |
| `payer_user_id` | UUID | FK → `users.users(id)` |
| `payee_user_id` | UUID | FK → `users.users(id)` |
| `payment_method_id` | UUID | FK → `payments.payment_methods(id)` |
| `status` | VARCHAR(20) | `pending`, `paid`, `failed`, `cancelled` |
| `amount` | NUMERIC(19,4) | — |
| `currency` | CHAR(3) | — |
| `external_reference` | VARCHAR(150) | Opcional, único |
| `paid_at` | TIMESTAMPTZ | Opcional |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

Regras: valor e moeda preservados; transição para `paid` actualiza o estado da reserva na mesma transacção. Reembolsos e histórico de eventos de pagamento ficam para fase posterior.

---

# 19. Domínio: Comissões

## 19.1 `finance.commission_rules`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `name` | VARCHAR(100) | — |
| `percentage` | NUMERIC(5,2) | `CHECK (percentage BETWEEN 0 AND 100)` |
| `fixed_amount` | NUMERIC(19,4) | `DEFAULT 0` |
| `currency` | CHAR(3) | — |
| `effective_from` | TIMESTAMPTZ | — |
| `effective_to` | TIMESTAMPTZ | Opcional |
| `is_active` | BOOLEAN | `DEFAULT true` |
| `created_at` | TIMESTAMPTZ | — |

Regras versionadas: uma vez usada por um registo de comissão, a regra não é alterada — cria-se uma nova.

## 19.2 `finance.commission_records`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `booking_id` | UUID | FK → `bookings.bookings(id)` |
| `transaction_id` | UUID | FK → `payments.transactions(id)` |
| `provider_id` | UUID | FK → `providers.providers(id)` |
| `commission_rule_id` | UUID | FK → `finance.commission_rules(id)` |
| `base_amount` | NUMERIC(19,4) | — |
| `commission_amount` | NUMERIC(19,4) | — |
| `currency` | CHAR(3) | — |
| `created_at` | TIMESTAMPTZ | — |

`UNIQUE (booking_id, commission_rule_id)`. O histórico financeiro do profissional é consultado por aqui — não é necessário um ledger completo no MVP.

---

# 20. Domínio: Avaliações

## 20.1 `reviews.reviews`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `booking_id` | UUID | FK → `bookings.bookings(id)`, `UNIQUE` |
| `client_user_id` | UUID | FK → `users.users(id)` |
| `provider_id` | UUID | FK → `providers.providers(id)` |
| `rating` | SMALLINT | `CHECK (rating BETWEEN 1 AND 5)` |
| `comment` | TEXT | Opcional |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

Regras:

- Uma avaliação por reserva (`UNIQUE(booking_id)`).
- Só é permitida se a reserva estiver `completed` e o cliente for o mesmo da reserva — validado na aplicação e protegido por trigger ou constraint de domínio.
- As avaliações são apresentadas no perfil público do profissional.

---

# 21. Domínio: Notificações

> Substitui a antiga área de «comunicação». **Não há chat no MVP.**

## 21.1 `notifications.notifications`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → `users.users(id)` |
| `type` | VARCHAR(50) | `booking_created`, `booking_status_changed`, `proposal_received`, `proposal_selected`, `review_received` |
| `title` / `body` | VARCHAR | Conteúdo |
| `data` | JSONB | Referência ao recurso relacionado |
| `related_entity_type` / `related_entity_id` | VARCHAR / UUID | Opcional |
| `read_at` | TIMESTAMPTZ | Opcional |
| `created_at` | TIMESTAMPTZ | — |

## 21.2 `notifications.notification_deliveries`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `notification_id` | UUID | FK |
| `channel` | VARCHAR(20) | `push`, `email` |
| `destination` | VARCHAR(255) | Token Expo ou e-mail |
| `provider_message_id` | VARCHAR(150) | Opcional |
| `status` | VARCHAR(20) | `pending`, `sent`, `failed` |
| `attempts` | INTEGER | `DEFAULT 0` |
| `sent_at` | TIMESTAMPTZ | Opcional |
| `created_at` | TIMESTAMPTZ | — |

`UNIQUE (notification_id, channel)`. O envio de e-mail usa Nodemailer (Ethereal Email em desenvolvimento/teste); o push usa Expo Notifications.

---

# 22. Domínio: Suporte

## 22.1 `support.tickets`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `reporter_user_id` | UUID | FK → `users.users(id)` |
| `entity_type` / `entity_id` | VARCHAR / UUID | Reserva, profissional, avaliação, etc. |
| `reason` | VARCHAR(50) | — |
| `description` | TEXT | — |
| `status` | VARCHAR(20) | `open`, `in_review`, `resolved`, `rejected` |
| `assigned_to_user_id` | UUID | FK, opcional |
| `resolved_at` | TIMESTAMPTZ | Opcional |
| `created_at` / `updated_at` | TIMESTAMPTZ | — |

Cobre a «gestão de denúncias» da administração (PRD 3.9). Sem conversas ou mensagens — apenas o registo da ocorrência.

---

# 23. Domínio: Auditoria

## 23.1 `audit.audit_logs`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `actor_user_id` | UUID | FK, opcional |
| `action` | VARCHAR(80) | — |
| `entity_type` / `entity_id` | VARCHAR / UUID | — |
| `before_data` / `after_data` | JSONB | Opcionais; sem segredos |
| `ip_address` | INET | Opcional |
| `created_at` | TIMESTAMPTZ | — |

Append-only. Regista aprovação de documentação, alterações de estado de reserva, transições de pagamento e decisões administrativas.

---

# 24. Domínio: Sistema

## 24.1 `system.outbox_events`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `aggregate_type` / `aggregate_id` | VARCHAR / UUID | — |
| `event_type` | VARCHAR(80) | — |
| `payload` | JSONB | — |
| `status` | VARCHAR(20) | `pending`, `processed`, `failed` |
| `attempts` | INTEGER | `DEFAULT 0` |
| `available_at` | TIMESTAMPTZ | — |
| `processed_at` | TIMESTAMPTZ | Opcional |
| `created_at` | TIMESTAMPTZ | — |

Escrito na mesma transacção da mudança de estado; publicado para BullMQ por um worker.

## 24.2 `system.processed_events`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `event_id` | UUID | — |
| `consumer_name` | VARCHAR(80) | — |
| `processed_at` | TIMESTAMPTZ | — |

`UNIQUE (event_id, consumer_name)` — garante idempotência dos consumidores.

## 24.3 `system.files`

| Campo | Tipo | Regra |
|---|---|---|
| `id` | UUID | PK |
| `owner_user_id` | UUID | FK, opcional |
| `storage_key` | VARCHAR(255) | Único; chave no S3-compatible |
| `file_name` | VARCHAR(255) | — |
| `mime_type` | VARCHAR(100) | — |
| `size_bytes` | BIGINT | `CHECK (> 0)` |
| `visibility` | VARCHAR(20) | `public`, `private` |
| `created_at` | TIMESTAMPTZ | — |

Ficheiros privados (documentação profissional) exigem autorização; o storage guarda os bytes, a base de dados guarda apenas metadados.

---

# 25. Relacionamentos principais

```mermaid
erDiagram
    USERS ||--o| USER_PROFILES : has
    USERS ||--o| PROVIDERS : may_have
    USERS ||--o{ ORGANIZATIONS : owns
    USERS ||--o{ BOOKINGS : creates
    USERS ||--o{ NOTIFICATIONS : receives

    ORGANIZATIONS ||--o{ BRANCHES : has
    ORGANIZATIONS ||--o{ MEMBERS : has
    PROVIDERS ||--o{ PROVIDER_ORGANIZATIONS : belongs
    PROVIDERS ||--o{ PROVIDER_LOCATIONS : works_at
    PROVIDERS ||--o{ PROVIDER_SERVICE_AREAS : covers

    CATEGORIES ||--o{ SERVICES : contains
    SERVICES ||--o{ SERVICE_VARIANTS : has
    PROVIDERS ||--o{ PROVIDER_SERVICES : offers

    PROVIDERS ||--o{ SCHEDULES : has
    PROVIDERS ||--o{ BOOKINGS : receives
    BOOKINGS ||--o{ BOOKING_ITEMS : contains
    BOOKINGS ||--o{ BOOKING_STATUS_HISTORY : tracks
    BOOKINGS ||--o{ BOOKING_RESCHEDULES : records

    USERS ||--o{ SERVICE_REQUESTS : publishes
    SERVICE_REQUESTS ||--o{ MATCHING_RUNS : triggers
    MATCHING_RUNS ||--o{ MATCH_CANDIDATES : ranks
    SERVICE_REQUESTS ||--o{ PROPOSALS : receives
    PROVIDERS ||--o{ PROPOSALS : submits

    BOOKINGS ||--o{ TRANSACTIONS : has
    TRANSACTIONS ||--o{ COMMISSION_RECORDS : generates
    BOOKINGS ||--o| REVIEWS : receives
```

---

# 26. Constraints e integridade

## 26.1 Unique

```sql
UNIQUE (email)                              -- users.users, activos
UNIQUE (slug)                               -- categorias, serviços, perfis
UNIQUE (organization_id, user_id)           -- organizations.members
UNIQUE (provider_id, locality_id)           -- providers.provider_service_areas
UNIQUE (service_request_id, provider_id)    -- matching.proposals
UNIQUE (booking_number)                     -- bookings.bookings
UNIQUE (booking_id)                         -- reviews.reviews
UNIQUE (event_id, consumer_name)            -- system.processed_events
```

Campos opcionais usam índices únicos parciais (`WHERE ... IS NOT NULL`).

## 26.2 Check

```sql
CHECK (ends_at > starts_at)
CHECK (duration_minutes > 0)
CHECK (price_amount >= 0)
CHECK (rating BETWEEN 1 AND 5)
CHECK (percentage BETWEEN 0 AND 100)
CHECK (budget_max IS NULL OR budget_min IS NULL OR budget_max >= budget_min)
```

## 26.3 Sobreposição de reservas

A constraint de exclusão da secção 15.1 é a protecção central contra reservas duplicadas. A aplicação complementa com validação de horários, excepções e bloqueios antes de inserir.

## 26.4 Histórico

`booking_status_history`, `audit_logs`, `outbox_events` e `processed_events` são append-only. Nenhuma migration deve actualizar ou apagar linhas destas tabelas.

---

# 27. Índices principais

| Finalidade | Índice |
|---|---|
| Pesquisa de utilizadores | `users.users(status)`, `users.users(email)` |
| Descoberta de profissionais | `providers.providers(status, verification_status)` |
| Proximidade | `USING gist (geom)` em `geography.locations` |
| Pesquisa textual | `USING gin (name gin_trgm_ops)` em `catalog.services(name)`, `providers.providers(display_name)` |
| Reservas por profissional | `bookings.bookings(provider_id, starts_at DESC)` |
| Reservas por cliente | `bookings.bookings(client_user_id, created_at DESC)` |
| Propostas por pedido | `matching.proposals(service_request_id, status)` |
| Transacções | `payments.transactions(booking_id)`, `payments.transactions(status, created_at DESC)` |
| Comissões | `finance.commission_records(provider_id, created_at DESC)` |
| Notificações | `notifications.notifications(user_id, read_at, created_at DESC)` |
| Outbox | `system.outbox_events(status, available_at)` |
| Auditoria | `audit.audit_logs(entity_type, entity_id, created_at DESC)` |

---

# 28. Segurança

## 28.1 Permissões PostgreSQL

- Utilizadores de base de dados distintos para API, workers e migrations.
- A API não tem permissão para `TRUNCATE` nem para apagar tabelas de histórico.
- Migrations executadas apenas em CI/CD.

## 28.2 Row Level Security

RLS é aplicado onde o isolamento entre organizações é obrigatório:

- `organizations.members`
- `organizations.branches`
- `catalog.organization_services`
- `bookings.bookings` quando a reserva pertence a um estabelecimento

A aplicação define o contexto da organização na sessão; a ausência de contexto não deve expor dados.

## 28.3 Dados sensíveis

- Códigos OTP e tokens guardados apenas com hash.
- Documentos profissionais em `system.files` com `visibility = 'private'`.
- Nenhum dado de pagamento sensível (ex.: número de cartão) é guardado — apenas referência ao meio e ao fornecedor.

## 28.4 Backups

- Backup diário completo e point-in-time recovery.
- Restauro testado antes do lançamento.

---

# 29. Migrations e seeders (Prisma 7)

- O `apps/api/prisma/schema.prisma` é a fonte de verdade.
- Migrations versionadas em `apps/api/prisma/migrations/`.
- Extensões e índices GiST/ trigram que o Prisma não expressa são criados em migrations SQL adicionais.
- Nenhuma migration destrutiva em produção sem plano de recuperação.

Seeders iniciais:

| Conjunto | Dados |
|---|---|
| Geografia | Angola, províncias e municípios de Luanda |
| Categorias | Beleza, cuidados pessoais e bem-estar, com subcategorias |
| Papéis | `client`, `provider`, `organization_admin`, `platform_admin` |
| Permissões | Permissões básicas por papel |
| Métodos de pagamento | `cash` e os meios digitais acordados para a operação |

---

# 30. Regras críticas de integridade

1. Não existem códigos OTP válidos duplicados para o mesmo utilizador e finalidade.
2. Um estabelecimento não tem membros duplicados.
3. Toda reserva tem cliente, profissional e serviço válidos.
4. O horário final é sempre posterior ao inicial.
5. Reservas activas do mesmo profissional não se sobrepõem.
6. Uma proposta aceite gera uma única reserva.
7. O histórico de estados da reserva é preservado.
8. Só uma avaliação por reserva, e apenas para reservas concluídas.
9. Pagamentos preservam valor e moeda originais.
10. Comissões preservam a regra aplicada no momento do cálculo.
11. Eventos processados são idempotentes por consumidor.
12. Registos de auditoria e histórico nunca são apagados.
13. Ficheiros privados exigem autorização.
14. Nenhuma tabela de chat é criada no MVP.

---

# 31. Ordem de implementação das tabelas

Alinhada com `TASK.md`:

| Fase | Tabelas |
|---|---|
| 0 — Fundação | Extensões, `system.outbox_events`, `system.processed_events`, `system.files` |
| 1 — Identidade e perfis | `identity.*`, `users.*`, `organizations.*`, `providers.*` |
| 2 — Geografia e catálogo | `geography.*`, `catalog.*` |
| 3 — Disponibilidade e reservas | `availability.*`, `bookings.*` |
| 4 — Pedidos e propostas | `requests.*`, `matching.*` |
| 5 — Pagamentos e comissões | `payments.*`, `finance.*` |
| 6 — Avaliações | `reviews.reviews` |
| 7 — Notificações | `notifications.*` |
| 8 — Administração | `support.tickets`, `audit.audit_logs` |

---

# 32. Critérios de aceitação

## Estrutura

- [ ] Schemas por domínio, sem schema `messaging`.
- [ ] Chaves primárias UUID e foreign keys implementadas.
- [ ] Nenhuma tabela de funcionalidades fora do MVP.
- [ ] Migrations versionadas e executáveis do zero.

## Reservas

- [ ] Constraint de exclusão activa.
- [ ] Histórico de estados e reagendamentos.
- [ ] `price_snapshot` gravado na confirmação.

## Pedidos e propostas

- [ ] Matching por critérios explícitos.
- [ ] Uma proposta por profissional e pedido.
- [ ] Conversão da proposta em reserva na mesma transacção.

## Financeiro

- [ ] Método e estado do pagamento registados.
- [ ] Comissão calculada e versionada.
- [ ] Histórico financeiro do profissional disponível.

## Segurança

- [ ] OTP e tokens com hash.
- [ ] RLS nas tabelas multi-organização.
- [ ] Auditoria e backups testados.

---

# 33. Decisões da base de dados

| ID | Decisão | Justificação |
|---|---|---|
| DB-001 | PostgreSQL 19 | Integridade relacional e transaccional |
| DB-002 | PostGIS 3.7 | Pesquisa por proximidade |
| DB-003 | UUID | Identificadores não previsíveis |
| DB-004 | Schemas por domínio | Separação lógica sem múltiplas bases |
| DB-005 | NUMERIC(19,4) + moeda | Precisão financeira |
| DB-006 | TIMESTAMPTZ | Consistência temporal |
| DB-007 | Histórico append-only | Rastreabilidade |
| DB-008 | Outbox transaccional | Consistência entre dados e eventos |
| DB-009 | Constraint de exclusão | Prevenção de reservas duplicadas no banco |
| DB-010 | `price_snapshot` em JSONB | Evita schema de preços no MVP |
| DB-011 | Object Storage para ficheiros | Separa bytes de metadados |
| DB-012 | Sem schema `messaging` | Chat fora do MVP |

---

# 34. Conclusão

O modelo cobre exactamente o escopo do MVP descrito no `prd.md`: autenticação por OTP, perfis, catálogo, descoberta geográfica, disponibilidade, reservas, pedidos com propostas, pagamentos, comissões, avaliações, notificações e administração.

O chat, as promoções, o ledger completo, as estatísticas agregadas e a expansão multi-mercado ficam deliberadamente de fora e poderão ser acrescentados em versões futuras sem alterar estes princípios.

O ficheiro `apps/api/prisma/schema.prisma` deverá materializar este modelo, com migrations SQL complementares para as extensões e índices que o Prisma não suporta directamente.
