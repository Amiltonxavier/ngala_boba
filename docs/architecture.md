
# Ngala boba — Arquitectura Técnica

> **Documento:** `architecture.md`  
> **Produto:** Ngala boba  
> **Tipo:** Arquitectura de Software e Backend  
> **Estado:** Proposta técnica  
> **Versão:** 1.0  
> **Base de dados:** PostgreSQL + PostGIS  
> **Mercado inicial:** Luanda, Angola

---

## 1. Visão geral

A Ngala boba é uma plataforma marketplace que liga clientes a profissionais independentes e estabelecimentos de serviços pessoais, beleza e bem-estar.

A plataforma deve permitir:

- Descoberta de profissionais e estabelecimentos.
- Pesquisa por categoria, serviço, localização e disponibilidade.
- Reserva directa de serviços.
- Publicação de pedidos sob demanda.
- Recepção e comparação de propostas.
- Gestão de agendas e disponibilidade.
- Comunicação entre clientes e profissionais.
- Gestão de pagamentos e comissões.
- Avaliações baseadas em serviços efectivamente concluídos.
- Gestão de estabelecimentos e respectivas equipas.
- Notificações em tempo real.
- Gestão administrativa e operacional.

A arquitectura deve suportar um crescimento gradual, começando em Luanda, sem comprometer a capacidade de expansão geográfica e operacional.

### 1.1 Objectivos arquitecturais

A arquitectura deverá garantir:

1. **Escalabilidade:** permitir aumentar a capacidade sem reestruturar toda a aplicação.
2. **Desempenho:** manter tempos de resposta reduzidos mesmo com o crescimento dos dados e utilizadores.
3. **Disponibilidade:** minimizar interrupções e garantir recuperação de falhas.
4. **Segurança:** proteger informações pessoais, dados de localização e transacções.
5. **Manutenibilidade:** separar responsabilidades e manter o código organizado por domínio.
6. **Consistência:** proteger operações críticas, especialmente reservas, disponibilidade e pagamentos.
7. **Observabilidade:** permitir identificar problemas de desempenho e falhas operacionais.
8. **Extensibilidade:** permitir adicionar novos serviços, categorias, meios de pagamento e mercados.

---

## 2. Princípios arquitecturais

A implementação deverá respeitar os seguintes princípios:

| Princípio | Aplicação |
|---|---|
| Separation of Concerns | Cada módulo possui responsabilidades bem definidas. |
| Domain-Driven Design | Organização orientada aos domínios do negócio. |
| SOLID | Separação de responsabilidades e baixo acoplamento. |
| Stateless API | A API não depende de estado local para funcionar. |
| Database as Source of Truth | PostgreSQL mantém a informação transaccional oficial. |
| Async Processing | Operações não críticas são processadas em background. |
| Idempotency | Operações críticas podem ser repetidas sem duplicar efeitos. |
| Observability | Logs, métricas e tracing desde as primeiras versões. |
| Security by Design | Segurança integrada desde a concepção. |
| Evolutionary Architecture | Evolução gradual, baseada em necessidades reais. |

### 2.1 Estratégia arquitectural

A recomendação é adoptar um **Monólito Modular (Modular Monolith)**.

Não se recomenda começar com microserviços.

Um monólito modular permite:

- Desenvolver e publicar a aplicação de forma centralizada.
- Manter separação lógica entre domínios.
- Executar operações transaccionais com menor complexidade.
- Reduzir custos de infraestrutura.
- Facilitar testes e manutenção.
- Extrair módulos para serviços independentes no futuro, quando necessário.

A separação modular deverá existir no código e na estrutura da base de dados, evitando dependências indevidas entre domínios.

---

## 3. Arquitectura de alto nível

### 3.1 Diagrama lógico

```mermaid
flowchart TB
    CLIENT[Aplicação Mobile]
    WEB[Aplicação Web]
    ADMIN[Backoffice Administrativo]

    EDGE[CDN / WAF / Reverse Proxy]
    API[Backend API - Modular Monolith]

    AUTH[Identity & Access]
    USERS[Users & Profiles]
    PROVIDERS[Providers & Organizations]
    CATALOG[Service Catalog]
    GEO[Geography & Search]
    BOOKING[Booking & Availability]
    REQUEST[On-demand Requests]
    MATCH[Matching & Proposals]
    PAYMENT[Payments & Commissions]
    CHAT[Messaging]
    REVIEW[Reviews & Trust]
    NOTIFY[Notifications]
    STATS[Statistics & Reporting]
    AUDIT[Audit & History]

    DB[(PostgreSQL + PostGIS)]
    REDIS[(Redis)]
    QUEUE[Queue / Workers]
    STORAGE[(Object Storage)]
    EXT[External Providers]

    CLIENT --> EDGE
    WEB --> EDGE
    ADMIN --> EDGE

    EDGE --> API

    API --> AUTH
    API --> USERS
    API --> PROVIDERS
    API --> CATALOG
    API --> GEO
    API --> BOOKING
    API --> REQUEST
    API --> MATCH
    API --> PAYMENT
    API --> CHAT
    API --> REVIEW
    API --> NOTIFY
    API --> STATS
    API --> AUDIT

    AUTH --> DB
    USERS --> DB
    PROVIDERS --> DB
    CATALOG --> DB
    GEO --> DB
    BOOKING --> DB
    REQUEST --> DB
    MATCH --> DB
    PAYMENT --> DB
    CHAT --> DB
    REVIEW --> DB
    STATS --> DB
    AUDIT --> DB

    API --> REDIS
    API --> STORAGE
    API --> QUEUE

    QUEUE --> DB
    QUEUE --> REDIS
    QUEUE --> EXT
    EXT --> API
```

### 3.2 Componentes principais

| Componente | Responsabilidade |
|---|---|
| Mobile Application | Experiência dos clientes e profissionais. |
| Web Application | Experiência web e gestão de estabelecimentos. |
| Admin Panel | Operações, suporte, moderação e configuração. |
| CDN | Distribuição de conteúdos estáticos. |
| WAF | Protecção contra tráfego malicioso. |
| Backend API | Regras de negócio e exposição dos endpoints. |
| PostgreSQL | Persistência transaccional. |
| PostGIS | Pesquisa e operações geográficas. |
| Redis | Cache, rate limiting e coordenação efémera. |
| Queue | Processamento assíncrono. |
| Workers | Execução de tarefas em background. |
| Object Storage | Fotografias, documentos e anexos. |

---

## 4. Organização dos módulos backend

Os módulos deverão ser independentes do ponto de vista de responsabilidade, mas poderão comunicar através de interfaces internas bem definidas.

### 4.1 Módulos principais

#### 4.1.1 Identity & Access

Responsável pela autenticação e autorização.

Funcionalidades:

- Registo de utilizadores com e-mail e código OTP.
- Início de sessão e logout com e-mail e código OTP.
- Verificação de email por código OTP.
- Gestão de sessões.
- Reenvio e validação de códigos OTP.
- Refresh tokens.
- Gestão de permissões.
- Controlo de acesso administrativo.
- Gestão de dispositivos e sessões activas.

