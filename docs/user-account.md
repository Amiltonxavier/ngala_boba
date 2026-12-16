# Ngala boba — contas de acesso

**Uso:** desenvolvimento, testes e validação do MVP.
**Actualizado:** 1 de dezembro de 2026 (T48).
**Regras de acesso:** a autenticação é feita por e-mail + código OTP. Não existe palavra-passe. Estas contas são criadas pelo seed de demonstração e **não devem existir em piloto ou produção**.

## Como obter o código OTP

1. Fazer `POST /api/v1/auth/otp/request` com o e-mail da conta.
2. Em desenvolvimento local, com `DEV_OTP=true` e a conta já existente, a resposta inclui `devCode` e o código também é impresso no servidor. O código é gerado em cada pedido, tem 6 dígitos e expira em `OTP_TTL_MINUTES` (10 por omissão); **não é fixo** nem deve ser escrito em código.
3. Confirmar com `POST /api/v1/auth/otp/verify` usando `email` + `code`. A resposta cria a sessão da app.
4. Em piloto/produção, `DEV_OTP=false`: o código vai por SMTP e não aparece na resposta da API.
5. Há limite de 3 pedidos por e-mail por hora; reutilizar a sessão em vez de pedir códigos repetidos.

## Contas do seed de demonstração

| E-mail | Perfil (`role`) | Dados de perfil | Telefone (seed) | Como usar |
|---|---|---|---|---|
| `admin@ngalaboba.ao` | `admin` — administração da plataforma | `Administração Ngala boba`, verificado | `+244923000222` | OTP → verificação de profissionais, catálogo, pedidos/reservas, denúncias e relatórios |
| `cliente@exemplo.ao` | `customer` — cliente | `Joana Silva`, verificada | `+244923000333` | OTP → pesquisa, reserva directa, pedido, propostas, notificações, avaliação e denúncia |
| `ana@exemplo.ao` | `provider` — aprovada | `Ana Manuel`, Talatona — tranças e penteados | `+244923000111` | OTP → perfil, serviços, horários, inbox, propostas e reservas |
| `mario@exemplo.ao` | `provider` — aprovado | `Mário Kiala`, Viana — barbearia | `+244923000112` | idem |
| `teresa@exemplo.ao` | `provider` — aprovada | `Teresa Nzinga`, Kilamba Kiaxi — manicure/pedicure | `+244923000113` | idem |
| `lucia@exemplo.ao` | `provider` — aprovada | `Lúcia Fernandes`, Belas — perucas e lace | `+244923000114` | idem |
| `paulo@exemplo.ao` | `provider` — aprovado | `Paulo Mateus`, Luanda (Maianga) — maquilhagem | `+244923000115` | idem |

### Profissionais, zonas e serviços

| Profissional | Categoria | Zona (Luanda) | Serviços (preço · duração) |
|---|---|---|---|
| Ana Manuel | Cabeleireiro, penteados e tranças | Talatona | Tranças box braids (18 000 Kz · 120 min, extra Hidratação 2 000 Kz) · Knotless braids (22 000 Kz · 150 min) |
| Mário Kiala | Barbearia e cuidados masculinos | Viana | Corte clássico (3 500 Kz · 40 min) · Corte e barba (6 000 Kz · 60 min) |
| Teresa Nzinga | Manicure e pedicure | Kilamba Kiaxi | Verniz gel (8 000 Kz · 60 min) · Manicure simples (4 000 Kz · 40 min) |
| Lúcia Fernandes | Aplicação e manutenção de perucas | Belas | Instalação de lace (45 000 Kz · 150 min) · Manutenção de perucas (12 000 Kz · 60 min) |
| Paulo Mateus | Maquilhagem e preparação para eventos | Luanda (Maianga) | Maquilhagem social (15 000 Kz · 90 min) · Maquilhagem para noivas (35 000 Kz · 120 min) |

Todos têm perfil verificado, portefólio com duas imagens, horário de segunda a sábado (09:00–17:00) e modalidade `salon`. Cada serviço declara também o modo de atendimento (`ESTABLISHMENT`, `DOMICILE` ou `BOTH`); os registos antigos e os do seed usam `ESTABLISHMENT`.

## Dados de demonstração

O seed cria um conjunto pequeno mas coerente para testar filtros, estados e transições:

