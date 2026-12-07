# AGENTS.md

# Git Commit — Regras e Procedimentos Obrigatórios

## 1. Objectivo

Executar o commit das alterações actualmente existentes no projecto, respeitando integralmente as regras de versionamento definidas neste documento.

O agente deve actuar exclusivamente sobre o processo de preparação e criação do commit, sem implementar funcionalidades, corrigir problemas ou modificar código existente.

**A prioridade é preservar integralmente o estado actual do projecto.**

## 2. Restrições obrigatórias

- Não modificar, criar ou remover ficheiros de código.
- Não implementar funcionalidades.
- Não corrigir erros ou refactorizar código.
- Não alterar configurações existentes, excepto o `.gitignore`, caso seja necessário garantir a exclusão de `.freebuff/`.
- Não actualizar dependências.
- Não executar operações que possam descartar alterações locais.
- Não realizar `git push`.
- Não alterar a identidade Git do utilizador.

## 3. Protecção da pasta `.freebuff/`

A pasta `.freebuff/` contém ficheiros locais que nunca devem ser versionados.

As seguintes regras são obrigatórias:

1. Verificar se `.freebuff/` está declarada no `.gitignore`.
2. Caso não esteja, adicionar a seguinte entrada:

   ```gitignore
   .freebuff/
   ```

3. Verificar se existem ficheiros de `.freebuff/` actualmente rastreados pelo Git.
4. Caso existam, removê-los do controlo de versão utilizando:

   ```bash
   git rm -r --cached -- .freebuff/
   ```

   Esta operação deve preservar integralmente os ficheiros existentes no ambiente local.

5. Garantir que nenhum ficheiro de `.freebuff/` será incluído no commit.

**Regra absoluta:** nunca adicionar, versionar ou incluir ficheiros pertencentes à pasta `.freebuff/`.

## 4. Verificação do estado do repositório

Antes de qualquer operação, executar:

```bash
git status
```

Analisar cuidadosamente:

- Ficheiros modificados.
- Ficheiros novos (untracked).
- Ficheiros removidos.
- Alterações já existentes no staging.
- Ficheiros pertencentes à pasta `.freebuff/`.

Não descartar nem sobrescrever alterações existentes.

## 5. Preparação do staging

Adicionar exclusivamente os ficheiros que devem fazer parte do commit.

É expressamente proibido utilizar:

```bash
git add .
git add -A
```

Utilizar sempre caminhos explícitos:

```bash
git add caminho/do/ficheiro
```

Antes de criar o commit, verificar o conteúdo do staging:

```bash
git diff --cached --name-status
git diff --cached
```

Confirmar que:

- Apenas os ficheiros pretendidos estão preparados.
- Nenhum ficheiro de `.freebuff/` está no staging.
- Não existem alterações inesperadas.
- Nenhuma alteração local foi perdida.

Caso existam ficheiros previamente preparados que não devam integrar o commit, removê-los individualmente do staging, preservando o conteúdo local.

## 6. Conventional Commits

Todas as mensagens devem respeitar o padrão Conventional Commits:

```text
<tipo>(<escopo>): <descrição>
```

Tipos permitidos:

| Tipo | Utilização |
|---|---|
| `feat` | Nova funcionalidade |
| `fix` | Correcção de problemas |
| `refactor` | Refactorização de código |
| `chore` | Manutenção e tarefas gerais |
| `docs` | Alterações à documentação |
| `style` | Alterações de formatação |
| `test` | Adição ou alteração de testes |
| `perf` | Melhorias de desempenho |
| `build` | Alterações no processo de build |
| `ci` | Alterações nos pipelines de CI/CD |

A mensagem deve ser:

- Clara e objectiva.
- Descritiva das alterações efectivamente realizadas.
- Escrita em português ou inglês, mantendo consistência com o projecto.
- Sem descrições genéricas como `update`, `changes` ou `fixes`.

Exemplo:

```bash
git commit -m "feat(portal): adiciona painel estatístico e melhorias de navegação"
```

O tipo e a descrição devem corresponder às alterações reais, não ao exemplo.

## 7. Identidade e autoria do commit

O commit deve ser criado utilizando exclusivamente a identidade Git já configurada no ambiente local do utilizador.

Regras:

- Não alterar `user.name`.
- Não alterar `user.email`.
- Não atribuir a autoria do commit a agentes, ferramentas ou sistemas automatizados.
- Não adicionar o Freebuff como autor, coautor ou participante.
- Não adicionar assinaturas automáticas.
- Não adicionar trailers como `Co-authored-by`.
- Não adicionar comentários automáticos ou mensagens promocionais.

O utilizador local é o responsável pelo commit.

## 8. Criação do commit

Depois de todas as verificações, criar um único commit com uma mensagem Conventional Commit adequada.

Exemplo:

```bash
git commit -m "chore(git): regista alterações existentes"
```

Não executar o commit enquanto existirem dúvidas sobre os ficheiros preparados ou sobre a integridade das alterações.

## 9. Verificação final

Após a criação do commit, executar:

```bash
git status
git log -1 --format="%h %s"
```

Confirmar:

- O commit foi criado correctamente.
- A mensagem respeita Conventional Commits.
- Nenhum ficheiro de `.freebuff/` foi incluído.
- As alterações locais não foram perdidas.
- Não existem alterações inesperadas no staging.
- O estado final do repositório está devidamente identificado.

Não executar `git push`.

## 10. Relatório de execução

No final, apresentar um resumo objectivo contendo:

1. Hash do commit criado.
2. Mensagem completa do commit.
3. Número de ficheiros incluídos.
4. Confirmação de que `.freebuff/` foi excluída.
5. Confirmação de que a identidade Git local foi preservada.
6. Resultado do `git status`.
7. Eventuais alterações que permaneceram fora do commit e respectiva justificação.

## 11. Regra de prioridade máxima

**Não modificar o código do projecto sob nenhuma circunstância.**

O agente deve limitar-se a inspeccionar o repositório, proteger a pasta `.freebuff/`, seleccionar explicitamente as alterações pretendidas, criar o commit e verificar o resultado.

Em caso de dúvida sobre a inclusão de qualquer ficheiro, não o adicionar automaticamente ao staging.

A preservação das alterações locais tem prioridade sobre a conclusão do commit.