#### 4.1.2 Users & Profiles

Responsável pelos perfis dos utilizadores.

Tipos de utilizador:

- Cliente.
- Profissional.
- Proprietário de estabelecimento.
- Colaborador de estabelecimento.
- Administrador.
- Operador de suporte.

Um utilizador poderá possuir mais de um contexto de utilização, desde que as permissões e responsabilidades sejam devidamente controladas.

#### 4.1.3 Organizations

Responsável pelos estabelecimentos e organizações.

Funcionalidades:

- Criação de estabelecimentos.
- Gestão de filiais.
- Gestão de colaboradores.
- Associação de profissionais.
- Gestão de horários.
- Gestão de serviços.
- Configuração de políticas comerciais.

A organização deverá ter uma identidade independente do utilizador que a administra.

#### 4.1.4 Providers

Responsável pela gestão dos profissionais.

Funcionalidades:

- Perfil profissional.
- Especialidades.
- Serviços prestados.
- Experiência.
- Fotografias do portefólio.
- Localização.
- Área de atendimento.
- Verificação profissional.
- Estado operacional.
- Configuração de deslocações.

#### 4.1.5 Catalog

Responsável pelo catálogo de serviços.

Hierarquia:

```text
Categoria
  └── Subcategoria
        └── Serviço
              └── Variante
                    └── Preço e duração
```

Exemplos de categorias:

- Barbearia.
- Cabeleireiro.
- Tranças e penteados africanos.
- Perucas e extensões.
- Manicure.
- Pedicure.
- Maquilhagem.
- Estética.
- Massagem e bem-estar.
- Serviços para eventos.

As categorias e os serviços devem ser configuráveis através do backoffice.

Não devem ser codificados directamente como enumerações rígidas no backend.

#### 4.1.6 Geography & Search

Responsável por:

- Províncias.
- Municípios.
- Distritos e bairros.
- Localizações dos profissionais.
- Áreas de atendimento.
- Distâncias.
- Pesquisa por proximidade.
- Filtros geográficos.

Deverá utilizar PostgreSQL com PostGIS.

#### 4.1.7 Availability

Responsável pela disponibilidade dos profissionais e estabelecimentos.

Funcionalidades:

- Horários de funcionamento.
- Horários individuais.
- Excepções de calendário.
- Bloqueios temporários.
- Férias.
- Reservas existentes.
- Duração dos serviços.
- Tempo de deslocação.
- Intervalos entre atendimentos.

#### 4.1.8 Booking

Responsável pelas reservas.

Funcionalidades:

- Criação de reservas.
- Confirmação.
- Reagendamento.
- Cancelamento.
- Conclusão.
- Histórico de estados.
- Gestão de conflitos de agenda.
- Política de cancelamento.

#### 4.1.9 Service Requests

Responsável pelos pedidos sob demanda.

O cliente poderá publicar um pedido quando não pretende seleccionar directamente um profissional.

O pedido deverá conter:

- Serviço pretendido.
- Descrição.
- Localização aproximada.
- Modalidade de atendimento.
- Data pretendida.
- Intervalo horário.
- Orçamento indicativo, quando aplicável.
- Fotografias de referência, quando aplicável.

#### 4.1.10 Matching & Proposals

Responsável pela selecção dos profissionais elegíveis e distribuição dos pedidos.

Critérios:

- Serviço compatível.
- Categoria compatível.
- Área de atendimento.
- Distância.
- Disponibilidade.
- Estado de verificação.
- Reputação.
- Taxa de conclusão.
- Preferências do cliente.

O matching deverá ser configurável e evoluir de acordo com os dados reais da plataforma.

#### 4.1.11 Pricing

Responsável pela composição dos preços.

Deverá considerar:

- Preço base.
- Variantes.
- Extras.
- Deslocação.
- Taxas adicionais.
- Descontos.
- Comissão da plataforma.
- Total apresentado ao cliente.

O preço final deverá ser calculado no backend.

O frontend nunca deverá ser considerado fonte de verdade para valores financeiros.

#### 4.1.12 Payments & Commissions

Responsável por:

- Registo de pagamentos.
- Métodos de pagamento.
- Estado das transacções.
- Comissões.
- Reembolsos.
- Ajustes financeiros.
- Reconciliação.
- Histórico financeiro.

A arquitectura deverá permitir começar com pagamentos em dinheiro e evoluir para integrações digitais.

#### 4.1.13 Messaging

Responsável pela comunicação entre cliente e profissional.

Funcionalidades:

- Conversas.
- Mensagens.
- Anexos.
- Estado de leitura.
- Notificações.
- Histórico.

A comunicação deverá estar associada ao contexto de uma reserva ou pedido.

#### 4.1.14 Notifications

Responsável por notificações:

- Push notifications.
- Email.
- SMS.
- Notificações internas.

O módulo deverá suportar diferentes fornecedores de comunicação sem depender directamente de um fornecedor específico.

#### 4.1.15 Reviews & Trust

Responsável pela reputação e confiança.

Funcionalidades:

- Avaliações.
- Comentários.
- Denúncias.
- Moderação.
- Verificação de profissionais.
- Histórico de reclamações.

Apenas reservas efectivamente concluídas deverão permitir avaliações.

#### 4.1.16 Statistics & Reporting

Responsável pelas estatísticas operacionais e comerciais.

Exemplos:

- Total de utilizadores.
- Total de profissionais.
- Reservas por período.
- Serviços mais procurados.
- Receita.
- Comissões.
- Taxa de conclusão.
- Cancelamentos.
- Distribuição geográfica.
- Conversão de pedidos em reservas.

#### 4.1.17 Audit & History

Responsável pelo registo de operações relevantes.

Deverá manter:

- Quem executou a operação.
- Qual operação foi realizada.
- Quando aconteceu.
- Qual entidade foi afectada.
- Estado anterior e posterior, quando aplicável.
- Origem da operação.
- Identificador de correlação.

Os registos de auditoria não deverão ser editáveis por utilizadores comuns.

---

## 5. Estrutura recomendada do backend

A organização deverá separar domínio, aplicação, infraestrutura e exposição HTTP.

Exemplo de estrutura independente da linguagem ou framework:

```text
backend/
├── src/
│   ├── modules/
│   │   ├── identity/
│   │   │   ├── domain/
│   │   │   ├── application/
│   │   │   ├── infrastructure/
│   │   │   └── presentation/
│   │   │
│   │   ├── users/
│   │   ├── organizations/
│   │   ├── providers/
│   │   ├── catalog/
│   │   ├── geography/
│   │   ├── availability/
│   │   ├── bookings/
│   │   ├── service-requests/
│   │   ├── matching/
│   │   ├── pricing/
│   │   ├── payments/
│   │   ├── commissions/
│   │   ├── messaging/
│   │   ├── notifications/
│   │   ├── reviews/
│   │   ├── statistics/
│   │   ├── support/
│   │   └── audit/
│   │
│   ├── shared/
│   │   ├── database/
│   │   ├── cache/
│   │   ├── queue/
│   │   ├── storage/
│   │   ├── events/
│   │   ├── exceptions/
│   │   ├── pagination/
│   │   ├── security/
│   │   └── observability/
│   │
│   ├── config/
│   ├── bootstrap/
│   └── main
│
├── database/
│   ├── migrations/
│   ├── seeders/
│   └── factories/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   ├── feature/
│   ├── architecture/
│   └── load/
│
├── docs/
│
├── Dockerfile
└── README.md
```