- **Pedidos (4):** “Maquilhagem para evento” em aberto com uma proposta pendente do Paulo; “Tranças para casamento” fechado com proposta aceite da Ana ligada à reserva `NB-DEMO0001`; “Box braids para o trabalho” em aberto para a Ana propor; “Manicure para viagem” em aberto sem propostas, para o estado vazio. Os pedidos em aberto têm candidatos correspondentes, pelo que aparecem na inbox do profissional certo.
- **Reservas (4):** `NB-DEMO0001` confirmada com extra; `NB-DEMO0002` pendente; `NB-DEMO0003` concluída com avaliação de 5 estrelas; `NB-DEMO0004` cancelada.
- **Pagamentos (3, apenas histórico):** dois pagos e um pendente, com referências `PAY-DEMO-0001` a `0003`; a app mobile já não pede nem registra pagamentos (T51).
- **Notificações (7):** reserva confirmada, proposta recebida, proposta aceite, novo pedido de reserva, reserva cancelada, nova avaliação e denúncia, distribuídas pelo cliente, profissionais e admin.
- **Denúncias (2):** “Atraso no atendimento” em aberto e “Cobrança diferente do combinado” resolvida, ambas do cliente.

As datas são relativas ao momento em que o seed corre (futuras para pendentes/confirmadas, passadas para concluída/cancelada). Repetir o seed não duplica nem reescreve reservas existentes; actualiza os restantes registos para os valores canónicos.

### Cobertura completa das tabelas do MVP (T48)

O seed também enche as tabelas de apoio que os fluxos acima não criam sozinhos: perfis de utilizador, sessões, códigos OTP históricos, papéis/permissões, zonas dos profissionais, excepções de horário, bloqueios, ficheiros e imagens de pedido, métodos de pagamento, entregas de notificação, links de partilha, auditoria, outbox, eventos processados e registos de idempotência. Ficam de fora `Organization`, `Branch`, `OrganizationMember`, `CommissionRule` e `CommissionRecord`, excluídas do MVP pela T01. As fotografias de demonstração usam imagens Unsplash fixas (licença Unsplash, com atribuição no README) em vez de `picsum` aleatório; cada categoria tem fotos coerentes com o serviço e cada pedido usa uma imagem da sua categoria.

Os códigos OTP semeados estão consumidos e fora da janela de uma hora, pelo que não contam para o limite de pedidos. Os perfis são criados sem zona guardada, para não saltar o consentimento de localização da T45; os perfis já existentes não são alterados. Para confirmar a cobertura e as referências depois de semear:

```bash
node apps/api/scripts/verify-seed-coverage.mjs
```

O comando imprime a contagem por tabela e falha se alguma tabela do MVP estiver vazia, se alguma referência sem FK imposta pela base estiver órfã ou se algum perfil tiver zona guardada sem consentimento.

Notas:

- O perfil é decidido pelo campo `role` da conta; `isVerified=true` é necessário para aceder às áreas protegidas.
- O telefone é obrigatório desde a T37: o registo exige um número angolano válido e grava-o sempre como `+2449XXXXXXXX`; o mesmo número não pode estar em duas contas (409).
- Contas anteriores à T37 que ainda não tenham telefone mantêm acesso, mas o campo torna-se obrigatório na primeira vez que guardam `C41` (editar perfil): a app não deixa guardar o perfil sem um número válido.

## Fluxos reproduzíveis (T46)

Com a API real e a base semeada, estes percursos cobrem os três perfis. Usar `DEV_OTP=true` para obter o `devCode`.

**Cliente** (`cliente@exemplo.ao`)

1. Entrar por OTP e abrir `C30` para guardar a zona (Talatona) ou usar a alternativa manual; confirmar a data de consentimento.
2. Pesquisar em `C06`/`C41` por Talatona e abrir o perfil da Ana; a lista e o perfil não mostram coordenadas exactas.
3. Criar uma reserva directa num horário livre; a Ana confirma e conclui o serviço, e o cliente avalia. O pagamento é combinado directamente com a Ana, fora da app.
4. Criar um pedido com imagem de referência em `C20`; a Ana vê-o na inbox com a imagem e envia proposta; o cliente aceita e acompanha a reserva no mapa estático.
5. Partilhar o pedido por link opaco, confirmar que a página pública não mostra telefone, e-mail nem coordenadas e revogar o link.
6. Terminar sessão e confirmar que o token antigo devolve 401.

**Profissional** (`ana@exemplo.ao`)

1. Entrar por OTP e rever perfil, serviços, preços, duração, horários e zonas em `C30`/`C41`.
2. Abrir a inbox, consultar o pedido com imagem, enviar proposta e acompanhar a reserva aceite no mapa.
3. Concluir o serviço e partilhar o perfil por link opaco; o pagamento é combinado directamente com o cliente.
4. Terminar sessão e confirmar que o token antigo devolve 401.