### 5.1 Responsabilidades das camadas

**Domain**

Contém:

- Entidades.
- Value Objects.
- Regras de negócio.
- Contratos.
- Eventos de domínio.

Não deve depender de HTTP, Redis, PostgreSQL ou fornecedores externos.

**Application**

Contém:

- Use cases.
- Serviços de aplicação.
- Orquestração de operações.
- DTOs.
- Portas e interfaces.

**Infrastructure**

Contém:

- Repositórios concretos.
- Persistência.
- Cache.
- Filas.
- Integrações externas.
- Object storage.

**Presentation**

Contém:

- Controllers.
- Routes.
- Middlewares.
- Validators.
- Serializers.
- API Resources.

### 5.2 Estrutura sugerida do projecto

Estrutura concreta do monorepo, alinhada com o stack definido na secção 25.1:

```text
package.json
pnpm-workspace.yaml
turbo.json

apps/
  api/
    src/
      modules/
        identity/
        users/
        providers/
        organizations/
        catalog/
        geography/
        availability/
        bookings/
        requests/
        matching/
        proposals/
        payments/
        commissions/
        messaging/
        notifications/
        reviews/
        administration/
      common/
      config/
      database/
      infrastructure/
      main.ts

    prisma/
      schema.prisma
      migrations/

    test/

packages/
  contracts/
  shared/
  config/

infra/
  docker/
  nginx/
  scripts/

  docs/
    prd.md
    architecture.md
    database.md
    regras.md
    task.md
```

O monorepo é orquestrado com **Turborepo** (instalação: https://turborepo.dev/docs/getting-started/installation). O `turbo` fica como `devDependency` na raiz (`pnpm add turbo --save-dev --ignore-workspace-root-check`) e os scripts da raiz delegam em `turbo run` (`dev`, `build`, `lint`, `typecheck`, `test`). O `turbo.json` define `dependsOn: ["^build"]` para `build`, `outputs` para `dist/**` e `coverage/**`, e `dev` com `cache: false` e `persistent: true`. O executor global usa sempre a versão fixada no repositório.

---

## 6. Estratégia de base de dados

### 6.1 PostgreSQL

O PostgreSQL será a fonte de verdade dos dados da plataforma.

Razões:

- Transacções ACID.
- Integridade referencial.
- Índices avançados.
- JSONB.
- Suporte a concorrência.
- Extensibilidade.
- Particionamento.
- Replicação.
- PostGIS.

### 6.2 PostGIS

A extensão PostGIS deverá ser utilizada para pesquisas geográficas.

Exemplos:

- Profissionais próximos do cliente.
- Estabelecimentos dentro de determinada distância.
- Profissionais que atendem numa determinada zona.
- Cálculo de proximidade.
- Filtros por área de atendimento.

As coordenadas deverão ser armazenadas com SRID 4326.

A pesquisa por proximidade deverá utilizar índices GiST.

### 6.3 Organização lógica dos dados

Recomenda-se organizar as tabelas por schemas PostgreSQL, de acordo com os domínios.

```text
identity
users
organizations
providers
catalog
geography
availability
bookings
requests
matching
payments
messaging
reviews
notifications
statistics
audit
```

A divisão em schemas permite organizar responsabilidades sem obrigar a distribuir a base de dados por vários servidores.

### 6.4 Regras de persistência

1. Utilizar UUID como identificador público das entidades.
2. Utilizar `timestamptz` para datas e horas.
3. Guardar instantes em UTC.
4. Manter timezone de apresentação configurável.
5. Utilizar `numeric` para valores monetários.
6. Definir moeda explicitamente.
7. Utilizar `NOT NULL` sempre que o domínio exigir.
8. Aplicar foreign keys.
9. Criar índices de acordo com os padrões reais de consulta.
10. Evitar exclusões físicas de dados financeiros e de auditoria.
11. Utilizar migrations versionadas.
12. Evitar guardar dados derivados que possam ser calculados facilmente.
13. Manter snapshots dos valores comerciais aplicados a reservas e transacções.

O modelo detalhado das tabelas e respectivos relacionamentos será especificado em `database.md`.

---

## 7. API e comunicação

### 7.1 Estilo de API

Recomenda-se uma API REST versionada.

Prefixo:

```text
/api/v1
```

Exemplos:

```text
POST   /api/v1/auth/register
POST   /api/v1/auth/otp/request
POST   /api/v1/auth/otp/verify
POST   /api/v1/auth/refresh

GET    /api/v1/categories
GET    /api/v1/services

GET    /api/v1/providers
GET    /api/v1/providers/{providerId}
GET    /api/v1/providers/{providerId}/availability

POST   /api/v1/bookings
GET    /api/v1/bookings
GET    /api/v1/bookings/{bookingId}
PATCH  /api/v1/bookings/{bookingId}/cancel

POST   /api/v1/service-requests
GET    /api/v1/service-requests
POST   /api/v1/service-requests/{requestId}/proposals

POST   /api/v1/proposals/{proposalId}/accept

GET    /api/v1/conversations
POST   /api/v1/conversations/{conversationId}/messages

POST   /api/v1/reviews
```

### 7.2 Contrato de resposta

As respostas deverão manter uma estrutura consistente.

Exemplo de sucesso:

```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "status": "confirmed"
  },
  "meta": null
}
```

Exemplo de erro:

```json
{
  "success": false,
  "error": {
    "code": "BOOKING_SLOT_UNAVAILABLE",
    "message": "O horário seleccionado já não está disponível.",
    "details": null
  }
}
```

### 7.3 Paginação

Para listagens normais, poderá ser utilizada paginação por cursor.

Exemplo:

```text
GET /api/v1/providers?limit=20&cursor=...
```

A paginação por cursor é preferível em conjuntos de dados grandes ou com inserções frequentes.

A paginação por número de página poderá ser usada em listagens administrativas pequenas, quando fizer sentido.

### 7.4 Versionamento

As alterações incompatíveis deverão originar uma nova versão da API.

A versão actual deverá manter compatibilidade durante um período de migração definido.

---

## 8. Fluxos críticos do negócio

### 8.1 Reserva directa

A reserva directa é uma das operações mais importantes da plataforma.

Fluxo:

```mermaid
sequenceDiagram
    participant C as Cliente
    participant API as Backend
    participant A as Availability
    participant DB as PostgreSQL
    participant Q as Queue
    participant P as Profissional

    C->>API: Solicitar reserva
    API->>A: Validar disponibilidade
    A->>DB: Consultar agenda
    DB-->>A: Disponibilidade
    A-->>API: Horário válido
    API->>DB: Iniciar transacção
    API->>DB: Bloquear e validar horário
    API->>DB: Criar reserva
    API->>DB: Criar histórico
    API->>DB: Criar evento Outbox
    API->>DB: Commit
    API-->>C: Reserva criada
    Q->>DB: Processar evento Outbox
    Q->>P: Notificar profissional
```

Regras:

1. A disponibilidade apresentada no frontend é apenas indicativa.
2. O backend deverá revalidar o horário no momento da reserva.
3. A reserva e o bloqueio da agenda devem ser protegidos por transacção.
4. A reserva não pode ser duplicada por pedidos concorrentes.
5. A notificação deverá ocorrer depois do commit.
6. O preço aplicado deverá ser guardado como snapshot.
7. A operação deverá aceitar uma chave de idempotência.

### 8.2 Pedidos sob demanda

Fluxo:

```mermaid
flowchart TD
    A[Cliente publica pedido]
    B[Validar dados]
    C[Guardar pedido]
    D[Identificar profissionais elegíveis]
    E[Aplicar filtros geográficos]
    F[Ordenar candidatos]
    G[Distribuir pedido]
    H[Profissionais apresentam propostas]
    I[Cliente compara propostas]
    J[Cliente selecciona proposta]
    K[Validar proposta e disponibilidade]
    L[Criar reserva]
    M[Fechar propostas restantes]

    A --> B --> C --> D --> E --> F --> G
    G --> H --> I --> J --> K --> L --> M
```

Regras:

- Apenas profissionais elegíveis recebem o pedido.
- A morada exacta do cliente não deve ser revelada antecipadamente.
- As propostas devem ter prazo de validade.
- O cliente deve visualizar o preço total antes de aceitar.
- A aceitação de uma proposta deve ser atómica.
- Apenas uma proposta poderá originar a reserva.
- As propostas concorrentes deverão ser encerradas depois da confirmação.

### 8.3 Gestão de pagamentos

O fluxo financeiro deverá ser independente do método de pagamento utilizado.

Estados possíveis:

```text
pending
processing
paid
failed
cancelled
refunded
partially_refunded
```

O sistema deverá distinguir:

- Estado da reserva.
- Estado do pagamento.
- Estado da comissão.
- Estado da liquidação ao profissional.

Estes estados representam conceitos diferentes e não devem ser condensados num único campo.

### 8.4 Comissão da plataforma

A comissão deverá ser calculada com base numa regra comercial versionada.

Exemplo:

```text
Valor do serviço: 15.000 AOA
Comissão aplicada: 10%
Comissão da plataforma: 1.500 AOA
Valor do profissional: 13.500 AOA
```

Os valores acima são meramente ilustrativos.

Regras:

1. A percentagem deve ser configurável.
2. A regra aplicada deve ficar registada.
3. A reserva deve manter um snapshot da comissão.
4. Alterações futuras não podem modificar transacções antigas.
5. Ajustes devem ser registados como movimentos compensatórios.
6. Não se deve apagar o histórico financeiro.

---

## 9. Concorrência e consistência dos dados

Operações como reservas, aceitação de propostas e pagamentos exigem controlo rigoroso de concorrência.

### 9.1 Prevenção de reservas duplicadas

A aplicação não deve confiar apenas numa verificação prévia de disponibilidade.

Duas requisições podem tentar reservar o mesmo horário simultaneamente.

Recomendações:

- Utilizar transacções PostgreSQL.
- Aplicar locks quando necessário.
- Revalidar disponibilidade dentro da transacção.
- Criar constraints para impedir sobreposição de horários.
- Definir um tempo de expiração para bloqueios temporários.

Uma solução recomendada para impedir sobreposição de reservas confirmadas é utilizar uma exclusion constraint baseada em intervalos `tstzrange` e GiST.

O modelo deverá considerar:

- Profissional.
- Data e hora inicial.
- Data e hora final.
- Estado da reserva.
- Bloqueios temporários.

Reservas canceladas ou expiradas não deverão bloquear a agenda.

A implementação deverá testar cuidadosamente a interacção entre constraints, estados e bloqueios temporários.

### 9.2 Idempotência

As operações críticas deverão suportar `Idempotency-Key`.

Aplicar especialmente a:

- Criação de reservas.
- Aceitação de propostas.
- Pagamentos.
- Reembolsos.
- Webhooks externos.

Uma repetição da mesma operação deverá devolver o resultado previamente registado, sem duplicar efeitos.

### 9.3 Transacções

Utilizar transacções para operações que alteram múltiplas entidades relacionadas.

Exemplo:

```text
BEGIN

  Validar disponibilidade
  Criar reserva
  Criar histórico
  Criar snapshot financeiro
  Criar evento Outbox

COMMIT
```

Em caso de falha, toda a operação deverá ser revertida.

As transacções deverão ser curtas, evitando chamadas HTTP externas enquanto mantêm locks na base de dados.

---

## 10. Processamento assíncrono

Nem todas as operações devem ser executadas durante o pedido HTTP.

Operações demoradas ou não essenciais à resposta imediata deverão ser processadas por workers.

### 10.1 Tarefas assíncronas

Exemplos:

- Envio de notificações.
- Envio de emails.
- Envio de SMS.
- Push notifications.
- Processamento de imagens.
- Actualização de estatísticas.
- Distribuição de pedidos.
- Expiração de propostas.
- Expiração de bloqueios temporários.
- Reconciliação financeira.
- Geração de relatórios.
- Processamento de webhooks.

### 10.2 Transactional Outbox

Deverá ser implementado o padrão Transactional Outbox.

Problema que resolve:

Uma reserva pode ser criada com sucesso, mas a aplicação pode falhar antes de enviar a notificação.

Com Outbox, o evento é guardado na mesma transacção da reserva.

Exemplo:

```text
BEGIN

  INSERT INTO bookings
  INSERT INTO booking_history
  INSERT INTO outbox_events

COMMIT
```

Um worker consulta os eventos pendentes e executa as tarefas correspondentes.

### 10.3 Garantias de processamento

O sistema deverá assumir processamento **at-least-once**.

Isto significa que um evento poderá ser entregue mais de uma vez.

Por isso:

- Os workers devem ser idempotentes.
- Cada evento deve ter um identificador único.
- Deve existir controlo de tentativas.
- Erros temporários devem permitir retry.
- Erros permanentes devem ir para uma Dead Letter Queue.
- Deve existir capacidade de reprocessamento controlado.

Não se deve prometer processamento exactly-once de ponta a ponta.

### 10.4 Política de retry

Exemplo:

```text
Tentativa 1: imediata
Tentativa 2: após 30 segundos
Tentativa 3: após 2 minutos
Tentativa 4: após 10 minutos
Tentativa 5: após 30 minutos
```

A política deverá incluir jitter para evitar picos simultâneos.

---

## 11. Redis e estratégia de cache

Redis deverá ser utilizado para dados temporários e operações de elevada frequência.

### 11.1 Casos de utilização

- Cache de categorias.
- Cache de serviços.
- Cache de configurações públicas.
- Rate limiting.
- Sessões, quando aplicável.
- Estado temporário de matching.
- Presença de utilizadores.
- Pub/Sub para eventos em tempo real.
- Locks distribuídos apenas quando tecnicamente justificados.

### 11.2 Regras de cache

1. PostgreSQL continua a ser a fonte de verdade.
2. Não utilizar cache como única persistência de informação crítica.
3. Definir TTL por tipo de informação.
4. Invalidar cache quando os dados forem alterados.
5. Evitar cache de informação sensível sem necessidade.
6. Evitar cache de disponibilidade como fonte definitiva para reservas.

### 11.3 Estratégia recomendada

Adoptar Cache-Aside:

1. Consultar Redis.
2. Se existir, devolver o resultado.
3. Caso contrário, consultar PostgreSQL.
4. Guardar o resultado no Redis.
5. Aplicar TTL adequado.

---

## 12. Pesquisa geográfica e matching

A pesquisa geográfica é um dos principais elementos diferenciadores da Ngala boba.

### 12.1 Pesquisa por proximidade

O PostGIS deverá ser utilizado para localizar profissionais próximos do cliente.

Exemplo conceptual:

```sql
SELECT
    id,
    ST_Distance(
        location,
        ST_SetSRID(
            ST_MakePoint(:longitude, :latitude),
            4326
        )::geography
    ) AS distance_meters
FROM providers
WHERE ST_DWithin(
    location,
    ST_SetSRID(
        ST_MakePoint(:longitude, :latitude),
        4326
    )::geography,
    :radius_meters
);
```

O exemplo pressupõe que `location` é uma coluna do tipo `geography(Point, 4326)`.

Deverá existir um índice GiST sobre essa coluna.

### 12.2 Processo de matching

O processo deverá funcionar em etapas.

**Etapa 1 — Elegibilidade**

- Profissional activo.
- Perfil verificado, quando exigido.
- Serviço compatível.
- Modalidade de atendimento compatível.
- Área de atendimento compatível.

**Etapa 2 — Disponibilidade**

- Horário compatível.
- Ausência de conflitos.
- Capacidade de atendimento.
- Tempo de deslocação, quando aplicável.

**Etapa 3 — Classificação**

- Distância.
- Avaliação.
- Taxa de conclusão.
- Tempo médio de resposta.
- Histórico de cancelamentos.
- Compatibilidade com o pedido.

**Etapa 4 — Distribuição**

- Envio inicial a um grupo de profissionais.
- Expansão gradual caso não existam respostas.
- Encerramento quando o pedido for aceite.
- Registo das decisões de matching.

Os pesos de classificação deverão ser configuráveis e sujeitos a análise de desempenho e equidade.

### 12.3 Evolução da pesquisa

No MVP, PostgreSQL e PostGIS são suficientes.

Caso a pesquisa textual ou o volume de consultas ultrapasse a capacidade do PostgreSQL, poderá ser introduzido um motor dedicado de pesquisa.

A introdução de Elasticsearch, OpenSearch ou alternativa equivalente deverá depender de métricas reais.

---

## 13. Chat e comunicação em tempo real

O chat deverá suportar comunicação entre clientes e profissionais.

### 13.1 Arquitectura

- PostgreSQL: persistência das mensagens.
- Redis Pub/Sub: distribuição de eventos em tempo real.
- WebSocket: comunicação bidireccional.
- Object Storage: armazenamento de anexos.
- Workers: notificações e tarefas complementares.

### 13.2 Regras

- As mensagens devem ter identificadores únicos.
- A ordem deverá ser preservada por conversa.
- A leitura deverá ser controlada por utilizador.
- Os anexos deverão ser armazenados fora da base de dados.
- As URLs dos anexos devem ser temporárias e assinadas.
- O acesso às conversas deve validar a participação do utilizador.
- A morada exacta não deve ser exposta antes do momento adequado.

O chat não deverá permitir acesso a conversas de outros clientes ou profissionais através da manipulação de identificadores.

---

## 14. Segurança

A segurança deverá ser considerada em todas as camadas.

### 14.1 Autenticação

Recomendações:

- Autenticação exclusiva por e-mail e código OTP.
- Códigos OTP com validade curta, armazenados com hash no servidor.
- Tokens de acesso de curta duração.
- Refresh tokens com rotação.
- Revogação de sessões.
- Verificação de email por código OTP.
- Código OTP obrigatório também para contas administrativas.
- Limitação de tentativas de autenticação.

Os tokens de refresh devem ser armazenados de forma segura, preferencialmente através de hashes no servidor.

### 14.2 Autorização

Implementar RBAC combinado com regras de propriedade dos recursos.

Exemplos:

- Um cliente só pode consultar as suas reservas.
- Um profissional só pode consultar reservas associadas ao seu perfil.
- Um colaborador só pode executar operações permitidas pela sua organização.
- Um administrador só pode aceder às operações autorizadas para o seu nível de acesso.

Não confiar apenas na ocultação de botões no frontend.

Todas as permissões devem ser verificadas no backend.

### 14.3 Isolamento entre organizações

Os dados dos estabelecimentos devem respeitar o isolamento organizacional.

Uma organização não deverá consultar ou modificar dados de outra organização sem autorização explícita.

A aplicação deverá validar o contexto organizacional em todas as operações relevantes.

Row Level Security (RLS) poderá ser utilizado como camada adicional de protecção, desde que a gestão das políticas e do contexto de sessão seja correctamente implementada.

### 14.4 Protecção de dados

- Utilizar HTTPS em todas as comunicações.
- Encriptar dados sensíveis quando necessário.
- Restringir acesso aos documentos.
- Evitar exposição de dados pessoais nos logs.
- Implementar políticas de retenção.
- Registar acessos administrativos relevantes.
- Proteger backups.
- Aplicar princípio do menor privilégio.

### 14.5 Segurança de ficheiros

Os ficheiros enviados pelos utilizadores deverão:

- Ter limite de tamanho.
- Ter tipos MIME validados.
- Ser armazenados em áreas privadas.
- Ter nomes internos não previsíveis.
- Passar por verificação de segurança quando aplicável.
- Ser disponibilizados através de URLs assinadas.

Não armazenar ficheiros binários directamente nas tabelas transaccionais.

### 14.6 Segurança financeira

A plataforma não deverá armazenar dados de cartão bancário completos, como PAN ou CVV.

Sempre que existir integração com gateways de pagamento, deverá utilizar os mecanismos de tokenização e segurança fornecidos pelo respectivo operador.

---

## 15. Desempenho e optimização

O desempenho deverá ser tratado desde o início, com base em métricas verificáveis.

### 15.1 Objectivos iniciais

As metas abaixo são objectivos preliminares, não garantias.

| Operação | Meta inicial |
|---|---:|
| Leituras simples da API | p95 < 300 ms |
| Escritas normais da API | p95 < 500 ms |
| Pesquisa geográfica | p95 < 500 ms |
| Cache hit | p95 < 50 ms |
| Processamento de notificações | Assíncrono |
| Criação de reserva | Sem duplicação e com consistência transaccional |

As metas devem ser revistas com testes de carga e observação em produção.

### 15.2 Optimização PostgreSQL

- Criar índices para consultas frequentes.
- Evitar `SELECT *`.
- Evitar N+1 queries.
- Utilizar paginação por cursor.
- Analisar consultas com `EXPLAIN ANALYZE`.
- Monitorizar locks.
- Configurar autovacuum.
- Controlar crescimento das tabelas.
- Utilizar connection pooling.
- Evitar transacções longas.

### 15.3 Connection Pooling

Deverá ser utilizado PgBouncer ou mecanismo equivalente.

Benefícios:

- Redução de conexões directas ao PostgreSQL.
- Melhor controlo de recursos.
- Maior capacidade de atender requisições simultâneas.
- Redução da sobrecarga de criação de conexões.

A configuração deverá considerar o modo de pooling e as funcionalidades PostgreSQL utilizadas pela aplicação.

### 15.4 Índices

Os índices deverão acompanhar os padrões reais de acesso.

Exemplos:

- Índices em foreign keys utilizadas em joins.
- Índices compostos para filtros frequentes.
- Índices parciais para estados activos.
- Índices GiST para dados geográficos.
- Índices GIN para JSONB e pesquisa textual, quando necessário.
- Índices para datas e estados de reservas.

Não criar índices indiscriminadamente: cada índice aumenta o custo de escrita e armazenamento.

### 15.5 Optimização da API

- Serialização eficiente.
- Respostas com campos necessários.
- Limites máximos de paginação.
- Compressão HTTP.
- Cache de recursos públicos.
- Validação de inputs.
- Timeout para operações externas.
- Evitar processamento pesado dentro de requests HTTP.

---

## 16. Estratégia de estatísticas

As estatísticas não deverão depender de consultas pesadas executadas continuamente sobre as tabelas transaccionais.

### 16.1 Modelo recomendado

Utilizar tabelas agregadas por período.

Exemplos:

- Estatísticas diárias de reservas.
- Estatísticas por categoria.
- Estatísticas por profissional.
- Estatísticas por município.
- Estatísticas de pagamentos.
- Estatísticas de conversão.
- Estatísticas de cancelamento.

### 16.2 Actualização

As estatísticas poderão ser actualizadas através de:

- Eventos de domínio.
- Workers.
- Jobs agendados.
- Processamentos incrementais.

Cada agregado deverá manter informação sobre a última actualização e, quando necessário, um watermark de processamento.

### 16.3 Consistência

As estatísticas poderão apresentar consistência eventual.

Os dados financeiros e as reservas oficiais devem continuar a ser consultados nas tabelas transaccionais.

Relatórios de gestão não devem ser utilizados para tomar decisões críticas de disponibilidade ou pagamento.

---

## 17. Auditoria e histórico

A plataforma deverá distinguir três conceitos:

**Histórico de negócio**

Regista a evolução de uma entidade.

Exemplo:

```text
Reserva criada
Reserva confirmada
Reserva reagendada
Reserva concluída
```

**Auditoria**

Regista quem executou uma operação e em que contexto.

Exemplo:

```text
Utilizador: UUID
Acção: booking.cancel
Entidade: booking
Entidade ID: UUID
Data: timestamp
Origem: admin_panel
```

**Logs técnicos**

Registam eventos internos de execução, erros e desempenho.

Estes três mecanismos têm objectivos diferentes e não devem ser tratados como uma única tabela.

---

## 18. Observabilidade

A aplicação deverá implementar observabilidade desde o MVP.

### 18.1 Logs

Utilizar logs estruturados em JSON.

Campos recomendados:

- Timestamp.
- Level.
- Service.
- Environment.
- Request ID.
- Correlation ID.
- User ID, quando necessário e permitido.
- Operation.
- Duration.
- Error Code.

Não incluir códigos OTP, tokens, dados bancários ou informação pessoal desnecessária.

### 18.2 Métricas

Monitorizar:

- Requisições por segundo.
- Latência p50, p95 e p99.
- Taxa de erros.
- Utilização de CPU e memória.
- Conexões PostgreSQL.
- Cache hit ratio.
- Tamanho das filas.
- Falhas de workers.
- Tempo de processamento.
- Reservas criadas.
- Reservas canceladas.
- Pagamentos falhados.

### 18.3 Distributed Tracing

Recomenda-se OpenTelemetry para tracing.

Mesmo com um monólito, o tracing permite acompanhar:

```text
HTTP Request
  -> Booking Use Case
      -> Availability Repository
      -> PostgreSQL Transaction
      -> Outbox Event
```

Quando existirem integrações externas, será possível identificar qual componente está a introduzir latência.

### 18.4 Alertas

Criar alertas para:

- Aumento de erros HTTP 5xx.
- Latência acima dos limites.
- Falhas de conexão à base de dados.
- Filas acumuladas.
- Workers indisponíveis.
- Falhas de backups.
- Falhas de pagamentos.
- Crescimento anormal de armazenamento.

---

## 19. Infraestrutura e deployment

### 19.1 Componentes de produção

A infraestrutura inicial deverá contemplar:

```text
Internet
   |
CDN / WAF
   |
Reverse Proxy
   |
   +---- Backend API
   |
   +---- Web Application

Backend API
   |
   +---- PostgreSQL + PostGIS
   |
   +---- Redis
   |
   +---- Queue
   |
   +---- Object Storage
   |
   +---- Workers
```

### 19.2 Separação de processos

Mesmo sendo um monólito modular, a API e os workers deverão ser executados como processos independentes.

Exemplo:

```text
api
worker-default
worker-notifications
worker-media
scheduler
```

A separação permite escalar workers sem aumentar desnecessariamente as instâncias da API.

A divisão das filas deverá ser feita apenas quando existirem necessidades distintas de prioridade, capacidade ou isolamento.

### 19.3 Ambientes

Deverão existir ambientes independentes:

- Development.
- Testing.
- Staging.
- Production.

Cada ambiente deverá possuir:

- Configuração própria.
- Credenciais próprias.
- Base de dados própria.
- Redis próprio ou isolado.
- Armazenamento próprio.
- Segredos independentes.

Nunca utilizar dados reais de produção em ambientes de desenvolvimento sem anonimização adequada.

### 19.4 Containers

A API backend e a base de dados (PostgreSQL + PostGIS) **devem executar em Docker em todos os ambientes**, incluindo desenvolvimento local. Redis também corre em container. A composição fica em `infra/docker/docker-compose.yml` e a API tem `Dockerfile` próprio em `apps/api/Dockerfile`. O arranque local da API e da base de dados depende apenas de Docker Engine com o plugin Compose; as ferramentas de build do monorepo (Node, pnpm, Turborepo) correm no host ou dentro do container.

Os containers deverão:

- Utilizar imagens pequenas.
- Executar com utilizador não privilegiado.
- Ter health checks.
- Não guardar estado local crítico.
- Utilizar variáveis de ambiente e secret management.
- Definir limites de recursos.
- Ter versões de imagem controladas.

---

## 20. Estratégia de escalabilidade

A arquitectura deverá crescer progressivamente.

### Fase 1 — MVP

Objectivo: validar o produto e o mercado.

Infraestrutura:

- Uma aplicação backend modular.
- Uma instância PostgreSQL com PostGIS.
- Redis.
- Workers.
- Object Storage.
- Docker.
- Reverse Proxy.

Não introduzir serviços distribuídos sem necessidade.

### Fase 2 — Crescimento

Objectivo: suportar aumento de utilizadores e operações.

Evoluções:

- Múltiplas instâncias da API.
- Balanceamento de carga.
- Workers independentes e escaláveis.
- PgBouncer.
- Melhorias nos índices.
- Cache mais abrangente.
- Monitorização avançada.
- Read replicas, quando justificadas.
- Separação de filas por prioridade.

### Fase 3 — Expansão geográfica

Objectivo: suportar várias províncias e novos mercados.

Evoluções:

- Configuração de países e moedas.
- Configuração regional.
- Políticas comerciais por mercado.
- Serviços de pagamento adicionais.
- Regras de localização e tributação.
- Melhorias de pesquisa geográfica.
- Infraestrutura com maior redundância.

### Fase 4 — Escala avançada

Objectivo: suportar grande volume e domínios com necessidades independentes.

Possíveis evoluções:

- Extracção de módulos para serviços independentes.
- Serviço dedicado de notificações.
- Serviço dedicado de pesquisa.
- Serviço de processamento financeiro.
- Data warehouse.
- Pipeline analítico.
- Infraestrutura multi-região, se necessária.

A extracção deverá ser orientada por métricas, limites de domínio e necessidades operacionais.

Não transformar todos os módulos em microserviços automaticamente.

---

## 21. Estratégia de alta disponibilidade e recuperação

### 21.1 PostgreSQL

Implementar:

- Backups automáticos.
- Point-in-Time Recovery (PITR).
- WAL archiving.
- Monitorização de replicação.
- Testes periódicos de recuperação.
- Procedimentos documentados de failover.

Uma réplica de leitura não substitui um backup.

### 21.2 Redis

Redis não deverá ser a única fonte de informação crítica.

A perda de cache deverá permitir reconstruir os dados a partir do PostgreSQL.

Se for utilizado para filas, deverá ser configurado com persistência e mecanismos de recuperação adequados à tecnologia escolhida.

### 21.3 Object Storage

Implementar:

- Versionamento, quando suportado.
- Políticas de retenção.
- Backups ou replicação.
- Controlo de acesso.
- Verificação de integridade.

### 21.4 Objectivos de recuperação

Os valores devem ser definidos de acordo com os custos e requisitos operacionais.

Como ponto de partida:

| Indicador | Objectivo inicial |
|---|---|
| RPO | Até 15 minutos |
| RTO | Até 2 horas |

Estes valores devem ser validados através de exercícios reais de recuperação.

---

## 22. Integrações externas

A arquitectura deverá evitar dependências directas de fornecedores.

Criar interfaces de integração para:

- Gateways de pagamento.
- SMS.
- Email.
- Push notifications.
- Mapas e geocodificação.
- Verificação de identidade.
- Serviços de armazenamento.

Exemplo conceptual:

```text
PaymentProvider
   |
   +-- PaymentGatewayA
   |
   +-- PaymentGatewayB
   |
   +-- CashPayment
```

As regras de negócio deverão depender da interface, não da implementação concreta.

### 22.1 Webhooks

Todos os webhooks externos deverão:

- Validar assinatura.
- Validar origem, quando aplicável.
- Registar o evento recebido.
- Impedir processamento duplicado.
- Ser processados de forma idempotente.
- Possuir tratamento de falhas.
- Permitir reconciliação.

Não assumir que um webhook será recebido exactamente uma vez ou na ordem esperada.

---

## 23. Regras de negócio que devem ser protegidas

As seguintes regras deverão ser garantidas pelo backend:

1. Um profissional não pode receber reservas sobrepostas quando não possui capacidade para as executar.
2. Uma proposta só pode ser aceite enquanto estiver válida.
3. Um pedido sob demanda não pode originar várias reservas concorrentes.
4. Uma reserva deve manter o preço e a comissão aplicados no momento da confirmação.
5. Uma avaliação só pode estar associada a uma reserva elegível e concluída.
6. Um utilizador não pode consultar dados privados de outro utilizador sem autorização.
7. A morada exacta do cliente deve ser protegida.
8. O estado do pagamento não deve ser confundido com o estado da reserva.
9. Uma operação financeira não deve ser apagada do histórico.
10. A repetição de uma operação crítica não deve duplicar resultados.
11. As alterações de preços não devem modificar reservas anteriores.
12. A alteração de permissões deve ser auditável.

---

## 24. Estratégia de testes

A qualidade da arquitectura deverá ser validada através de diferentes níveis de testes.

### 24.1 Unit Tests

Testar:

- Regras de negócio.
- Cálculo de preços.
- Comissões.
- Estados de reservas.
- Elegibilidade de profissionais.
- Regras de matching.
- Políticas de cancelamento.

### 24.2 Integration Tests

Testar:

- Repositórios.
- PostgreSQL.
- PostGIS.
- Redis.
- Filas.
- Object Storage.
- Integrações externas simuladas.

### 24.3 Concurrency Tests

Testar cenários como:

- Dois clientes tentam reservar o mesmo horário.
- Dois clientes aceitam propostas concorrentes.
- O mesmo pagamento é recebido mais de uma vez.
- Um webhook é repetido.
- Dois workers tentam processar o mesmo evento.

### 24.4 Load Tests

Testar:

- Pesquisa de profissionais.
- Pesquisa geográfica.
- Listagem de reservas.
- Criação de reservas.
- Matching de pedidos.
- Chat.
- Operações administrativas.

Ferramentas possíveis:

- k6.
- Locust.
- Artillery.

### 24.5 Security Tests

Testar:

- Autorização.
- Isolamento entre organizações.
- Manipulação de identificadores.
- Rate limiting.
- Upload de ficheiros.
- Validação de webhooks.
- Exposição de dados pessoais.
- Sessões e refresh tokens.

### 24.6 Recovery Tests

Testar:

- Recuperação de backups.
- Recuperação após falha de workers.
- Reprocessamento da Dead Letter Queue.
- Recuperação de eventos Outbox pendentes.
- Recuperação de Redis.
- Continuidade após indisponibilidade de fornecedores externos.

---

## 25. Tecnologias recomendadas

A escolha final do stack backend deverá considerar a equipa, os requisitos operacionais e a experiência de desenvolvimento.

| Componente | Tecnologia recomendada |
|---|---|
| Base de dados | PostgreSQL |
| Extensão geográfica | PostGIS |
| Cache | Redis |
| API | REST |
| Comunicação realtime | WebSocket |
| Processamento assíncrono | Queue + Workers |
| Armazenamento de ficheiros | S3-compatible Object Storage |
| Proxy | Nginx ou equivalente |
| Containers | Docker (API e base de dados) |
| Observabilidade | OpenTelemetry |
| Métricas | Prometheus |
| Dashboards | Grafana |
| Logs | Stack centralizada de logs |
| Testes de carga | k6 |
| CI/CD | Pipeline automatizado |

### 25.1 Suite completa de ferramentas

Esta é a selecção definitiva para montar o backend. Versões verificadas em novembro de 2026:

| Área | Tecnologia | Versão | Responsabilidade |
|---|---|---|---|
| Framework | NestJS | 12.5 | API e regras de negócio |
| Runtime | Node.js | 26 LTS | Execução do backend |
| Linguagem | TypeScript | 6.0 | Tipagem e organização |
| Database | PostgreSQL | 19 | Persistência principal |
| Geolocalização | PostGIS | 3.7 | Pesquisa por proximidade |
| ORM | Prisma | 7 | Queries e migrations |
| Cache | Redis | 8 | Cache e dados temporários |
| Jobs | BullMQ | 6.7 | Processamento assíncrono |
| Realtime | Socket.IO | 4.x | Notificações em tempo real (chat fora do MVP) |
| Validação | Zod | 4.6 | Validação de dados |
| API Docs | Swagger (`@nestjs/swagger`) | 12.1 | Documentação REST |
| Auth | NestJS + Passport | 12 / 0.7 | Autenticação e autorização |
| E-mail | Nodemailer + Ethereal Email | 10.6 | Envio de códigos OTP; Ethereal em desenvolvimento e testes |
| Storage | S3-compatible | — | Fotografias e documentos |
| Logs | Pino | 10.x | Logs estruturados |
| Monitoring | OpenTelemetry | 3.1 (SDK) | Observabilidade |
| Error tracking | Sentry | 11.14 | Captura de erros |
| Tests | Jest + Supertest | 30.5 / 7.3 | Testes automatizados |
| Containers | Docker Engine | 29 | Ambientes consistentes; API e base de dados em Docker |
| Monorepo | Turborepo | 2.11 | Orquestração de tarefas e cache do workspace |
| CI/CD | GitHub Actions | — | Testes e publicação |

As tecnologias específicas para backend, ORM, framework e broker de filas encontram-se definidas na secção 25.1, sem alterar os princípios arquitecturais deste documento.

### 25.2 Stack complementar (mobile)

Stack seleccionada para a aplicação mobile. Versões verificadas em novembro de 2026:

| Tecnologia | Versão | Utilização |
|---|---|---|
| React Native | 0.88 | Aplicação mobile |
| Expo SDK | 58 | Plataforma de desenvolvimento |
| Expo Router | 58.0 | Navegação |
| TypeScript | 6.0 | Tipagem |
| TanStack Query | 5.108 | Gestão de dados da API |
| Zustand | 5.1 | Estado global |
| React Hook Form | 7.92 | Formulários |
| Zod | 4.6 | Validação |
| NativeWind | 4.x (v5 em RC) | Estilização |
| Expo SecureStore | 58.0 | Armazenamento seguro |
| Expo Notifications | 58.1 | Push notifications para front-end mobile |

---

## 26. Decisões arquitecturais

| ID | Decisão | Justificação |
|---|---|---|
| ADR-001 | Monólito modular | Reduz complexidade inicial e preserva separação de domínios. |
| ADR-002 | PostgreSQL | Persistência relacional e transaccional. |
| ADR-003 | PostGIS | Pesquisa geográfica eficiente. |
| ADR-004 | Redis | Cache e coordenação de operações temporárias. |
| ADR-005 | Transactional Outbox | Consistência entre transacções e eventos. |
| ADR-006 | API REST versionada | Contrato simples e compatível com mobile e web. |
| ADR-007 | Workers independentes | Permite escalar processamento assíncrono. |
| ADR-008 | Object Storage | Evita sobrecarregar a base de dados com ficheiros. |
| ADR-009 | Auditoria separada | Preserva rastreabilidade operacional. |
| ADR-010 | Estatísticas agregadas | Evita consultas analíticas pesadas nas tabelas transaccionais. |

Novas decisões que alterem significativamente a arquitectura deverão ser registadas como Architecture Decision Records (ADR).

---

## 27. Critérios de aceitação arquitectural

Antes de considerar a arquitectura pronta para produção, deverão estar garantidos os seguintes pontos:

### Backend

- [ ] Módulos organizados por domínio.
- [ ] Separação entre domínio, aplicação, infraestrutura e apresentação.
- [ ] API versionada.
- [ ] Validação centralizada.
- [ ] Tratamento uniforme de erros.
- [ ] Autenticação e autorização.
- [ ] Idempotência nas operações críticas.

### Base de dados

- [ ] PostgreSQL configurado.
- [ ] PostGIS configurado.
- [ ] Migrations versionadas.
- [ ] Foreign keys e constraints.
- [ ] Índices adequados.
- [ ] Transacções críticas protegidas.
- [ ] Backups configurados.
- [ ] Recuperação testada.

### Processamento

- [ ] Redis configurado.
- [ ] Workers independentes.
- [ ] Transactional Outbox implementado.
- [ ] Retry configurado.
- [ ] Dead Letter Queue disponível.
- [ ] Workers idempotentes.

### Segurança

- [ ] HTTPS obrigatório.
- [ ] Autenticação por e-mail e OTP com hash seguro dos códigos.
- [ ] Refresh token rotation.
- [ ] RBAC.
- [ ] Isolamento entre organizações.
- [ ] Rate limiting.
- [ ] Protecção de ficheiros.
- [ ] Logs sem dados sensíveis.

### Operações

- [ ] Logs estruturados.
- [ ] Métricas.
- [ ] Health checks.
- [ ] Alertas.
- [ ] Monitorização PostgreSQL.
- [ ] Monitorização de filas.
- [ ] Processo de deploy.
- [ ] Plano de recuperação.

---

## 28. Conclusão

A Ngala boba deverá ser construída com uma arquitectura modular, transaccional e preparada para evolução.

A combinação de PostgreSQL, PostGIS, Redis, processamento assíncrono e armazenamento externo oferece uma base sólida para:

- Gerir reservas concorrentes.
- Pesquisar profissionais por localização.
- Distribuir pedidos sob demanda.
- Gerir pagamentos e comissões.
- Processar notificações.
- Suportar crescimento progressivo.
- Expandir para novos mercados.

A prioridade inicial deverá ser construir uma plataforma consistente, segura e observável, evitando complexidade operacional prematura.

**Decisão final:** iniciar com um monólito modular stateless, PostgreSQL + PostGIS como fonte de verdade, Redis para cache e coordenação, workers para tarefas assíncronas e Transactional Outbox para garantir consistência entre operações e eventos.