Para validar a verificação de um profissional novo, repetir o percurso da T46: criar conta, `POST /providers`, carregar documento, `POST /providers/:id/verifications`, aprovar em `GET /admin/verifications/pending` + `POST /admin/verifications/:id/review` e só depois usar a inbox. O seed não deixa verificações pendentes.

**Administrador** (`admin@ngalaboba.ao`)

1. Entrar por OTP, abrir a fila de verificações e aprovar/rejeitar com nota quando aplicável.
2. Gerir categorias e moderar serviços; consultar pedidos, reservas e denúncias.
3. Resolver a denúncia com nota, consultar o relatório operacional e a auditoria das acções sensíveis.
4. Terminar sessão e confirmar que o token antigo devolve 401.

O áudio continua bloqueado por decisão de produto (T42); a partilha de perfil e de pedido funciona sem esse recurso. O rastreamento em tempo real e as notificações push remotas permanecem fora do MVP.

## Criar as contas localmente

```bash
# Base de desenvolvimento (PGlite)
pnpm db:dev          # terminal A
pnpm db:push         # primeira vez / após alterações ao schema
pnpm db:seed
```

```bash
# Base em Docker com PostgreSQL 19 + PostGIS 3.7
cp .env.example .env
docker compose --env-file .env -f infra/docker/docker-compose.yml up -d --wait postgres
DATABASE_URL='postgresql://kubika:kubika@127.0.0.1:55432/kubika?schema=public' \
  pnpm --filter api exec prisma migrate deploy
DATABASE_URL='postgresql://kubika:kubika@127.0.0.1:55432/kubika?schema=public' \
  SEED_DEMO=true pnpm db:seed
```

O seed é idempotente: repeti-lo não duplica contas, serviços, reservas, pagamentos, avaliações nem notificações. Em `NODE_ENV=production`, as contas de demonstração só são criadas com `SEED_DEMO=true`; em piloto/produção usar `SEED_DEMO=false` (o seed continua a criar as cinco categorias e a geografia).

Para promover uma conta real a administrador sem seed de demonstração, depois de ela entrar uma vez por OTP:

```bash
ADMIN_EMAIL=operacao@exemplo.ao pnpm --filter api admin:grant
```

A promoção fica registada em `GET /api/v1/admin/audit` como `admin.granted`.

## Mapas (react-native-maps)

A aplicação usa `react-native-maps` (biblioteca obrigatória) para mostrar o local acordado de cada reserva/pedido. No Expo Go não é necessária configuração adicional; para builds nativas (EAS/standalone) é preciso fornecer as chaves da Google Maps:

- Variáveis de ambiente (build time, via `app.config.js` ou EAS secrets):
  - `GOOGLE_MAPS_API_KEY_IOS` — chave da Google Maps para iOS (Maps SDK for iOS).
  - `GOOGLE_MAPS_API_KEY_ANDROID` — chave da Google Maps para Android (Maps SDK for Android).
- Configuração no `app.json` (plugin):
  ```json
  {
    "expo": {
      "plugins": [
        [
          "react-native-maps",
          {
            "iosGoogleMapsApiKey": "${GOOGLE_MAPS_API_KEY_IOS}",
            "androidGoogleMapsApiKey": "${GOOGLE_MAPS_API_KEY_ANDROID}"
          }
        ]
      ]
    }
  }
  ```
- Passos nativos:
  1. Criar projecto na Google Cloud Console e activar "Maps SDK for Android" e "Maps SDK for iOS".
  2. Restringir cada chave por pacote/bundle id (`com.ngalaboba.app` / `com.ngalaboba.app`) e por SHA-1 (Android).
  3. Definir as variáveis de ambiente no EAS (`eas secret:create`) ou no CI.
  4. Rebuild da app (`eas build`) após alterar as chaves.
- Sem chave, o iOS usa Apple Maps (sem chave) e o Android mostra o mapa cinzento; o fallback em texto e o link "Abrir no mapa" continuam a funcionar.
- O mapa é estático: não há rastreamento em tempo real nem envio da posição para a API (MVP).

## Segurança

- `DEV_OTP=true` apenas em desenvolvimento: devolve o código na resposta e escreve-o no servidor. Nunca usar em piloto ou produção.
- Não partilhar códigos OTP, tokens de sessão nem o `JWT_SECRET`.
- Não reutilizar estas contas nem os seus e-mails num ambiente público.
- Os dados de demonstração servem para testar estados e fluxos; não representam pessoas reais.
- As fotografias usam `picsum.photos` e os documentos de verificação são marcadores, não documentos reais.
